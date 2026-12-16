import { apiRequest } from './api.js';

let warmedUp = false;

export function warmUpChatbot() {
  if (warmedUp) return;
  warmedUp = true;
  apiRequest('/ai/health').catch(() => {
    warmedUp = false;
  });
}

export async function sendChatToSobatKopi({ message, history = [] }) {
  const cleanHistory = history
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim()
    )
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content }));

  const res = await apiRequest('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      message: message.trim(),
      history: cleanHistory,
    }),
  });

  return (
    res.data?.reply || 'Maaf, saya belum menangkap pesanmu. Bisa diulangi?'
  );
}

export async function fetchSalesForecast(days = 7) {
  const safeDays = Math.max(1, Math.min(30, Number(days) || 7));
  const res = await apiRequest(`/ai/forecast?days=${safeDays}`);
  return res.data;
}

export function openSobatKopiChat(initialPrompt = '') {
  window.dispatchEvent(
    new CustomEvent('open-sobat-kopi-chat', {
      detail: { prompt: initialPrompt },
    })
  );
}
