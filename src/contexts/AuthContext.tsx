import { clearFavourites } from "@/hooks/use-favourite";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { authRedirectUrl } from "@/lib/auth-redirect";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<{ data?: any; error: any }>;
  signIn: (email: string, password: string) => Promise<{ data?: any; error: any }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{ data?: any; error: any }>;
  signInWithOtp: (email: string, redirectPath?: string) => Promise<{ data?: any; error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, phone: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone } },
    });
    return { data, error };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signInWithOtp = async (email: string, redirectPath?: string) => {
    const requested =
      redirectPath && redirectPath.startsWith("/")
        ? redirectPath
        : window.location.pathname + window.location.search;
    const emailRedirectTo = authRedirectUrl(requested);
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo,
        shouldCreateUser: true,
      },
    });
    return { data, error };
  };

  const signInWithGoogle = async (redirectPath?: string) => {
    // Preserve the page the user was on (homepage / auth pages → account),
    // and always come back to this site's canonical origin.
    const requested =
      redirectPath && redirectPath.startsWith("/")
        ? redirectPath
        : window.location.pathname + window.location.search;
    const redirectTo = authRedirectUrl(requested);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { prompt: "select_account" },
      },
    });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    clearFavourites();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signInWithOtp, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
