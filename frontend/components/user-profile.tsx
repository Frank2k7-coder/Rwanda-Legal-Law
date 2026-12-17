'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
import { LogOut, Settings, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface UserProfile {
  name: string;
  email: string;
  picture: string | null;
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

export function UserProfile() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const buildUserData = async (authUser: User | null | undefined, session?: { provider_token?: string | null } | null): Promise<UserProfile | null> => {
      if (!authUser) return null;

      return {
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
        email: authUser.email || '',
        picture: await getProfilePicture(authUser, session),
      };
    };

    const syncUser = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        if (session?.user) {
          if (!isMounted) return;
          const nextUser = await buildUserData(session.user, session);
          setUser(nextUser);
          return;
        }

        const { data: { user: authUser }, error: userError } = await supabase.auth.getUser();

        if (authUser && !userError) {
          if (!isMounted) return;
          const nextUser = await buildUserData(authUser);
          setUser(nextUser);
        } else if (isMounted) {
          setUser(null);
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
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
          setLoading(false);
        } else {
          setUser(null);
          setLoading(false);
        }
      })();
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Failed to sign out:', error);
    } finally {
      setUser(null);
      setShowMenu(false);
      router.replace('/auth');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '12px 16px', textAlign: 'center' }}>
        <Loader2 style={{ width: 16, height: 16, color: 'rgba(255,255,255,0.3)', animation: 'spin 1s linear infinite', margin: '0 auto', display: 'block' }} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* User Profile Button */}
      <button
        onClick={() => setShowMenu(!showMenu)}
        style={{
          width: '100%',
          padding: '12px 12px',
          borderRadius: 8,
          border: 'none',
          background: 'rgba(255,255,255,0.04)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
        }}
      >
        {/* Profile Picture */}
        {user.picture ? (
          <img
            src={user.picture}
            alt={user.name}
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              objectFit: 'cover',
              flexShrink: 0,
              border: '1px solid rgba(212,175,55,0.2)',
            }}
          />
        ) : (
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #D4AF37, #B8962E)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              fontWeight: 700,
              fontSize: 14,
              color: '#0A1628',
            }}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
        )}

        {/* User Info */}
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#fff',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {user.name}
          </div>
          <div
            style={{
              fontSize: 10,
              color: 'rgba(255,255,255,0.5)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {user.email}
          </div>
        </div>
      </button>

      {/* Dropdown Menu */}
      {showMenu && (
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 0,
            right: 0,
            marginBottom: 8,
            borderRadius: 8,
            background: '#1a2844',
            border: '1px solid rgba(212,175,55,0.2)',
            boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
            zIndex: 1000,
            overflow: 'hidden',
          }}
        >
          {/* Settings Option */}
          <button
            onClick={() => {
              setShowMenu(false);
              router.push('/settings');
            }}
            style={{
              width: '100%',
              padding: '12px 16px',
              border: 'none',
              background: 'transparent',
              color: 'rgba(255,255,255,0.8)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transition: 'all 0.15s ease',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(212,175,55,0.1)';
              e.currentTarget.style.color = '#D4AF37';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
            }}
          >
            <Settings style={{ width: 14, height: 14 }} />
            Settings & Profile
          </button>

          {/* Logout Option */}
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '12px 16px',
              border: 'none',
              background: 'transparent',
              color: 'rgba(255,255,255,0.8)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.1)';
              e.currentTarget.style.color = '#EF4444';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
            }}
          >
            <LogOut style={{ width: 14, height: 14 }} />
            Sign out
          </button>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
