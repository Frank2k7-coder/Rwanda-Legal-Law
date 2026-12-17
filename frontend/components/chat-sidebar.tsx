'use client';

import { useMemo, useState } from 'react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Plus, X, Trash2, MessageSquare, Scale, Clock } from 'lucide-react';
import { UserProfile } from '@/components/user-profile';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: Date;
  messageCount?: number;
  updatedAt?: Date;
}

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onDeleteSession: (sessionId: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ChatSidebar({
  sessions = [],
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  isOpen,
  onClose,
}: ChatSidebarProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const palette = useMemo(() => ({
    surface: isDark ? '#0f172a' : '#0A1628',
    surfaceSoft: isDark ? '#111827' : '#14213d',
    border: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(212,175,55,0.15)',
    text: isDark ? '#f8fafc' : '#fff',
    textMuted: isDark ? '#cbd5e1' : 'rgba(255,255,255,0.8)',
    textSoft: isDark ? '#94a3b8' : 'rgba(255,255,255,0.3)',
    hover: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.05)',
  }), [isDark]);

  const groupedSessions = sessions.reduce<{ today: ChatSession[]; earlier: ChatSession[] }>(
    (acc, session) => {
      const isToday =
        new Date(session.createdAt).toDateString() === new Date().toDateString();
      if (isToday) acc.today.push(session);
      else acc.earlier.push(session);
      return acc;
    },
    { today: [], earlier: [] }
  );

  const SessionItem = ({ session }: { session: ChatSession }) => {
    const isActive = activeSessionId === session.id;
    const isHovered = hoveredId === session.id;
    return (
      <div
        onMouseEnter={() => setHoveredId(session.id)}
        onMouseLeave={() => setHoveredId(null)}
        onClick={() => { onSelectSession(session.id); onClose(); }}
        className="group relative cursor-pointer"
        style={{
          padding: '10px 14px',
          margin: '2px 0',
          borderRadius: 8,
          borderLeft: `3px solid ${isActive ? '#D4AF37' : 'transparent'}`,
          background: isActive
            ? 'rgba(212,175,55,0.1)'
            : isHovered
            ? palette.hover
            : 'transparent',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{
                fontSize: 13,
                fontWeight: isActive ? 600 : 400,
                color: isActive ? '#D4AF37' : palette.textMuted,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.4,
                margin: 0,
              }}
            >
              {session.title}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
              <Clock style={{ width: 9, height: 9, color: palette.textSoft }} />
              <span style={{ fontSize: 10, color: palette.textSoft, letterSpacing: '0.02em' }}>
                {session.createdAt.toLocaleDateString('en-RW', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
            </div>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}
            style={{
              flexShrink: 0,
              padding: 4,
              borderRadius: 4,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: palette.textSoft,
              opacity: isHovered ? 1 : 0,
              transition: 'opacity 0.15s, color 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}
          >
            <Trash2 style={{ width: 13, height: 13 }} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'rgba(0,10,30,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen z-50 lg:z-0 lg:static lg:translate-x-0 transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          width: 272,
          display: 'flex',
          flexDirection: 'column',
          background: palette.surface,
          borderRight: `1px solid ${palette.border}`,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  background: 'linear-gradient(135deg, #D4AF37, #B8962E)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(212,175,55,0.3)',
                }}
              >
                <Scale style={{ width: 18, height: 18, color: '#0A1628' }} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: 17,
                    fontWeight: 700,
                    color: palette.text,
                    lineHeight: 1.1,
                    letterSpacing: '-0.3px',
                  }}
                >
                  Amategeko
                </div>
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: '#D4AF37',
                    letterSpacing: '1.5px',
                    textTransform: 'uppercase',
                    marginTop: 1,
                  }}
                >
                  Legal Intelligence
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden"
              style={{
                padding: 6,
                borderRadius: 6,
                border: 'none',
                background: 'rgba(255,255,255,0.06)',
                color: palette.textSoft,
                cursor: 'pointer',
              }}
            >
              <X style={{ width: 15, height: 15 }} />
            </button>
          </div>

          <button
            onClick={onNewChat}
            style={{
              width: '100%',
              padding: '10px 16px',
              borderRadius: 8,
              border: '1px solid rgba(212,175,55,0.4)',
              background: 'rgba(212,175,55,0.08)',
              color: '#D4AF37',
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(212,175,55,0.15)';
              e.currentTarget.style.borderColor = '#D4AF37';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(212,175,55,0.08)';
              e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)';
            }}
          >
            <Plus style={{ width: 14, height: 14 }} />
            New Inquiry
          </button>
        </div>

        {/* Sessions */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '16px 12px' }}>
          {sessions.length === 0 ? (
            <div style={{ padding: '40px 16px', textAlign: 'center' }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px',
                }}
              >
                <MessageSquare style={{ width: 18, height: 18, color: palette.textSoft }} />
              </div>
              <p style={{ fontSize: 12, color: palette.textSoft, lineHeight: 1.6, margin: 0 }}>
                No consultation history.
                <br />
                Start a new inquiry above.
              </p>
            </div>
          ) : (
            <>
              {groupedSessions.today.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.25)', letterSpacing: '1.5px', textTransform: 'uppercase', padding: '0 8px 8px' }}>
                    Today
                  </div>
                  {groupedSessions.today.map((s) => <SessionItem key={s.id} session={s} />)}
                </div>
              )}
              {groupedSessions.earlier.length > 0 && (
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.25)', letterSpacing: '1.5px', textTransform: 'uppercase', padding: '8px 8px 8px' }}>
                    Earlier
                  </div>
                  {groupedSessions.earlier.map((s) => <SessionItem key={s.id} session={s} />)}
                </div>
              )}
            </>
          )}
        </nav>

        {/* Footer */}
        <div
          style={{
            padding: '14px 16px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            background: 'rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* User Profile Section */}
          <UserProfile />

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 7,
              background: 'rgba(212,175,55,0.06)',
              border: '1px solid rgba(212,175,55,0.12)',
            }}
          >
            <p
              style={{
                fontSize: 10,
                color: 'rgba(255,255,255,0.35)',
                textAlign: 'center',
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Powered by Rwanda's{' '}
              <span style={{ color: '#D4AF37', fontWeight: 600 }}>Official Gazette</span>
              <br />
              Land & Property Law 2026
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}