import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/constants';

export function FloatingWhatsApp() {
  const waHref = buildWhatsAppUrl(
    'Hi, I would like to enquire about classes at Skill Wings Academy.',
  );

  return (
    <a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Skill Wings Academy on WhatsApp"
      className="no-print btn-press fixed right-4 bottom-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[var(--swa-whatsapp)] px-4 text-sm font-bold text-[#0b1f3a] shadow-lg transition-colors hover:bg-[var(--swa-whatsapp-hover)] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
