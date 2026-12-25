import type { NextRequest } from 'next/server';
import {
  buildSystemPrompt,
  checkRateLimit,
  createChatStream,
  sanitizeCaseContext,
  sanitizeMessages,
} from '@/lib/server/llm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const clientKey = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
  if (!checkRateLimit(clientKey)) {
    return Response.json({ error: '请求过于频繁，请稍后再试' }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: '请求体不是合法的 JSON' }, { status: 400 });
  }

  const body = (payload ?? {}) as { messages?: unknown; caseContext?: unknown };
  const messages = sanitizeMessages(body.messages);
  if (messages.length === 0) {
    return Response.json({ error: 'messages 不能为空，且只接受 user / assistant 角色' }, { status: 400 });
  }

  const systemPrompt = buildSystemPrompt(sanitizeCaseContext(body.caseContext));
  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        for await (const chunk of createChatStream(request.headers, messages, systemPrompt)) {
          if (closed || request.signal.aborted) break;
          if (chunk.content) send(JSON.stringify({ content: chunk.content.toString() }));
        }
        send('[DONE]');
      } catch (error) {
        console.error('Chat API error:', error);
        send(JSON.stringify({ error: 'AI 助手暂时不可用，请稍后重试' }));
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {
          /* 客户端已断开时流已被关闭 */
        }
      }
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
