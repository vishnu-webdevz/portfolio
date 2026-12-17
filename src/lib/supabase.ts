import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* Server-side Supabase client for the chatbot. Uses the service role (secret)
   key, so it must never be imported into a client component. Accepts the names
   the Vercel Supabase integration sets as well as Supabase's newer key names. */

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn("[chat] Supabase env vars missing: chats will not be saved.");
    client = null;
    return client;
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
