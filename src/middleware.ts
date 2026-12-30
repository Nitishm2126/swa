import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Applies defense-in-depth HTTP security headers to all app & API responses.
 * - `X-Frame-Options: SAMEORIGIN` allows same-origin protected PDF reader modal while blocking external clickjacking.
 * - `Permissions-Policy` permits same-origin camera ONLY for the Staff QR Check-In scanner.
 */
export function middleware(_request: NextRequest) {
  const response = NextResponse.next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  response.headers.set('X-XSS-Protection', '0');
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "connect-src 'self' https://api.razorpay.com",
      "frame-src 'self' https://checkout.razorpay.com",
      "frame-ancestors 'self'",
      "object-src 'self' blob:",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  );

  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|logo.png).*)'],
};
