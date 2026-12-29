import { NextResponse } from 'next/server';
import { destroyCurrentSession } from '@/lib/auth/session';
import { getAppUrl } from '@/lib/constants';

export async function POST() {
  await destroyCurrentSession();
  return NextResponse.redirect(new URL('/login', getAppUrl()), { status: 303 });
}
