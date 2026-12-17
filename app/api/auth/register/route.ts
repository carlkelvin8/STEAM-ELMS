import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/lib/apiAuth';
import { checkAuthActionRateLimit, getClientIp } from '@/lib/rateLimit';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkAuthActionRateLimit('register', clientIp, 10);
  if (!rate.allowed) {
    return NextResponse.json(
      { message: 'Too many registration attempts. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const parsed = await parseJsonBody<{
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'student' | 'instructor';
  }>(request);
  if (parsed.error) return parsed.error;

  const email = parsed.data.email?.trim().toLowerCase();
  const password = parsed.data.password;
  const firstName = parsed.data.firstName?.trim();
  const lastName = parsed.data.lastName?.trim();

  if (!email || !password || !firstName || !lastName) {
    return NextResponse.json({ message: 'Missing required registration fields.' }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ message: 'Password must be at least 8 characters long.' }, { status: 400 });
  }

  // Public self-registration creates student accounts only; admins assign staff roles.
  const allowedRole = 'student';

  const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    user_metadata: {
      first_name: firstName,
      last_name: lastName,
      role: allowedRole
    }
  });

  if (createError || !userData.user) {
    const msg = createError?.message || 'Unable to create user.';
    const isDuplicate = /already exists|already registered|duplicate/i.test(msg);
    return NextResponse.json({ message: msg }, { status: isDuplicate ? 409 : 500 });
  }

  const userId = userData.user.id;

  const { data: existingAppUser } = await supabaseAdmin
    .from('app_users')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (!existingAppUser) {
    const { error: appUserError } = await supabaseAdmin.from('app_users').insert({
      id: userId,
      email
    });

    if (appUserError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return NextResponse.json({ message: appUserError.message }, { status: 500 });
    }
  }

  const { error: profileError } = await supabaseAdmin.from('profiles').insert({
    user_id: userId,
    first_name: firstName,
    last_name: lastName,
    display_name: `${firstName} ${lastName}`,
    role: allowedRole
  });

  if (profileError) {
    await supabaseAdmin.from('app_users').delete().eq('id', userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return NextResponse.json({ message: profileError.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Registration successful. Check your email to verify your account.' }, { status: 201 });
}
