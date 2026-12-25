import { Config, HeaderUtils, LLMClient } from 'coze-coding-dev-sdk';

export const CHAT_MODEL = 'doubao-seed-2-0-lite-260215';
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;
const MAX_CONTEXT_CHARS = 300;
const MAX_LIST_ITEMS = 12;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CaseContext {
  caseTitle?: string;
  module?: string;
  chapter?: string;
  knowledgePoints?: string[];
  requirement?: string;
  currentScene?: string;
  completedScenes?: string[];
  studentRole?: string;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;

export function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT) return false;
  bucket.count += 1;
  return true;
}

function cleanText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, MAX_CONTEXT_CHARS);
  return trimmed || undefined;
}

function cleanList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((entry) => cleanText(entry))
    .filter((entry): entry is string => Boolean(entry))
    .slice(0, MAX_LIST_ITEMS);
  return items.length ? items : undefined;
}

export function sanitizeCaseContext(input: unknown): CaseContext {
  const raw = (input ?? {}) as Record<string, unknown>;
  return {
    caseTitle: cleanText(raw.caseTitle),
    module: cleanText(raw.module),
    chapter: cleanText(raw.chapter),
    requirement: cleanText(raw.requirement),
    currentScene: cleanText(raw.currentScene),
    studentRole: cleanText(raw.studentRole),
    knowledgePoints: cleanList(raw.knowledgePoints),
    completedScenes: cleanList(raw.completedScenes),
  };
}

export function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  const messages: ChatMessage[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== 'object') continue;
    const { role, content } = entry as { role?: unknown; content?: unknown };
    if (role !== 'user' && role !== 'assistant') continue;
    if (typeof content !== 'string') continue;
    const text = content.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!text) continue;
    messages.push({ role, content: text });
  }
  return messages.slice(-MAX_MESSAGES);
}

export function buildSystemPrompt(caseContext?: CaseContext): string {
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

export function createChatStream(headers: Headers, messages: ChatMessage[], systemPrompt: string) {
  const forwardHeaders = HeaderUtils.extractForwardHeaders(headers);
  const client = new LLMClient(new Config(), forwardHeaders);
  return client.stream(
    [{ role: 'system' as const, content: systemPrompt }, ...messages],
    { model: CHAT_MODEL, temperature: 0.7 },
  );
}
