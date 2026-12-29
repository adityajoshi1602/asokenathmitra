import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { getAdminSessionStatus, signInAdmin, signOutAdmin } from "../services/adminApi";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [state, setState] = useState({
    loading: true,
    authenticated: false,
    isAdmin: false,
    user: null,
    admin: null,
  });

  const refresh = useCallback(async () => {
    try {
      const res = await getAdminSessionStatus();
      setState({ loading: false, ...res });
    } catch {
      setState({ loading: false, authenticated: false, isAdmin: false, user: null, admin: null });
    }
  }, []);

  useEffect(() => {
    refresh();
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  const login = async (email, password) => {
    const res = await signInAdmin(email, password);
    await refresh();
    return res;
  };

  const logout = async () => {
    await signOutAdmin();
    await refresh();
  };

  return (
    <AdminAuthContext.Provider value={{ ...state, login, logout, refresh }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
