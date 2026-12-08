import React, { useState } from 'react';
import { Mic, MicOff, Volume2, Loader2, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useVoicePipeline } from '../hooks/useVoicePipeline';
import { GreenHeader, Card, Chip } from '../components/shared';

const VOICE_LANGS = [
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' }
];

const QUICK_PROMPTS = [
  'What is my latest blood report?',
  'When is my next medication dose?',
  'Any drug interactions in my schedule?'
];

export default function VoiceAssistantScreen({ userId, onBack }) {
  const { i18n } = useTranslation();
  const [caption, setCaption] = useState('');
  const [aiReplyText, setAiReplyText] = useState('');
  const [providerInfo, setProviderInfo] = useState('');

  const {
    isRecording,
    isProcessing,
    isPlaying,
    statusText,
    lastAudio,
    toggleRecording,
    sendTextQuery,
    replayLastAudio
  } = useVoicePipeline({
    profileId: userId,
    onResult: (res) => {
      if (res.transcript) setCaption(res.transcript);
      if (res.replyText) setAiReplyText(res.replyText);
      if (res.asrProvider || res.ttsProvider) {
        setProviderInfo(`${res.asrProvider || 'voice'} · ${res.ttsProvider || 'tts'}`);
      }
    }
  });

  const currentLang = (i18n.language || 'en').slice(0, 2);

  return (
    <div style={{ background: 'var(--gradient-mint)' }} className="min-h-full pb-8 flex flex-col">
      <GreenHeader
        title="Voice Assistant"
        onBack={onBack}
        rightSlot={
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-white uppercase">
            {currentLang}
          </span>
        }
      />

      <div className="px-4 flex-1 flex flex-col justify-between space-y-5 mt-1">
        {/* Language Selector Chips (Kannada / Hindi / English) */}
        <div className="flex items-center justify-center gap-2">
          <Globe size={14} className="text-[var(--color-text-secondary)]" />
          {VOICE_LANGS.map((l) => (
            <Chip
              key={l.code}
              active={currentLang === l.code}
              onClick={() => i18n.changeLanguage(l.code)}
            >
              {l.label}
            </Chip>
          ))}
        </div>

        {/* High-Contrast Interactive Mic Orb */}
        <div className="flex flex-col items-center py-4">
          <div className="relative flex items-center justify-center w-44 h-44">
            {(isRecording || isProcessing) && (
              <>
                <span
                  style={{ backgroundColor: isRecording ? 'var(--color-red)' : 'var(--color-green-accent)' }}
                  className="absolute inset-0 rounded-full opacity-20 animate-ping"
                />
                <span
                  style={{ backgroundColor: isRecording ? 'var(--color-red)' : 'var(--color-green-accent)' }}
                  className="absolute inset-4 rounded-full opacity-25 animate-pulse"
                />
              </>
            )}
            <button
              type="button"
              onClick={toggleRecording}
              disabled={isProcessing}
              aria-label={isRecording ? 'Stop recording' : 'Start voice recording'}
              style={{
                background: isRecording ? 'var(--color-red)' : 'var(--gradient-green)',
                boxShadow: '0 12px 30px rgba(11, 77, 50, 0.30)'
              }}
              className="relative w-28 h-28 rounded-full border-4 border-white text-white flex items-center justify-center active:scale-95 transition-transform disabled:opacity-70 cursor-pointer"
            >
              {isProcessing ? (
                <Loader2 size={34} className="animate-spin" />
              ) : isRecording ? (
                <MicOff size={34} />
              ) : (
                <Mic size={36} />
              )}
            </button>
          </div>

          <p className="text-xs font-semibold text-[var(--color-green-dark)] mt-3 text-center">
            {statusText}
          </p>
          {providerInfo && (
            <span className="text-[10px] text-[var(--color-text-secondary)] mt-1">
              Pipeline: {providerInfo}
            </span>
          )}
        </div>

        {/* Transcript & AI Reply + Replay Audio Control */}
        {(caption || aiReplyText) && (
          <Card className="p-4 space-y-2.5">
            {caption && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                <strong className="text-[var(--color-text-primary)]">You:</strong> {caption}
              </p>
            )}
            {aiReplyText && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--color-text-primary)] leading-relaxed">
                  {aiReplyText}
                </p>
                {lastAudio && (
                  <button
                    type="button"
                    onClick={replayLastAudio}
                    style={{ backgroundColor: 'var(--color-mint-start)', color: 'var(--color-green-dark)' }}
                    className="min-h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 size={14} />
                    <span>{isPlaying ? 'Playing...' : 'Replay Voice'}</span>
                  </button>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Quick Prompts */}
        <div className="space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] px-1">
            Try asking
          </div>
          <div className="flex flex-col gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => { setCaption(q); sendTextQuery(q); }}
                style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-card)' }}
                className="w-full text-left px-4 py-3 rounded-2xl border border-[var(--border)] text-xs font-medium text-[var(--color-text-primary)] cursor-pointer"
              >
                “{q}”
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
