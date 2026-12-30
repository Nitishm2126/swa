import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, destroyCurrentSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  await destroyCurrentSession();

  const loginUrl = new URL('/login', request.url);
  const response = NextResponse.redirect(loginUrl, { status: 303 });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: loginUrl.protocol === 'https:',
    path: '/',
    maxAge: 0,
  });

  return response;
}
