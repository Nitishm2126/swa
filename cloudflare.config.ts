import { bindings, defineConfig, defineWorker } from '@cloudflare/config/public';

export default defineConfig({
  worker: defineWorker({
    name: 'skill-wings-academy',
    entrypoint: 'vinext/server/app-router-entry',
    compatibilityDate: '2026-12-28',
    compatibilityFlags: ['nodejs_compat'],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      NEXT_PUBLIC_APP_TIMEZONE: bindings.text('Asia/Kolkata'),
      NEXT_PUBLIC_WHATSAPP_NUMBER: bindings.text('919976461455'),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text('https://vbziltbeyeqksibmmrcj.supabase.co'),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(
        'sb_publishable_5OmfRQEDdqs9CMxpQgFgRw_yewqKbpD',
      ),
    },
  }),
});
