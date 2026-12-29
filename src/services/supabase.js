import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export async function verifySupabaseConnection() {
  if (!supabase) {
    return { ok: false, error: "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY" };
  }
  const { error } = await supabase.from("editions").select("edition_year").limit(1);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
