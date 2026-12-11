import React, { useState } from 'react';
import { Bot, Send, ShieldAlert, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const QUICK_PROMPTS = [
  'How should my workout schedule look this week?',
  'What are my daily calorie, protein, and water targets?',
  'How is my weight and recovery trend looking?',
  'What equipment alternatives can I use at home?'
];

export default function FitnessAssistant() {
  const { profile, metrics } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am your FormFit AI Fitness Assistant. Ask me about exercise technique, workout selection, equipment alternatives, nutrition estimates, recovery, or interpreting your logged progress.'
    }
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendMessage = async (textToSend) => {
    const trimmed = String(textToSend || input).trim();
    if (!trimmed || sending) return;

    setMessages(prev => [...prev, { role: 'user', text: trimmed }]);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const res = await api.askAssistant(trimmed);
      setMessages(prev => [...prev, { role: 'assistant', text: res.reply, source: res.source }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: err.message || 'Could not reach assistant right now.' }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-5">

      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden hero-mesh-bg text-white p-6 shadow-xl">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#6D28D9] flex items-center justify-center shrink-0">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">Intelligent Fitness Assistant</h1>
              <p className="text-xs text-[#CBD5E1]">
                Context synced: {profile?.experience || 'Beginner'} • {profile?.primaryGoal || 'General fitness'} • {metrics?.recommended?.calories || '--'} kcal target
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Boundary Banner */}
      <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/60 border border-[#FDE68A] text-xs text-[#172554] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
        <span>
          <strong>Safety & Medical Scope:</strong> This assistant provides fitness & educational nutrition guidance using your logged data. It cannot diagnose medical conditions, prescribe medication, or clear training through pain.
        </span>
      </div>

      {/* Chat Container */}
      <div className="calm-card p-5 flex flex-col h-[500px]">
        <div className="flex flex-wrap gap-2 pb-3 border-b border-[#E2E8F0]">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              className="px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#EDE9FE] border border-[#DCE3F0] text-[11px] font-bold text-[#172554] flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-[#6D28D9]" />
              <span>{q}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex items-start gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-[#172554] text-white'
                  : 'bg-[#F8FAFC] border border-[#DCE3F0] text-[#172554]'
              }`}>
                {m.text}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-[#172554] text-white flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="text-xs text-[#64748B] italic pl-10">Thinking based on your profile & logs...</div>
          )}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          className="pt-3 border-t border-[#E2E8F0] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about form, muscle groups, swaps, macros, recovery..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#DCE3F0] text-xs text-[#172554] focus:border-[#6D28D9] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-2.5 rounded-full btn-shimmer text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
