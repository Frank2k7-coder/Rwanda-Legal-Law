'use client'

import { useMemo, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  BookOpen,
  Copy,
  Check,
  ChevronDown,
  ShieldCheck,
  Scale,
  Phone,
  MessageSquare,
  MapPin
} from 'lucide-react';

export interface Source {
  title: string;
  article?: string;
  url?: string;
  excerpt?: string;
}

export interface RecommendedLawyer {
  id?: string;
  full_name: string;
  rba_number: string;
  district: string;
  phone: string;
  specialties: string[];
  years_of_experience: number;
  bio?: string;
  match_score?: number | string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  timestamp: Date;
  confidenceBand?: 'HIGH' | 'MEDIUM' | 'LOW';
  recommendedLawyers?: RecommendedLawyer[];
}

interface ChatMessageProps {
  message: Message;
  isLoading?: boolean;
}

// ── Palette Tokens (80% Ivory/White, 15% Deep Blue, 3% Green, 2% Gold) ──
const deepBlue = '#164C7E';
const rwandaGreen = '#2E7D32';
const legalGold = '#D4A72C';
const goldTint = '#FDF8EC';
const legalCharcoal = '#17202A';
const fontSerif = "'Source Serif 4', Georgia, 'Times New Roman', serif";

const CONFIDENCE_COLOR: Record<'HIGH' | 'MEDIUM' | 'LOW', string> = {
  HIGH: rwandaGreen,
  MEDIUM: legalGold,
  LOW: '#C0392B',
};

const CONFIDENCE_LABEL: Record<'HIGH' | 'MEDIUM' | 'LOW', string> = {
  HIGH: 'Strong match',
  MEDIUM: 'Partial match',
  LOW: 'Low confidence',
};

function SourceCard({ source }: { source: Source }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: goldTint,
        border: `1px solid ${hovered || expanded ? 'rgba(212,167,44,0.45)' : 'rgba(212,167,44,0.22)'}`,
        borderRadius: 8,
        overflow: 'hidden',
        transition: 'border-color 0.15s ease',
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <BookOpen style={{ width: 12, height: 12, color: '#8A6A14', flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 11, fontWeight: 600, color: '#8A6A14', letterSpacing: '0.01em' }}>
          {source.title}
          {source.article && (
            <span style={{ color: 'rgba(138,106,20,0.7)', fontWeight: 400, marginLeft: 4 }}>
              · {source.article}
            </span>
          )}
        </span>
        {source.excerpt && (
          <span style={{ display: 'flex', transition: 'transform 0.2s ease', transform: expanded ? 'rotate(180deg)' : 'none' }}>
            <ChevronDown style={{ width: 12, height: 12, color: 'rgba(138,106,20,0.6)' }} />
          </span>
        )}
      </button>

      {expanded && source.excerpt && (
        <div
          style={{
            padding: '8px 12px 12px',
            borderTop: '1px solid rgba(212,167,44,0.18)',
            animation: 'expandIn 0.2s ease-out',
          }}
        >
          <p style={{ fontSize: 11, color: '#334155', lineHeight: 1.7, margin: 0, fontStyle: 'italic' }}>
            "{source.excerpt}"
          </p>
        </div>
      )}
    </div>
  );
}

function formatInlineText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|\[Source\s*\d+\])/gi);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} style={{ fontWeight: 700, color: legalCharcoal }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
      return (
        <em key={index} style={{ fontStyle: 'italic', color: '#5D6D7E' }}>
          {part.slice(1, -1)}
        </em>
      );
    }
    if (/^\[Source\s*\d+\]$/i.test(part)) {
      return (
        <span
          key={index}
          style={{
            fontSize: '10px',
            fontWeight: 700,
            background: goldTint,
            color: '#8A6A14',
            padding: '1px 5px',
            borderRadius: '4px',
            marginLeft: '4px',
            border: '1px solid rgba(212,167,44,0.25)',
            verticalAlign: 'middle',
          }}
        >
          {part.replace(/[\[\]]/g, '')}
        </span>
      );
    }
    return part;
  });
}

function formatContent(content: string) {
  const lines = content.split('\n');

  return lines.map((line, i) => {
    const trimmed = line.trim();

    if (trimmed === '---' || trimmed === '***') {
      return (
        <hr
          key={i}
          style={{
            border: 'none',
            borderTop: '1px solid #E2E4DE',
            margin: '14px 0',
          }}
        />
      );
    }

    if (trimmed.startsWith('#')) {
      const headingText = trimmed.replace(/^#+\s*/, '');
      const isH2 = trimmed.startsWith('## ');
      return (
        <h3
          key={i}
          style={{
            fontFamily: fontSerif,
            fontWeight: 700,
            fontSize: isH2 ? 15.5 : 14,
            color: deepBlue,
            margin: isH2 ? '16px 0 6px' : '12px 0 4px',
            letterSpacing: '-0.2px',
          }}
        >
          {formatInlineText(headingText)}
        </h3>
      );
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      return (
        <div key={i} style={{ display: 'flex', gap: 8, margin: '4px 0', alignItems: 'flex-start' }}>
          <span style={{ color: legalGold, fontWeight: 700, marginTop: 1, flexShrink: 0, fontSize: 14 }}>·</span>
          <span style={{ fontSize: 13.5, color: '#2D3748', lineHeight: 1.65 }}>
            {formatInlineText(trimmed.slice(2))}
          </span>
        </div>
      );
    }

    if (/^\d+\./.test(trimmed)) {
      const num = trimmed.match(/^(\d+)\./)?.[1];
      const rest = trimmed.slice(trimmed.indexOf('.') + 1).trim();
      return (
        <div key={i} style={{ display: 'flex', gap: 8, margin: '4px 0', alignItems: 'flex-start' }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              background: goldTint,
              color: '#8A6A14',
              fontWeight: 700,
              fontSize: 10.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: 2,
              border: '1px solid rgba(212,167,44,0.3)',
            }}
          >
            {num}
          </span>
          <span style={{ fontSize: 13.5, color: '#2D3748', lineHeight: 1.65 }}>
            {formatInlineText(rest)}
          </span>
        </div>
      );
    }

    if (!trimmed) return <div key={i} style={{ height: 6 }} />;

    return (
      <p key={i} style={{ fontSize: 13.5, color: '#2D3748', lineHeight: 1.7, margin: '3px 0' }}>
        {formatInlineText(line)}
      </p>
    );
  });
}

export function ChatMessage({ message, isLoading }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [copyHovered, setCopyHovered] = useState(false);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const palette = useMemo(() => ({
    bubble: isDark ? '#1E293B' : '#FFFFFF',
    bubbleBorder: isDark ? 'rgba(255,255,255,0.08)' : '#E2E4DE',
    text: isDark ? '#F8FAFC' : '#2D3748',
    muted: isDark ? '#94A3B8' : '#5D6D7E',
    secondary: isDark ? '#64748B' : '#85929E',
    copyHoverBg: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(22,76,126,0.06)',
  }), [isDark]);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const timeStr = message.timestamp.toLocaleTimeString('en-RW', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        marginBottom: 24,
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        alignItems: 'flex-start',
        animation: 'messageIn 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: deepBlue,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 2,
            boxShadow: '0 2px 8px rgba(22,76,126,0.22)',
          }}
        >
          <Scale style={{ width: 18, height: 18, color: '#FFFFFF' }} />
        </div>
      )}

      <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', gap: 6 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: palette.muted, letterSpacing: '0.08em', textTransform: 'uppercase', paddingLeft: 4 }}>
          {isUser ? 'You' : 'Amategeko AI'}
        </span>

        {/* Message Bubble */}
        <div
          style={{
            padding: isUser ? '12px 16px' : '16px 20px',
            borderRadius: isUser ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
            background: isUser ? deepBlue : palette.bubble,
            border: isUser ? 'none' : `1px solid ${palette.bubbleBorder}`,
            boxShadow: isUser
              ? '0 4px 14px rgba(22,76,126,0.22)'
              : '0 1px 6px rgba(0,0,0,0.04)',
            position: 'relative',
          }}
        >
          {isUser ? (
            <p style={{ fontSize: 14, color: '#FFFFFF', lineHeight: 1.65, margin: 0, whiteSpace: 'pre-wrap' }}>
              {message.content}
            </p>
          ) : (
            <div style={{ color: palette.text }}>
              {isLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 0' }}>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: legalGold,
                        display: 'inline-block',
                        animation: 'bounce 1.2s ease-in-out infinite',
                        animationDelay: `${i * 0.2}s`,
                        opacity: 0.75,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div>{formatContent(message.content)}</div>
              )}

              {/* ── RECOMMENDED LAWYER CARDS (Dynamic Advocate Matching) ── */}
              {message.recommendedLawyers && message.recommendedLawyers.length > 0 && (
                <div style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${palette.bubbleBorder}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <ShieldCheck style={{ width: 16, height: 16, color: legalGold }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: deepBlue, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Recommended Advocates Near Your District
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                    {message.recommendedLawyers.map((lawyer, i) => (
                      <div
                        key={i}
                        style={{
                          padding: 12,
                          background: '#FAFAF7',
                          border: '1px solid #CBD5E1',
                          borderRadius: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h4 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: legalCharcoal }}>
                              {lawyer.full_name}
                            </h4>
                            <span style={{ fontFamily: 'monospace', fontSize: 10, color: legalGold, fontWeight: 600 }}>
                              {lawyer.rba_number}
                            </span>
                          </div>
                          <span style={{ fontSize: 9.5, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: '#E8F5E9', color: rwandaGreen }}>
                            {lawyer.years_of_experience} yrs exp
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: '#5D6D7E' }}>
                          <MapPin style={{ width: 11, height: 11, color: legalGold }} />
                          <span>{lawyer.district}</span>
                        </div>

                        {lawyer.bio && (
                          <p style={{ margin: '2px 0 6px', fontSize: 11, color: '#5D6D7E', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {lawyer.bio}
                          </p>
                        )}

                        <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                          <a
                            href={`https://wa.me/${lawyer.phone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Hello Maître, I received your contact from Amategeko AI for legal assistance.')}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              flex: 1,
                              padding: '6px 0',
                              background: rwandaGreen,
                              color: '#FFFFFF',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              textAlign: 'center',
                              textDecoration: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 4,
                            }}
                          >
                            <MessageSquare style={{ width: 11, height: 11 }} />
                            <span>WhatsApp</span>
                          </a>

                          <a
                            href={`tel:${lawyer.phone}`}
                            style={{
                              padding: '6px 12px',
                              background: '#FFFFFF',
                              border: '1px solid #CBD5E1',
                              color: legalCharcoal,
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 600,
                              textAlign: 'center',
                              textDecoration: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Phone style={{ width: 11, height: 11, color: '#5D6D7E' }} />
                            <span>Call</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Legal Citations Drawer */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div style={{ width: '100%', paddingLeft: 4, animation: 'fadeIn 0.3s ease-out 0.15s backwards' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: palette.muted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Official Gazette Sources
              </span>
              {message.confidenceBand && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: CONFIDENCE_COLOR[message.confidenceBand] }} />
                  <span style={{ fontSize: 9.5, color: CONFIDENCE_COLOR[message.confidenceBand], fontWeight: 600 }}>
                    {CONFIDENCE_LABEL[message.confidenceBand]}
                  </span>
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {message.sources.map((s, i) => <SourceCard key={i} source={s} />)}
            </div>
          </div>
        )}

        {/* Footer info: Timestamp & Copy */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 4 }}>
          <span style={{ fontSize: 10, color: palette.secondary }}>{timeStr}</span>
          {!isUser && !isLoading && (
            <button
              onClick={handleCopy}
              onMouseEnter={() => setCopyHovered(true)}
              onMouseLeave={() => setCopyHovered(false)}
              style={{
                background: copyHovered && !copied ? palette.copyHoverBg : 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '3px 5px',
                borderRadius: 5,
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                color: copied ? rwandaGreen : palette.secondary,
                transition: 'background 0.15s ease, color 0.15s ease',
              }}
            >
              {copied ? <Check style={{ width: 11, height: 11 }} /> : <Copy style={{ width: 11, height: 11 }} />}
              <span style={{ fontSize: 10, fontWeight: 500 }}>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: '#EBF2F8',
            border: '1.5px solid #CBD5E1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 2,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: deepBlue }}>U</span>
        </div>
      )}

      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }
        @keyframes messageIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes expandIn { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 250px; } }
      `}</style>
    </div>
  );
}