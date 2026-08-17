import React, { useState, useRef, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { assistantApi } from '@/api/assistant';
import type { AIConversation, AIChatMessage } from '@/types';
import { Bot, Send, Plus, MessageSquare, Loader2, AlertCircle } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui';
import { toast } from '@/store/toast';

const starterQuestions = [
  'What do my MRI results indicate about dementia risk?',
  'What lifestyle changes can help slow cognitive decline?',
  'Can you explain the Grad-CAM heatmap findings?',
  'What are the stages of Alzheimer\'s disease?',
  'How often should I get follow-up MRI scans?',
];

export default function AIAssistantPage() {
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConv, setActiveConv] = useState<AIConversation | null>(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadConversations = async () => {
    try {
      const convs = await assistantApi.listConversations();
      setConversations(convs);
    } catch { /* empty */ }
  };

  const createAndSelect = async () => {
    try {
      const conv = await assistantApi.createConversation(`Medical Chat ${new Date().toLocaleDateString()}`);
      setConversations((prev) => [conv, ...prev]);
      setActiveConv(conv);
      setMessages([]);
    } catch {
      toast.error('Failed to create conversation');
    }
  };

  const selectConversation = async (conv: AIConversation) => {
    setActiveConv(conv);
    setLoading(true);
    try {
      const msgs = await assistantApi.getMessages(conv.id);
      setMessages(msgs);
    } catch { setMessages([]); }
    setLoading(false);
  };

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || sending) return;

    let conv = activeConv;
    if (!conv) {
      try {
        conv = await assistantApi.createConversation('Medical Chat');
        setConversations((prev) => [conv!, ...prev]);
        setActiveConv(conv);
      } catch {
        toast.error('Failed to start conversation');
        return;
      }
    }

    const userMsg: AIChatMessage = {
      id: crypto.randomUUID(),
      conversation_id: conv.id,
      role: 'user',
      content: msg,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const reply = await assistantApi.sendMessage(conv.id, msg, user?.preferred_language || 'en');
      setMessages((prev) => [...prev, reply]);
    } catch {
      const errMsg: AIChatMessage = {
        id: crypto.randomUUID(),
        conversation_id: conv.id,
        role: 'assistant',
        content: 'I apologize — I encountered a temporary issue. Please try again in a moment.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell title="AI Medical Assistant">
      <div className="flex gap-5 h-[calc(100vh-5rem)]">
        {/* Sidebar */}
        <div className="w-64 flex-shrink-0 flex flex-col gap-3">
          <button
            onClick={createAndSelect}
            className="btn-primary w-full"
          >
            <Plus size={16} /> New Conversation
          </button>

          <Card padding="p-0" className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-sm text-text-muted">No conversations yet</div>
            ) : (
              <ul>
                {conversations.map((conv) => (
                  <li key={conv.id}>
                    <button
                      onClick={() => selectConversation(conv)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 transition-colors border-b border-border
                        ${activeConv?.id === conv.id ? 'bg-primary-50 text-primary' : 'hover:bg-bg-muted text-text-secondary'}`}
                    >
                      <MessageSquare size={14} className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{conv.title}</div>
                        <div className="text-xs text-text-muted">
                          {new Date(conv.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Card padding="p-0" className="flex-1 flex flex-col overflow-hidden">
            {/* Chat header */}
            <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Bot size={18} className="text-primary" />
              </div>
              <div>
                <div className="text-sm font-semibold text-text-primary">
                  {activeConv?.title || 'AI Medical Assistant'}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-text-muted">
                  <span className="w-1.5 h-1.5 rounded-full bg-success pulse-dot" />
                  Powered by Gemini AI · Clinical Support Mode
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 size={24} className="animate-spin text-primary" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Bot size={32} className="text-primary" />
                  </div>
                  <div className="text-center">
                    <h3 className="font-semibold text-text-primary mb-1">Ask your AI Medical Assistant</h3>
                    <p className="text-sm text-text-muted max-w-sm">
                      Get clinical information, help interpreting your MRI results, or ask general questions about dementia and cognitive health.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                    {starterQuestions.map((q) => (
                      <button
                        key={q}
                        onClick={() => sendMessage(q)}
                        className="text-xs px-3 py-2 rounded-lg bg-bg-muted border border-border hover:bg-primary-50 hover:border-primary hover:text-primary transition-all text-text-secondary"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-warning-600 bg-warning-50 border border-warning-100 rounded-lg px-4 py-3 max-w-md">
                    <AlertCircle size={14} className="shrink-0" />
                    AI responses are for informational purposes only and do not constitute medical advice.
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
                          <Bot size={14} className="text-primary" />
                        </div>
                      )}
                      <div
                        className={`max-w-[70%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap
                          ${msg.role === 'user'
                            ? 'chat-bubble-user'
                            : 'chat-bubble-ai'
                          }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                        <Bot size={14} className="text-primary" />
                      </div>
                      <div className="chat-bubble-ai px-4 py-3">
                        <div className="flex gap-1 items-center h-4">
                          {[0, 0.15, 0.3].map((delay, i) => (
                            <span
                              key={i}
                              className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce"
                              style={{ animationDelay: `${delay}s` }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border">
              <form
                onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
                className="flex gap-3"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about your health, MRI results, or dementia…"
                  className="flex-1 input"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className="btn-primary px-4 disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </form>
              <p className="text-xs text-text-muted mt-2 text-center">
                For emergencies, contact your healthcare provider directly.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
