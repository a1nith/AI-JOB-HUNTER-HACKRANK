import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import { listAssistantMessages, saveAssistantMessage } from '../lib/firestoreService';
import type { AssistantMessageRecord } from '../types';

const STARTER_PROMPTS = [
  'How should I structure my off-campus job search in India over the next 4 weeks?',
  'Review my current skills and suggest 2 high-impact portfolio projects for internships.',
  'How do I write a concise cold message to a hiring manager on LinkedIn?',
  'How should I approach salary expectations as a fresher or entry-level engineer?',
];

export function CareerAssistantView() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<AssistantMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;
    void listAssistantMessages(user.uid).then(setMessages).catch(() => {});
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || !user || sending) return;
    setError(null);
    setInput('');
    setSending(true);

    const optimisticUser: AssistantMessageRecord = {
      id: `tmp-u-${Date.now()}`,
      userId: user.uid,
      sender: 'user',
      content: clean,
    };
    const nextHistory = [...messages, optimisticUser];
    setMessages(nextHistory);

    try {
      await saveAssistantMessage(user.uid, 'user', clean);
      const res = await postApi<{ reply: string }>('/api/ai/career-chat', {
        profile: profile || {},
        history: nextHistory.map((m) => ({ sender: m.sender, content: m.content })),
        message: clean,
      });

      await saveAssistantMessage(user.uid, 'assistant', res.reply);
      setMessages((prev) => [
        ...prev,
        {
          id: `tmp-a-${Date.now()}`,
          userId: user.uid,
          sender: 'assistant',
          content: res.reply,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach Career Assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5 flex flex-col h-[calc(100vh-140px)] min-h-[540px]">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Career Assistant</h1>
        <p className="text-sm text-slate-600 mt-1">
          Context-aware guidance on resumes, Indian &amp; international hiring strategy, outreach, and interview prep.
        </p>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="py-8 max-w-2xl mx-auto text-center space-y-5">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1E40AF] flex items-center justify-center mx-auto">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Ask anything about your career strategy
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Tailored to your profile ({profile?.experienceLevel || 'Candidate'} ·{' '}
                  {profile?.targetRegion || 'India'})
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="p-3 text-xs text-slate-700 bg-[#F8F9FB] border border-slate-200 hover:border-[#1E40AF] rounded-lg cursor-pointer transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.sender === 'user'
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-[#F8F9FB] border border-slate-200 text-slate-800'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-[#F8F9FB] border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 bg-white flex gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about resume feedback, off-campus applications, salary negotiation..."
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
