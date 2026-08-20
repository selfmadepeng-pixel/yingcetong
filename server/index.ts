import express from 'express';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.API_PORT || 3001);

app.post('/api/chat', async (req, res) => {
  try {
    const { messages, caseContext } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages is required' });
    }

    const systemPrompt = buildSystemPrompt(caseContext);
    const fullMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    const customHeaders = HeaderUtils.extractForwardHeaders(
      new Headers(Object.entries(req.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : String(v ?? '')]))
    );
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const stream = client.stream(fullMessages, {
      model: 'doubao-seed-2-0-lite-260215',
      temperature: 0.7,
    });

    for await (const chunk of stream) {
      if (chunk.content) {
        const text = chunk.content.toString();
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Chat API error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
      res.end();
    }
  }
});

function buildSystemPrompt(caseContext?: {
  caseTitle?: string;
  module?: string;
  chapter?: string;
  knowledgePoints?: string[];
  requirement?: string;
  currentScene?: string;
  completedScenes?: string[];
  studentRole?: string;
}): string {
  const base = `你是"影策通"AI 教学助手，专门辅助医学影像技术实训课程。你的职责是：
1. 解答学生关于当前实训案例的问题
2. 引导学生思考而非直接给出答案
3. 结合案例的具体医学影像知识进行讲解
4. 提醒学生注意安全规范和操作流程
5. 回答简洁专业，语气友好耐心

重要原则：
- 不直接给出完整答案，而是通过提问和提示引导学生自己思考
- 遇到安全相关问题时，优先强调患者安全
- 结合当前案例的具体情境回答，不要泛泛而谈
- 如果不确定，建议学生咨询教师`;

  if (!caseContext) return base;

  const parts = [base, '\n---\n当前实训上下文：'];

  if (caseContext.caseTitle) parts.push(`- 案例名称：${caseContext.caseTitle}`);
  if (caseContext.module) parts.push(`- 所属模块：${caseContext.module}`);
  if (caseContext.chapter) parts.push(`- 章节：${caseContext.chapter}`);
  if (caseContext.requirement) parts.push(`- 实训要求：${caseContext.requirement}`);
  if (caseContext.knowledgePoints?.length) parts.push(`- 知识点：${caseContext.knowledgePoints.join('、')}`);
  if (caseContext.studentRole) parts.push(`- 学生角色：${caseContext.studentRole}`);
  if (caseContext.currentScene) parts.push(`- 当前场景：${caseContext.currentScene}`);
  if (caseContext.completedScenes?.length) parts.push(`- 已完成场景：${caseContext.completedScenes.join('、')}`);

  parts.push('\n请根据以上上下文，针对性地回答学生的问题。');
  return parts.join('\n');
}

// Production: serve static files
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API server running on port ${PORT}`);
});
