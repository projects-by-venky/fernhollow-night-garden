import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

type CmsAuthValue = {
  user: User | null;
  displayName: string;
  loading: boolean;
};

const CmsAuthContext = createContext<CmsAuthValue>({ user: null, displayName: "", loading: true });

export function CmsAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setUser(error ? null : data.user);
      setLoading(false);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setDisplayName("");
      return;
    }

    void supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setDisplayName(data?.display_name?.trim() || user.email || "Citizen");
      });

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <CmsAuthContext.Provider value={{ user, displayName, loading }}>
      {children}
    </CmsAuthContext.Provider>
  );
}

export function useCmsAuth() {
  return useContext(CmsAuthContext);
}