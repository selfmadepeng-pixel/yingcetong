'use client';

import { Bot, ChevronDown, ChevronUp, Loader2, Send, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface CaseContext {
  caseTitle?: string;
  module?: string;
  chapter?: string;
  knowledgePoints?: string[];
  requirement?: string;
  currentScene?: string;
  completedScenes?: string[];
  studentRole?: string;
}

interface AIAssistantProps {
  caseContext: CaseContext;
}

export function AIAssistant({ caseContext }: AIAssistantProps) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);

  async function sendMessage() {
    const text = input.trim();
    if (!text || streaming) return;

    const userMessage: ChatMessage = { role: 'user', content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);

    const assistantMessage: ChatMessage = { role: 'assistant', content: '' };
    setMessages([...newMessages, assistantMessage]);

    try {
      abortRef.current = new AbortController();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, caseContext }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No reader');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              assistantMessage.content = assistantMessage.content || parsed.error;
              setMessages([...newMessages, { ...assistantMessage }]);
              continue;
            }
            if (parsed.content) {
              assistantMessage.content += parsed.content;
              setMessages([...newMessages, { ...assistantMessage }]);
            }
          } catch { /* skip malformed chunks */ }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        assistantMessage.content = assistantMessage.content || '抱歉，AI 助手暂时无法响应，请稍后重试。';
        setMessages([...newMessages, { ...assistantMessage }]);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clearChat() {
    abortRef.current?.abort();
    setMessages([]);
    setStreaming(false);
  }

  if (!open) {
    return (
      <button className="ai-assistant-fab" onClick={() => setOpen(true)} aria-label="打开 AI 助手">
        <Bot />
      </button>
    );
  }

  return (
    <div className={`ai-assistant-panel ${minimized ? 'minimized' : ''}`}>
      <div className="ai-assistant-header">
        <div className="ai-assistant-title">
          <Bot />
          <div>
            <strong>AI 教学助手</strong>
            <small>{caseContext.caseTitle ?? '实训辅助'}</small>
          </div>
        </div>
        <div className="ai-assistant-actions">
          <button onClick={() => setMinimized(!minimized)} aria-label={minimized ? '展开' : '最小化'}>
            {minimized ? <ChevronUp /> : <ChevronDown />}
          </button>
          <button onClick={clearChat} aria-label="清空对话" title="清空对话">
            <Trash2 />
          </button>
          <button onClick={() => { setOpen(false); setMinimized(false); }} aria-label="关闭">
            <X />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <div className="ai-assistant-messages">
            {messages.length === 0 && (
              <div className="ai-assistant-welcome">
                <Bot />
                <p>你好！我是影策通 AI 教学助手。</p>
                <p>关于当前案例 <strong>「{caseContext.caseTitle ?? ''}」</strong>，有任何疑问都可以问我。</p>
                <div className="ai-assistant-suggestions">
                  <button onClick={() => setInput('这个案例的核心知识点是什么？')}>核心知识点</button>
                  <button onClick={() => setInput('当前场景我应该注意什么？')}>当前场景要点</button>
                  <button onClick={() => setInput('如何做好质量控制？')}>质量控制</button>
                </div>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`ai-message ${msg.role}`}>
                <div className="ai-message-content">
                  {msg.content || (streaming && i === messages.length - 1 ? <Loader2 className="ai-typing" /> : null)}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="ai-assistant-input">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入问题..."
              rows={1}
              disabled={streaming}
            />
            <button onClick={sendMessage} disabled={!input.trim() || streaming} aria-label="发送">
              {streaming ? <Loader2 className="ai-typing" /> : <Send />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
