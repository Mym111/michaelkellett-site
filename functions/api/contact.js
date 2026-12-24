// Contact form for contact.html, services.html and ai.html.
// GET says whether the form is set up; POST checks for spam and emails the message to Michael.
// Nothing is stored, and message contents are never logged.
//
// Settings, in Cloudflare Pages > Settings > Variables and Secrets:
//   TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY   from the Turnstile widget
//   EMAIL_API_TOKEN                            an API token with the Email Sending: Edit permission
//   CONTACT_TO                                 a verified destination address in Email Routing
const ACCOUNT_ID = '0512325e0cb8c2059c373f7e9a73e73f'; // an identifier, not a secret
const FROM = 'website@michaelkellett.com';
const NEEDED = ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'EMAIL_API_TOKEN', 'CONTACT_TO'];
const EMAIL = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]+$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const ready = (env) => NEEDED.every((k) => env[k]);
const oneLine = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim();

export function onRequestGet({ env }) {
  return ready(env) ? json({ ready: true, siteKey: env.TURNSTILE_SITE_KEY }) : json({ ready: false });
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: 'unavailable' }, 503);

  let data;
  try {
    data = await request.json();
  } catch {
    data = null;
  }
  if (!data || typeof data !== 'object') return json({ error: 'invalid' }, 400);

  // Hidden field that people never see. Bots that fill it in are told it worked.
  if (data.website) return json({ ok: true });

  const name = oneLine(data.name);
  const contact = oneLine(data.contact);
  const page = (/^\/(services|ai)(\.html)?$/.exec(data.page) || ['', 'contact'])[1];
  const message = String(data.message ?? '').trim();
  const isEmail = EMAIL.test(contact);
  const isPhone = contact.replace(/\D/g, '').length >= 7;
  if (!name || name.length > 100 || contact.length > 200 || !(isEmail || isPhone) || !message || message.length > 4000) {
    return json({ error: 'invalid' }, 400);
  }

  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: String(data.token ?? ''),
        remoteip: request.headers.get('CF-Connecting-IP') || undefined,
      }),
    }).then((r) => r.json());
    if (!check.success) {
      console.error('contact: spam check failed', (check['error-codes'] || []).join(','));
      return json({ error: 'spam-check' }, 403);
    }

    const sent = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.EMAIL_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [env.CONTACT_TO],
        ...(isEmail ? { reply_to: contact } : {}),
        subject: `Website message from ${name}`,
        text: `Name: ${name}\nEmail or phone: ${contact}\n\n${message}\n\nSent from the form on michaelkellett.com/${page}`,
      }),
    });
    const result = await sent.json();
    const accepted = [...(result.result?.delivered || []), ...(result.result?.queued || [])];
    if (!sent.ok || !result.success || !accepted.length) {
      console.error('contact: email not sent', sent.status, (result.errors || []).map((e) => e.code).join(','));
      return json({ error: 'send' }, 502);
    }
    return json({ ok: true });
  } catch (e) {
    console.error('contact: request failed', e.name);
    return json({ error: 'send' }, 502);
  }
}
