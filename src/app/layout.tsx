import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ACADEMY, getAppUrl } from '@/lib/constants';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: {
    default: `${ACADEMY.name} — Quality Tuition for 7th to 12th Standard`,
    template: `%s · ${ACADEMY.name}`,
  },
  description:
    'Disciplined Matric & CBSE tuition in Ambattur, Chennai for 7th to 12th standard students, with structured assessments, attendance tracking, and study resources.',
  metadataBase: new URL(getAppUrl()),
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: ACADEMY.name,
    description:
      'Disciplined Matric & CBSE tuition in Ambattur, Chennai for 7th to 12th standard students.',
    type: 'website',
    locale: 'en_IN',
    siteName: ACADEMY.name,
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('swa-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,500;0,8..60,600;0,8..60,700;1,8..60,500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: ACADEMY.name,
              founder: ACADEMY.founder,
              telephone: ACADEMY.phoneDisplay,
              address: {
                '@type': 'PostalAddress',
                streetAddress: ACADEMY.addressLine1,
                addressLocality: 'Ambattur, Chennai',
                addressRegion: 'Tamil Nadu',
                postalCode: '600053',
                addressCountry: 'IN',
              },
            }),
          }}
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
