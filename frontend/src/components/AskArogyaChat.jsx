import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Mic,
  MicOff,
  CheckCheck,
  RefreshCw,
  AlertCircle,
  Volume2,
  Loader2
} from 'lucide-react';
import api from '../api';
import { useAppContext } from '../context/AppContext';
import { useVoicePipeline } from '../hooks/useVoicePipeline';
import { Card, Chip, CheckList, Skeleton } from './shared';

const SUGGESTION_CHIPS = [
  { label: 'Related Tips', prompt: 'What related health and preventive care tips should I follow?' },
  { label: 'Medicine Info', prompt: 'Can you share general medicine timing and safety guidance?' },
  { label: 'More', prompt: 'What warning signs should prompt me to see a doctor?' }
];

const DISCLAIMER_TEXT = 'This is general advice. Always consult a doctor for proper diagnosis.';

function getUserFirstName() {
  try {
    const raw = localStorage.getItem('aarogya_user');
    if (!raw) return 'there';
    const parsed = JSON.parse(raw);
    const full = (parsed?.name || '').trim();
    return full ? full.split(/\s+/)[0] : 'there';
  } catch {
    return 'there';
  }
}

function getHistoryStorageKey() {
  try {
    const raw = localStorage.getItem('aarogya_user');
    const parsed = raw ? JSON.parse(raw) : null;
    const uid = parsed?._id || parsed?.id || 'anon';
    return `aarogya_chat_history_${uid}`;
  } catch {
    return 'aarogya_chat_history_anon';
  }
}

function parseBotAnswer(content) {
  const lines = String(content || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  let leadIn = '';
  const bullets = [];
  const paragraphs = [];
  let sourcesLine = '';

  lines.forEach((line) => {
    if (line.startsWith('**Sources:**') || line.startsWith('Sources:')) {
      sourcesLine = line.replace(/\*/g, '');
      return;
    }
    const bulletMatch = line.match(/^[-•*]\s+(.*)$/) || line.match(/^\d+\.\s+(.*)$/);
    if (bulletMatch) {
      bullets.push(bulletMatch[1].replace(/\*\*/g, ''));
      return;
    }
    if (!leadIn) {
      leadIn = line.replace(/\*\*/g, '');
    } else {
      paragraphs.push(line.replace(/\*\*/g, ''));
    }
  });

  return { leadIn, bullets, paragraphs, sourcesLine };
}

export default function AskArogyaChat({ onBack }) {
  const { use24Hour, showToast } = useAppContext();
  const firstName = getUserFirstName();
  const storageKey = getHistoryStorageKey();

  const [historyLoading, setHistoryLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [failedPrompt, setFailedPrompt] = useState(null);

  const endRef = useRef(null);

  const {
    isRecording: isListening,
    isProcessing: isVoiceProcessing,
    toggleRecording: handleMicToggle,
    playResponseAudio
  } = useVoicePipeline({
    onResult: (res) => {
      const nowIso = new Date().toISOString();
      const newMsgs = [];
      if (res.transcript) {
        newMsgs.push({
          id: `u-${Date.now()}`,
          role: 'user',
          content: res.transcript,
          timestamp: nowIso,
          delivered: true
        });
      }
      if (res.replyText) {
        newMsgs.push({
          id: `b-${Date.now() + 1}`,
          role: 'assistant',
          content: res.replyText,
          audioBase64: res.audioBase64 || null,
          mimeType: res.mimeType || null,
          language: res.language || 'en',
          timestamp: nowIso
        });
      }
      if (newMsgs.length > 0) {
        setMessages(prev => [...prev, ...newMsgs]);
      }
    }
  });

  // Load persisted chat history on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          setHistoryLoading(false);
          return;
        }
      }
    } catch (err) {
      console.error('[AskArogyaChat] Failed to load local history:', err);
    }
    setMessages([]);
    setHistoryLoading(false);
  }, [storageKey]);

  // Persist messages across app restarts
  useEffect(() => {
    if (historyLoading) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch (err) {
      console.error('[AskArogyaChat] Failed to save local history:', err);
    }
  }, [messages, historyLoading, storageKey]);

  // Auto-scroll to newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, historyLoading]);

  const formatTime = useCallback(
    (iso) => {
      const d = iso ? new Date(iso) : new Date();
      return d.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: !use24Hour
      });
    },
    [use24Hour]
  );

  const sendQuery = async (textToSend, isRetry = false) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || isSending) return;

    setFailedPrompt(null);

    if (!isRetry) {
      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
        delivered: true
      };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
    }

    setIsSending(true);
    try {
      const historyPayload = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }));

      const response = await api.post('/chat/ask-arogya', {
        message: trimmed,
        activePrescriptions: 'None currently active',
        history: historyPayload
      });

      const data = response.data || {};
      let answerText = data.answer || '';
      if (Array.isArray(data.sources) && data.sources.length > 0) {
        answerText += `\n\n**Sources:** *${data.sources.join(', ')}*`;
      }

      const botMsg = {
        id: `b-${Date.now()}`,
        role: 'assistant',
        content: answerText,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error('[AskArogyaChat] Request failed:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      setFailedPrompt({
        text: trimmed,
        error: err.response?.data?.error || 'Unable to reach AI Health Assistant. Please retry.'
      });
      showToast('Message failed to send. Tap Retry.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuery(input);
  };

  const hasBotAnswers = messages.some(m => m.role === 'assistant');

  return (
    <div
      style={{ background: 'var(--gradient-mint)' }}
      className="h-[calc(100dvh-66px-env(safe-area-inset-bottom,0px))] flex flex-col overflow-hidden relative"
    >
      {/* Faint corner leaf decorations */}
      <svg
        viewBox="0 0 120 120"
        className="absolute top-20 right-0 w-28 h-28 opacity-[0.07] pointer-events-none"
        aria-hidden="true"
      >
        <path d="M110 10C60 15 25 50 20 100C70 95 105 60 110 10Z" fill="var(--color-green-accent)" />
      </svg>
      <svg
        viewBox="0 0 120 120"
        className="absolute bottom-20 left-0 w-28 h-28 opacity-[0.07] pointer-events-none"
        aria-hidden="true"
      >
        <path d="M10 110C15 60 50 25 100 20C95 70 60 105 10 110Z" fill="var(--color-green-accent)" />
      </svg>

      {/* Header: dark green gradient with wavy bottom curve, back arrow, white rounded square + green bot icon, left-aligned title */}
      <header
        style={{ background: 'var(--gradient-green)' }}
        className="relative text-white pt-4 pb-8 px-4 shrink-0 z-20"
      >
        <div className="flex items-center gap-2.5 min-h-[44px]">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-11 h-11 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>
          <div
            style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-green-accent)' }}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
          >
            <Bot size={18} />
          </div>
          <h1 className="text-base font-semibold tracking-tight truncate">
            AI Health Assistant
          </h1>
        </div>

        <svg
          viewBox="0 0 430 24"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-5 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M0,10 C120,26 310,-4 430,14 L430,24 L0,24 Z" fill="var(--color-mint-start)" />
        </svg>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 relative z-10">
        {historyLoading ? (
          <div className="space-y-3">
            <Skeleton lines={3} />
            <Skeleton lines={2} />
          </div>
        ) : (
          <>
            {/* Always show greeting bubble */}
            <div className="flex justify-start">
              <div
                style={{
                  backgroundColor: 'var(--color-surface)',
                  boxShadow: 'var(--shadow-card)'
                }}
                className="max-w-[84%] rounded-[20px] rounded-tl-[6px] p-4 text-xs text-[var(--color-text-primary)] space-y-1.5"
              >
                <p className="font-bold text-sm">Hi {firstName}! 👋</p>
                <p>How can I help you today?</p>
                <p className="text-[var(--color-text-secondary)] leading-relaxed">
                  Ask me about symptoms, medicines, reports, or health tips.
                </p>
                <div className="text-[10px] text-[var(--color-text-secondary)] text-right pt-1">
                  {formatTime()}
                </div>
              </div>
            </div>

            {/* Conversation History */}
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex flex-col items-end space-y-1">
                    <div
                      style={{
                        background: 'var(--gradient-green)',
                        boxShadow: 'var(--shadow-card)'
                      }}
                      className="max-w-[82%] rounded-[20px] rounded-br-[6px] px-4 py-3 text-xs text-white leading-relaxed"
                    >
                      {msg.content}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-[var(--color-text-secondary)] px-1">
                      <span>{formatTime(msg.timestamp)}</span>
                      <CheckCheck size={13} style={{ color: 'var(--color-green-accent)' }} />
                    </div>
                  </div>
                );
              }

              const { leadIn, bullets, paragraphs, sourcesLine } = parseBotAnswer(msg.content);

              return (
                <div key={msg.id} className="flex justify-start">
                  <Card className="max-w-[90%] rounded-[22px] rounded-tl-[6px] p-4 space-y-3">
                    {/* Blue bot avatar inline with bold lead-in line */}
                    <div className="flex items-start gap-2.5">
                      <div
                        style={{
                          backgroundColor: 'var(--color-blue-bg)',
                          color: 'var(--color-blue)'
                        }}
                        className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <Bot size={15} />
                      </div>
                      <p className="text-xs font-semibold text-[var(--color-text-primary)] leading-relaxed">
                        {leadIn || msg.content}
                      </p>
                    </div>

                    {/* Shared CheckList for bullet items */}
                    {bullets.length > 0 && <CheckList items={bullets} />}

                    {/* Additional paragraphs if any */}
                    {paragraphs.length > 0 && (
                      <div className="space-y-1.5 text-xs text-[var(--color-text-primary)] leading-relaxed">
                        {paragraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    )}

                    {sourcesLine && (
                      <p className="text-[10px] italic text-[var(--color-text-secondary)]">
                        {sourcesLine}
                      </p>
                    )}

                    {/* Mandatory Disclaimer Inset Box */}
                    <div
                      style={{ backgroundColor: 'var(--color-mint-start)' }}
                      className="p-3 rounded-2xl text-[11px] text-[var(--color-text-secondary)] leading-relaxed"
                    >
                      {DISCLAIMER_TEXT}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          playResponseAudio({
                            audioBase64: msg.audioBase64,
                            mimeType: msg.mimeType,
                            text: msg.content,
                            language: msg.language
                          })
                        }
                        aria-label="Play voice response"
                        style={{ color: 'var(--color-green-accent)' }}
                        className="text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 size={13} /> Listen
                      </button>
                      <span className="text-[10px] text-[var(--color-text-secondary)]">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                  </Card>
                </div>
              );
            })}

            {/* Typing Indicator (3 animated dots in a bot bubble) */}
            {isSending && (
              <div className="flex justify-start">
                <Card className="rounded-[20px] rounded-tl-[6px] px-4 py-3.5 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-green-accent)] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[var(--color-green-accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[var(--color-green-accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
                </Card>
              </div>
            )}

            {/* Error state on failed message with Retry */}
            {failedPrompt && (
              <Card className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--color-red)] min-w-0">
                  <AlertCircle size={16} className="shrink-0" />
                  <span className="truncate">{failedPrompt.error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => sendQuery(failedPrompt.text, true)}
                  className="min-h-[36px] px-3 rounded-full bg-[var(--color-red-bg)] text-[var(--color-red)] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>Retry</span>
                </button>
              </Card>
            )}

            {/* Suggestion Chips below the last answer */}
            {hasBotAnswers && !isSending && (
              <div className="flex gap-2 overflow-x-auto pt-1 pb-1">
                {SUGGESTION_CHIPS.map((chip) => (
                  <Chip key={chip.label} onClick={() => sendQuery(chip.prompt)}>
                    {chip.label}
                  </Chip>
                ))}
              </div>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      {/* Bottom Input Bar (Fixed, white, rounded; NO bottom nav on this screen) */}
      <div
        className="p-3 shrink-0 z-20"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--color-surface)',
            boxShadow: 'var(--shadow-card)'
          }}
          className="flex items-center gap-2 rounded-full px-2 py-1.5 border border-[var(--border)]"
        >
          <button
            type="button"
            onClick={handleMicToggle}
            disabled={isVoiceProcessing}
            aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
            style={{
              background: isListening ? 'var(--color-red)' : 'var(--gradient-green)',
              color: '#FFFFFF',
              boxShadow: 'var(--shadow-card)'
            }}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
              isListening ? 'animate-pulse' : ''
            }`}
          >
            {isVoiceProcessing ? <Loader2 size={18} className="animate-spin" /> : isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a health question..."
            disabled={isSending}
            className="flex-1 bg-transparent text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-secondary)] px-2 py-2 focus:outline-none"
          />

          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            style={{ background: 'var(--gradient-green)' }}
            className="w-11 h-11 rounded-full text-white flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:scale-95 cursor-pointer"
          >
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
