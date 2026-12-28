import { createClient } from '@supabase/supabase-js';
import { getSupabaseServiceEnv } from '../env';

/**
 * Trusted server-only Supabase admin client (uses SUPABASE_SERVICE_ROLE_KEY).
 * NEVER import this module into Client Components.
 */
export function createSupabaseAdminClient() {
  const env = getSupabaseServiceEnv();
  if (!env) {
    return null;
  }
  return createClient(env.url, env.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
