import { createClient } from '@supabase/supabase-js';
import { config } from './config';

/**
 * Server-side Supabase client using the service-role key.
 * Bypasses RLS — authorization is enforced in the API layer (middleware + route checks).
 * NEVER expose this client or its key to the browser.
 */
export const supabase = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
