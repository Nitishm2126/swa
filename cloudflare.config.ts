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
      DB: bindings.d1({
        id: '76f02e2f-9ff8-4f96-828a-04c36c44effb',
        name: 'skill-wings-db',
      }),
      MATERIALS_BUCKET: bindings.r2({
        name: 'skill-wings-materials',
      }),
    },
  }),
});
