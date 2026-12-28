'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicEnv } from '../env';

export function createSupabaseBrowserClient() {
  const env = getSupabasePublicEnv();
  if (!env) {
    throw new Error('Supabase environment variables are not configured yet.');
  }
  return createBrowserClient(env.url, env.anonKey);
}
