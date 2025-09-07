import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'https://esm.sh/resend@3';

type Payload = { registrationId: string };

const resend = new Resend(Deno.env.get('RESEND_API_KEY') || '');
const fromAddress = Deno.env.get('MAIL_FROM') || 'no-reply@example.com';

function generateTempPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateAccessCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes).map(b => (b % 36).toString(36)).join('').toUpperCase();
}

Deno.serve(async (req) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      }
    });
  }
  try {
    const payload = (await req.json()) as Payload;
    if (!payload?.registrationId) {
      return new Response(JSON.stringify({ error: 'registrationId is required' }), { status: 400, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const sb = createClient(supabaseUrl, serviceKey);

    // Load registration
    const { data: reg, error: regErr } = await sb
      .from('officer_registrations')
      .select('*')
      .eq('id', payload.registrationId)
      .single();
    if (regErr || !reg) throw new Error(regErr?.message || 'Registration not found');

    // Generate credentials
    const tempPassword = generateTempPassword();
    const accessCode = generateAccessCode();

    // Create auth user if not exists
    const { data: existing } = await sb.from('users').select('id').eq('email', reg.email).maybeSingle();
    let authUserId: string | null = existing?.id || null;
    if (!authUserId) {
      const { data: created, error: createErr } = await sb.auth.admin.createUser({
        email: reg.email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: reg.full_name }
      } as any);
      if (createErr) throw new Error(createErr.message);
      authUserId = created?.user?.id || null;
      if (!authUserId) throw new Error('Failed to create auth user');
    }

    // Ensure public.users row and role
    await sb.from('users').upsert({ id: authUserId, email: reg.email, name: reg.full_name, role: 'officer', must_change_password: true });

    // Update registration with generated values and status
    await sb.from('officer_registrations').update({ status: 'approved', access_code: accessCode, temp_password: tempPassword, approved_at: new Date().toISOString() }).eq('id', reg.id);

    // Email via Resend
    const subject = 'Officer Account Approved';
    const body = `Dear ${reg.full_name},\n\nYour officer account has been approved.\n\nLogin Email: ${reg.email}\nTemporary Password: ${tempPassword}\nAccess Code: ${accessCode}\n\nPlease sign in via Officers Login and change your password after first sign-in.\n\nRegards,\nDigital Government Team`;
    await resend.emails.send({ from: fromAddress, to: reg.email, subject, text: body });

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Access-Control-Allow-Origin': '*' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } });
  }
});


