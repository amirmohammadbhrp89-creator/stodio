import React, { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudio } from '../../contexts/StudioContext';
import { requestAssistantReply } from '../../services/apiClient';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'پیشنهاد زاویه دوربین و نورپردازی برای صحنه اول',
  'بهبود پرامپت بصری و حفظ انسجام شخصیت‌ها',
  'بازنویسی دیالوگ با لحن سینمایی‌تر',
];

export function StudioAssistantDrawer() {
  const { settings } = useAuth();
  const { assistantOpen, setAssistantOpen, activeProject, characters, scenes } = useStudio();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!assistantOpen) return null;

  const sendMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: queryText }];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setLoading(true);
    setError(null);

    try {
      const charactersSummary = characters
        .slice(0, 8)
        .map((c) => `${c.name} (${c.role}): ${c.appearanceDescription}`)
        .join(' | ');
      const scenesSummary = scenes
        .slice(0, 8)
        .map((s) => `صحنه ${s.sceneNumber} (${s.title}): ${s.description.slice(0, 120)}`)
        .join(' | ');

      const res = await requestAssistantReply({
        message: queryText,
        projectContext: {
          title: activeProject?.title || 'بدون پروژه فعال',
          genre: activeProject?.genre || 'drama',
          visualStyle: activeProject?.visualStyle || 'cinematic',
          status: activeProject?.status || 'planning',
          charactersSummary,
          scenesSummary,
          activeSceneText: scenes[0]
            ? `${scenes[0].title}: ${scenes[0].description}`
            : undefined,
        },
        history: messages,
        model: settings?.defaultTextModel,
      });

      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت پاسخ دستیار');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-full sm:w-[400px] bg-[#10131D] border-r border-slate-800 flex flex-col shadow-2xl">
      <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Bot className="w-5 h-5 text-violet-400" />
          <div>
            <h3 className="text-sm font-bold text-white">دستیار هوشمند استودیو</h3>
            <p className="text-[11px] text-slate-400 truncate max-w-[240px]">
              {activeProject ? `متصل به پروژه: ${activeProject.title}` : 'ابتدا یک پروژه را انتخاب کنید'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAssistantOpen(false)}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg"
          aria-label="بستن دستیار"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed bg-[#161B28] border border-slate-800 rounded-lg p-3.5">
              من ساختار پروژه، شخصیت‌ها و صحنه‌های شما را می‌شناسم. می‌توانید برای بهبود صحنه، بازنویسی دیالوگ، پیشنهاد زاویه دوربین یا مهندسی پرامپت کمک بگیرید.
            </p>
            <div className="space-y-2">
              <div className="text-[11px] text-slate-400">پیشنهادهای سریع:</div>
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="w-full text-right text-xs px-3 py-2 rounded-lg bg-[#151926] hover:bg-slate-800/80 border border-slate-800 text-slate-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-violet-600/20 border border-violet-500/30 text-slate-100 mr-6'
                : 'bg-[#161B28] border border-slate-800 text-slate-200 ml-4'
            }`}
          >
            {m.text}
          </div>
        ))}

        {loading && (
          <div className="text-xs text-violet-300 bg-[#161B28] border border-slate-800 rounded-xl p-3">
            در حال تحلیل پروژه و نگارش پیشنهاد...
          </div>
        )}

        {error && (
          <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 border-t border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="سؤال یا دستور کارگردانی بنویسید..."
          className="flex-1 bg-[#161B28] border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50 transition-colors"
          aria-label="ارسال"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
