'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useTheme } from 'next-themes';
import { supabase } from '@/lib/supabaseClient';
import { ArrowLeft, LogOut, Copy, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ModeToggle } from "@/components/ModdleToggle"; // Note: Check if typo in your file path 'ModdleToggle' is intentional

interface UserData {
  name: string;
  email: string;
  picture: string | null;
  userId: string;
  provider: string;
  createdAt: string;
}

const getProfilePicture = async (authUser: User | null | undefined, session?: { provider_token?: string | null } | null): Promise<string | null> => {
  const metadata = (authUser?.user_metadata ?? {}) as Record<string, unknown>;
  const identityData = (authUser?.identities?.[0]?.identity_data ?? {}) as Record<string, unknown>;

  const candidates = [
    metadata.picture,
    metadata.avatar_url,
    metadata.image_url,
    metadata.profile_image,
    metadata.photo_url,
    metadata.profilePicture,
    metadata.picture_url,
    identityData.picture,
    identityData.avatar_url,
    identityData.image_url,
    identityData.profile_image,
    identityData.photo_url,
    identityData.profilePicture,
    identityData.picture_url,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate;
    }
  }

  const providerToken = session?.provider_token;
  if (providerToken) {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${providerToken}` },
      });

      if (response.ok) {
        const data = (await response.json()) as { picture?: string | null };
        if (typeof data.picture === 'string' && data.picture.trim()) {
          return data.picture;
        }
      }
    } catch (error) {
      console.warn('Unable to fetch Google account picture:', error);
    }
  }

  return null;
};

export default function SettingsPage() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';
  const palette = {
    pageBg: isDark ? '#0f172a' : '#F5F3EE',
    surface: isDark ? '#111827' : '#fff',
    surfaceAlt: isDark ? '#1f2937' : '#F9FAFB',
    border: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)',
    borderSoft: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
    textPrimary: isDark ? '#f9fafb' : '#0A1628',
    textSecondary: isDark ? '#d1d5db' : '#374151',
    textMuted: isDark ? '#9ca3af' : 'rgba(0,0,0,0.4)',
    textSubtle: isDark ? '#94a3b8' : '#6b7280',
    shadow: isDark ? '0 2px 12px rgba(0,0,0,0.35)' : '0 2px 12px rgba(0,0,0,0.04)',
  };

  useEffect(() => {
    let isMounted = true;

    const buildUserData = async (authUser: User | null | undefined, session?: { provider_token?: string | null } | null): Promise<UserData | null> => {
      if (!authUser) return null;

      return {
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
        email: authUser.email || '',
        picture: await getProfilePicture(authUser, session),
        userId: authUser.id,
        provider: authUser.app_metadata?.provider || 'unknown',
        createdAt: new Date(authUser.created_at).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
      };
    };

    const syncUser = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        const authUser = session?.user ?? null;

        if (authUser) {
          if (!isMounted) return;
          const nextUser = await buildUserData(authUser, session);
          setUser(nextUser);
          setNameInput(nextUser?.name || '');
          setSaveMessage(null);
          return;
        }

        const { data: { user: fetchedUser }, error: userError } = await supabase.auth.getUser();

        if (fetchedUser && !userError) {
          if (!isMounted) return;
          const nextUser = await buildUserData(fetchedUser);
          setUser(nextUser);
          setNameInput(nextUser?.name || '');
        } else {
          if (isMounted) {
            router.replace('/auth');
          }
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        if (isMounted) {
          router.replace('/auth');
        }
      } finally {
        if (isMounted) {
          loading && setLoading(false);
        }
      }
    };

    syncUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;

      void (async () => {
        if (session?.user) {
          const nextUser = await buildUserData(session.user, session);
          setUser(nextUser);
          setNameInput(nextUser?.name || '');
          setLoading(false);
          setSaveMessage(null);
        } else {
          setUser(null);
          setLoading(false);
          router.replace('/auth');
        }
      })();
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Failed to sign out:', error);
    } finally {
      setUser(null);
      router.replace('/auth');
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: palette.pageBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '3px solid rgba(0,0,0,0.1)',
            borderTopColor: '#D4AF37',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px',
          }} />
          <p style={{ color: palette.textSubtle, fontSize: 14 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: palette.pageBg,
      color: palette.textPrimary,
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    }}>
      {/* Header */}
      <header style={{
        background: palette.surface,
        borderBottom: `1px solid ${palette.border}`,
        padding: '20px',
        boxShadow: palette.shadow,
      }}>
        <div style={{
          maxWidth: 640,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between', // Changed to force layout to left and right sides
          gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button
              onClick={() => router.push('/chat')}
              style={{
                padding: 8,
                borderRadius: 8,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#6b7280',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft style={{ width: 20, height: 20 }} />
            </button>
            <h1 style={{
              fontFamily: 'Georgia, serif',
              fontSize: 24,
              fontWeight: 700,
              color: palette.textPrimary,
              margin: 0,
            }}>
              Settings & Profile
            </h1>
          </div>
          
          <div>
            <ModeToggle />
          </div>
        </div>
      </header>

      {/* Content */}
      <main style={{
        maxWidth: 640,
        margin: '0 auto',
        padding: '32px 20px',
      }}>
        {/* Profile Card */}
        <div style={{
          background: palette.surface,
          borderRadius: 16,
          border: `1px solid ${palette.border}`,
          padding: 32,
          marginBottom: 24,
          boxShadow: palette.shadow,
        }}>
          <h2 style={{
            fontSize: 16,
            fontWeight: 700,
            color: palette.textPrimary,
            marginBottom: 24,
            margin: '0 0 24px 0',
          }}>
            Profile Information
          </h2>

          {/* Profile Picture & Name */}
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 20,
            marginBottom: 32,
            paddingBottom: 32,
            borderBottom: `1px solid ${palette.border}`,
          }}>
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 12,
                  objectFit: 'cover',
                  border: '2px solid rgba(212,175,55,0.2)',
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #D4AF37, #B8962E)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontWeight: 700,
                  fontSize: 32,
                  color: '#0A1628',
                }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div style={{ flex: 1 }}>
              <div style={{ marginBottom: 12 }}>
                <label style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.textMuted,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}>
                  Full Name
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your full name"
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: `1px solid ${palette.borderSoft}`,
                      fontSize: 16,
                      color: palette.textPrimary,
                      background: palette.surface,
                    }}
                  />
                  <button
                    onClick={async () => {
                      if (!user) return;
                      const trimmedName = nameInput.trim();

                      if (!trimmedName) {
                        setSaveMessage('Please enter a name before saving.');
                        return;
                      }

                      setSaving(true);
                      setSaveMessage(null);
                      try {
                        const { error } = await supabase.auth.updateUser({ data: { full_name: trimmedName } });
                        if (error) throw error;
                        setUser({ ...user, name: trimmedName });
                        setSaveMessage('Profile updated successfully.');
                      } catch (err) {
                        console.error('Failed to update name:', err);
                        setSaveMessage('Unable to update your profile right now.');
                      } finally {
                        setSaving(false);
                      }
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: 'none',
                      background: saving ? '#D1FAE5' : '#D4AF37',
                      color: '#0A1628',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
                {saveMessage && (
                  <div style={{
                    marginTop: 8,
                    fontSize: 13,
                    color: saveMessage.includes('successfully') ? '#059669' : '#dc2626',
                  }}>
                    {saveMessage}
                  </div>
                )}
              </div>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.textMuted,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}>
                  Email
                </label>
                <div style={{
                  fontSize: 14,
                  color: palette.textSecondary,
                }}>
                  {user.email}
                </div>
              </div>
            </div>
          </div>

          {/* Account Details */}
          <div style={{ marginBottom: 32 }}>
            <h3 style={{
              fontSize: 14,
              fontWeight: 700,
              color: palette.textPrimary,
              marginBottom: 16,
              margin: '0 0 16px 0',
            }}>
              Account Details
            </h3>
            <div style={{
              display: 'grid',
              gap: 16,
            }}>
              <div style={{
                padding: 16,
                borderRadius: 10,
                background: palette.surfaceAlt,
                border: `1px solid ${palette.borderSoft}`,
              }}>
                <label style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.textMuted,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}>
                  Sign-in Method
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                    {user.provider === 'google' && (
                      <svg width="20" height="20" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                    )}
                    <span style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: palette.textPrimary,
                      textTransform: 'capitalize',
                    }}>
                      {user.provider === 'google' ? 'Google' : user.provider}
                    </span>
                  </div>
                  <div style={{
                    padding: '4px 12px',
                    background: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.1)',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#10b981',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}>
                    Connected
                  </div>
                </div>
              </div>

              <div style={{
                padding: 16,
                borderRadius: 10,
                background: palette.surfaceAlt,
                border: `1px solid ${palette.borderSoft}`,
              }}>
                <label style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.textMuted,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}>
                  Account Created
                </label>
                <div style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: palette.textPrimary,
                }}>
                  {user.createdAt}
                </div>
              </div>

              <div style={{
                padding: 16,
                borderRadius: 10,
                background: palette.surfaceAlt,
                border: `1px solid ${palette.borderSoft}`,
              }}>
                <label style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.textMuted,
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}>
                  User ID
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}>
                  <code style={{
                    fontSize: 12,
                    color: palette.textSecondary,
                    background: palette.surface,
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: `1px solid ${palette.borderSoft}`,
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontFamily: 'monospace',
                  }}>
                    {user.userId}
                  </code>
                  <button
                    onClick={() => copyToClipboard(user.userId)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: `1px solid ${palette.borderSoft}`,
                      background: palette.surface,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s',
                      color: palette.textSubtle,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = isDark ? '#334155' : '#F3F4F6';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = palette.surface;
                    }}
                  >
                    {copied ? (
                      <Check style={{ width: 16, height: 16, color: '#10b981' }} />
                    ) : (
                      <Copy style={{ width: 16, height: 16 }} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Logout Section */}
        <div style={{
          background: palette.surface,
          borderRadius: 16,
          border: `1px solid ${palette.border}`,
          padding: 32,
          boxShadow: palette.shadow,
        }}>
          <h2 style={{
            fontSize: 16,
            fontWeight: 700,
            color: palette.textPrimary,
            margin: '0 0 16px 0',
          }}>
            Account Actions
          </h2>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '14px 20px',
              borderRadius: 10,
              border: '1.5px solid #ef4444',
              background: isDark ? 'rgba(239,68,68,0.15)' : 'rgba(239,68,68,0.05)',
              color: '#ef4444',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(239,68,68,0.22)' : 'rgba(239,68,68,0.1)';
              e.currentTarget.style.borderColor = '#dc2626';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(239,68,68,0.15)' : 'rgba(239,68,68,0.05)';
              e.currentTarget.style.borderColor = '#ef4444';
            }}
          >
            <LogOut style={{ width: 16, height: 16 }} />
            Sign out from all devices
          </button>
        </div>
      </main>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}