/**
 * EXAMPLE: Updated AuthContext for Supabase
 * 
 * Ganti isi dari src/contexts/AuthContext.tsx dengan kode ini setelah migrasi ke Supabase
 * 
 * Perubahan utama:
 * 1. Ganti Firebase Auth dengan Supabase Auth
 * 2. Ganti Firestore queries dengan Supabase queries
 * 3. Update user profile management
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { supabase, userFunctions, type User, type Role } from '../lib/supabase';

export interface UserProfile extends User {
  // Extends base User type from supabase.ts
}

interface AuthContextType {
  authUser: SupabaseAuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  session: Session | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    nama_lengkap: string,
    username: string,
    role: Role
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<SupabaseAuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);

  // Initialize auth state
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // Get current session
        const {
          data: { session: currentSession },
          error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error('Error getting session:', sessionError);
          if (isMounted) setLoading(false);
          return;
        }

        if (currentSession?.user && isMounted) {
          setSession(currentSession);
          setAuthUser(currentSession.user);

          // Fetch user profile from database
          const { data: profileData, error: profileError } = await userFunctions.getProfile(
            currentSession.user.id
          );

          if (profileError) {
            console.error('Error fetching profile:', profileError);
          } else if (profileData && isMounted) {
            setProfile(profileData as UserProfile);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initializeAuth();

    // Subscribe to auth state changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;

      setSession(session);
      setAuthUser(session?.user ?? null);

      if (session?.user) {
        // Fetch user profile when auth state changes
        const { data: profileData } = await userFunctions.getProfile(session.user.id);
        if (profileData && isMounted) {
          setProfile(profileData as UserProfile);
        }
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const loginWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}`
        }
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error signing in with Google:', error);
      throw error;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error signing in with email:', error);
      throw error;
    }
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    nama_lengkap: string,
    username: string,
    role: Role
  ) => {
    try {
      // 1. Create auth user
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nama_lengkap,
            role
          }
        }
      });

      if (signUpError) {
        throw signUpError;
      }

      if (!authData.user) {
        throw new Error('Failed to create user account');
      }

      // 2. Create user profile in database
      const { error: profileError } = await userFunctions.createProfile({
        uid: authData.user.id,
        email,
        username,
        nama_lengkap,
        role
      });

      if (profileError) {
        throw profileError;
      }
    } catch (error) {
      console.error('Error registering with email:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setAuthUser(null);
      setProfile(null);
      setSession(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!authUser) {
      throw new Error('No authenticated user');
    }

    try {
      const { data, error } = await userFunctions.updateProfile(authUser.id, updates);

      if (error) {
        throw error;
      }

      if (data) {
        setProfile(data as UserProfile);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        authUser,
        profile,
        loading,
        session,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Helper hook to check if user has a specific role
export const useAuthRole = (requiredRole?: Role) => {
  const { profile, loading } = useAuth();

  const hasRole = (role: Role | undefined): boolean => {
    if (!role) return true;
    return profile?.role === role;
  };

  const isAdmin = profile?.role === 'ADMIN';
  const isGuru = profile?.role === 'GURU';
  const isSiswa = profile?.role === 'SISWA';

  return {
    role: profile?.role,
    loading,
    hasRole: hasRole(requiredRole),
    isAdmin,
    isGuru,
    isSiswa
  };
};
