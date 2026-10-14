import React, { useState, useRef, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/auth';
import { assistantApi } from '@/api/assistant';
import type { AIConversation, AIChatMessage } from '@/types';
import { Bot, Send, Plus, MessageSquare, Loader2 } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui';
import { toast } from '@/store/toast';

const starterQuestions = [
  'How do I differentiate T1 vs T2 hyperintensities in dementia MRI?',
  'What Grad-CAM attention patterns indicate moderate dementia?',
  'Which brain regions are most affected in early Alzheimer\'s disease?',
  'How should I interpret hippocampal atrophy grading on MRI?',
  'What are the FLAIR signal abnormalities in Lewy body dementia?',
];

export default function RadiologistAssistant() {
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConv, setActiveConv] = useState<AIConversation | null>(null);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    assistantApi.listConversations()
      .then(setConversations)
      .catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const createAndSelect = async () => {
    try {
      const conv = await assistantApi.createConversation(`Radiology Chat ${new Date().toLocaleDateString()}`);
      setConversations((prev) => [conv, ...prev]);
      setActiveConv(conv);
      setMessages([]);
    } catch {
      toast.error('Failed to create conversation');
    }
  };

  const selectConversation = async (conv: AIConversation) => {
    setActiveConv(conv);
    try {
      const msgs = await assistantApi.getMessages(conv.id);
      setMessages(msgs);
    } catch {
      setMessages([]);
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    let conv = activeConv;
    if (!conv) {
      try {
        conv = await assistantApi.createConversation('Radiology Chat');
        setConversations((prev) => [conv!, ...prev]);
        setActiveConv(conv);
      } catch {
        toast.error('Failed to start conversation');
        return;
      }
    }

    const userMsg: AIChatMessage = { id: 'tmp', conversation_id: conv.id, role: 'user', content: text, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const reply = await assistantApi.sendMessage(conv.id, text);
      setMessages((prev) => [...prev, reply]);
    } catch {
      toast.error('Failed to get AI response');
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell title="Radiology AI Assistant">
      <div className="max-w-6xl mx-auto h-[calc(100vh-120px)] flex gap-4">
        {/* Conversations Sidebar */}
        <div className="w-64 shrink-0 flex flex-col gap-3">
          <button onClick={createAndSelect} className="btn-primary w-full">
            <Plus size={16} /> New Consultation
          </button>
          <div className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
            {conversations.length === 0 ? (
              <p className="text-xs text-text-muted text-center p-4">No conversations yet</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectConversation(c)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    activeConv?.id === c.id ? 'bg-primary/20 text-white' : 'text-text-secondary hover:bg-bg-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare size={13} className="shrink-0" />
                    <span className="truncate">{c.title}</span>
                  </div>
                  <div className="text-[10px] text-text-muted mt-0.5 ml-5">{new Date(c.created_at).toLocaleDateString()}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Panel */}
        <Card className="flex-1 flex flex-col p-0 overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-border">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 flex items-center justify-center">
              <Bot size={18} className="text-violet-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-text-primary">NeuroAI Radiology Assistant</div>
              <div className="text-xs text-text-muted">Powered by Gemini · Neuro-imaging specialist mode</div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-violet-600/10 border border-violet-600/20 flex items-center justify-center">
                  <Bot size={28} className="text-violet-400" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-text-primary mb-1">Radiology AI Assistant</h3>
                  <p className="text-xs text-text-muted max-w-sm">Ask about MRI interpretation, Grad-CAM findings, dementia staging, or brain anatomy.</p>
                </div>
                <div className="grid grid-cols-1 gap-2 w-full max-w-sm">
                  {starterQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="text-xs text-left p-3 bg-bg-muted border border-border rounded-xl hover:border-primary/40 hover:bg-primary/5 transition-colors text-text-secondary"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-violet-600/20 flex items-center justify-center shrink-0 mr-2 mt-0.5">
                      <Bot size={14} className="text-violet-400" />
                    </div>
                  )}
                  <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-bg-muted text-text-primary rounded-bl-sm border border-border'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="w-7 h-7 rounded-lg bg-violet-600/20 flex items-center justify-center shrink-0 mr-2 mt-0.5">
                  <Bot size={14} className="text-violet-400" />
                </div>
                <div className="px-4 py-3 bg-bg-muted rounded-2xl rounded-bl-sm border border-border">
                  <Loader2 size={16} className="animate-spin text-text-muted" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <form onSubmit={(e) => { e.preventDefault(); sendMessage(input); }} className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about MRI findings, dementia staging, Grad-CAM interpretation..."
                className="input flex-1 text-sm"
                disabled={sending}
              />
              <button type="submit" disabled={sending || !input.trim()} className="btn-primary shrink-0">
                <Send size={16} />
              </button>
            </form>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
