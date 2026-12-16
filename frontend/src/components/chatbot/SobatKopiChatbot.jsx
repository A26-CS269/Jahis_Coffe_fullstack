import {
  Coffee,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  sendChatToSobatKopi,
  warmUpChatbot,
} from '../../services/aiService.js';
import ChatMessageContent from './ChatMessageContent.jsx';

const CHAT_STORAGE_KEY = 'jahis_sobat_kopi_chat_v1';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Halo! Selamat datang di **JahisCoffee** — *"Terangi Jalanmu"* ☕✨\n\nAku **Sobat Kopi Jahis**, asisten barista AI kamu. Mau cari rekomendasi kopi susu, matcha, minuman segar, atau tanya harga menu? Tanyakan saja!',
};

const QUICK_PROMPTS = [
  'Rekomendasi kopi susu favorit?',
  'Menu non-coffee yang segar apa aja?',
  'Kopi yang cocok buat fokus kerja?',
  'Menu harga Rp 10.000 ada apa aja?',
];

export default function SobatKopiChatbot({
  hasMobileFloatingCart = false,
  hasMobileBottomBar = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(CHAT_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : [WELCOME_MESSAGE];
    } catch {
      return [WELCOME_MESSAGE];
    }
  });
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    warmUpChatbot();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Abaikan bila sessionStorage penuh
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages, isSending]);

  const handleSendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText ?? inputText).trim();
      if (!text || isSending) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      };

      const historyBeforeNew = messages.filter((m) => m.id !== 'welcome');
      setMessages((prev) => [...prev, userMsg]);
      setInputText('');
      setIsSending(true);

      try {
        const reply = await sendChatToSobatKopi({
          message: text,
          history: historyBeforeNew,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: reply,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            isError: true,
            content:
              err.message ||
              'Maaf, koneksi ke Sobat Kopi AI sedang terganggu. Coba kirim ulang ya!',
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [inputText, isSending, messages]
  );

  // Dengarkan event buka chat dari tombol di Beranda / Dashboard
  useEffect(() => {
    function handleOpenEvent(event) {
      const prompt = event.detail?.prompt || '';
      setIsOpen(true);
      warmUpChatbot();
      if (prompt) {
        handleSendMessage(prompt);
      }
    }
    window.addEventListener('open-sobat-kopi-chat', handleOpenEvent);
    return () =>
      window.removeEventListener('open-sobat-kopi-chat', handleOpenEvent);
  }, [handleSendMessage]);

  function handleResetChat() {
    if (isSending) return;
    setMessages([WELCOME_MESSAGE]);
    sessionStorage.removeItem(CHAT_STORAGE_KEY);
  }

  // Posisi tombol mengambang di mobile menyesuaikan bottom nav & floating cart bar
  const mobileBottomClass = hasMobileFloatingCart
    ? 'bottom-[142px]'
    : hasMobileBottomBar
    ? 'bottom-[76px]'
    : 'bottom-5';

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            warmUpChatbot();
            setIsOpen(true);
          }}
          aria-label="Buka Chat Sobat Kopi Jahis AI"
          className={`fixed right-4 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-espresso-900 py-3 pr-4 pl-3.5 text-white shadow-xl ring-2 ring-amber-cta/80 transition hover:-translate-y-0.5 hover:bg-coffee-900 active:scale-95 md:right-6 md:bottom-6 ${mobileBottomClass}`}
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-amber-cta text-espresso-900">
            <MessageCircle className="h-4 w-4 stroke-[2.5]" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-espresso-900" />
          </span>
          <span className="text-left">
            <span className="block text-[11px] leading-none font-extrabold text-amber-cta">
              Sobat Kopi AI
            </span>
            <span className="mt-0.5 block text-[10px] leading-none text-cream-100">
              Tanya Barista
            </span>
          </span>
        </button>
      )}

      {/* Chat Drawer / Window */}
      {isOpen && (
        <div className="animate-slide-up fixed inset-x-3 bottom-3 z-50 flex h-[min(560px,82dvh)] flex-col overflow-hidden rounded-3xl bg-cream-50 shadow-2xl ring-1 ring-espresso-900/15 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[390px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-espresso-950 via-espresso-900 to-coffee-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-cta text-espresso-900 shadow-xs">
                <Coffee className="h-5 w-5" />
                <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-espresso-900" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-extrabold text-white">
                    Sobat Kopi Jahis
                  </h3>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold text-amber-cta">
                    <Sparkles className="h-2.5 w-2.5" />
                    AI Barista
                  </span>
                </div>
                <p className="text-[11px] text-cream-200/85">
                  Siap bantu rekomendasi kopi &amp; menu
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Mulai ulang percakapan"
                aria-label="Reset percakapan"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-cream-100 transition hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup chat"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-cream-100 transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isUser && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-espresso-900 text-amber-cta">
                      <Coffee className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                      isUser
                        ? 'rounded-br-sm bg-espresso-900 text-white'
                        : msg.isError
                        ? 'rounded-bl-sm bg-red-50 text-red-800 ring-1 ring-red-200'
                        : 'rounded-bl-sm bg-white text-espresso-900 ring-1 ring-cream-200'
                    }`}
                  >
                    <ChatMessageContent content={msg.content} />
                  </div>

                  {isUser && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-cream-200 text-espresso-900">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-end gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-espresso-900 text-amber-cta">
                  <Coffee className="h-3.5 w-3.5" />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-[11px] font-semibold text-coffee-600 shadow-2xs ring-1 ring-cream-200">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-caramel-600" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-caramel-600 [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-caramel-600 [animation-delay:300ms]" />
                  <span className="ml-1">Sobat Kopi sedang mengetik...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Suggestions (when conversation is fresh) */}
          {messages.length <= 2 && !isSending && (
            <div className="border-t border-cream-200/70 bg-cream-100/50 px-3.5 py-2">
              <p className="mb-1.5 text-[10px] font-bold text-coffee-500">
                Pertanyaan Populer:
              </p>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSendMessage(q)}
                    className="shrink-0 cursor-pointer rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-espresso-900 ring-1 ring-cream-200 transition hover:bg-amber-cta/20 hover:ring-amber-cta"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 border-t border-cream-200 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              disabled={isSending}
              onChange={(e) => setInputText(e.target.value)}
              maxLength={400}
              placeholder="Tanya rekomendasi kopi atau menu..."
              className="min-w-0 flex-1 rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-espresso-900 ring-1 ring-cream-200 placeholder:text-coffee-500/70 focus:bg-white focus:ring-2 focus:ring-amber-cta focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              aria-label="Kirim pesan"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-amber-cta text-espresso-900 shadow-xs transition hover:bg-amber-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
