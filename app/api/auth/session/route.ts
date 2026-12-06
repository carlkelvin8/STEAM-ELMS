import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/sessionToken';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);

  if (!payload) {
    return NextResponse.json({ session: null });
  }

  return NextResponse.json({
    session: {
      access_token: token,
      token_type: 'bearer',
      user: {
        id: payload.userId,
        email: payload.email,
        user_metadata: {
          first_name: payload.firstName,
          last_name: payload.lastName,
          role: payload.role
        }
      }
    }
  });
}
