// Edge Function crm-admin (Supabase). Cria o convite de acesso ao CRM e envia o e-mail pela conta
// Resend da DURAR. Roda dentro do Supabase, com a chave de serviço que o próprio Supabase fornece,
// então essa chave nunca precisa ser copiada para a Vercel. Só aceita chamadas com o segredo do
// servidor do CRM (cabeçalho x-crm-secret), conferido pelo banco.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://www.durarengenharia.com.br";
const FROM = "DURAR Consultoria e Engenharia <diretoria@durarengenharia.com.br>";
const REPLY_TO = "contato@durarengenharia.com.br";

function serviceKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return keys.default ?? Object.values(keys)[0] ?? "";
  } catch {
    return "";
  }
}

const esc = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function emailHtml(name: string, link: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f1f6f8;font-family:Arial,Helvetica,sans-serif;color:#10222b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f6f8;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #dce6ea;border-radius:12px">
<tr><td style="padding:28px 32px 8px"><img src="${SITE}/assets/logo.png" alt="DURAR Consultoria e Engenharia" height="40" style="display:block;height:40px;width:auto"></td></tr>
<tr><td style="padding:8px 32px 0"><h1 style="font-size:20px;margin:16px 0 8px;color:#063f5c">Área da Diretoria</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Olá, ${esc(name)}. A diretoria da DURAR convidou você para acessar o CRM. Abra o link abaixo para escolher sua senha individual.</p></td></tr>
<tr><td style="padding:8px 32px 24px"><a href="${link}" style="display:inline-block;background:#085c84;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 24px;border-radius:6px">Ativar meu acesso</a></td></tr>
<tr><td style="padding:0 32px 28px"><p style="font-size:13px;line-height:1.6;color:#4f6169;margin:0">O link é pessoal e vale por tempo limitado. Não encaminhe este e-mail. Se ele expirar, peça um novo convite ao administrador.</p></td></tr>
</table>
<p style="font-size:12px;color:#8496a0;margin:16px 0 0">DURAR Consultoria e Engenharia · durarengenharia.com.br</p>
</td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });

  const secret = req.headers.get("x-crm-secret") ?? "";
  const check = await admin.rpc("crm_secret_ok", { p_secret: secret });
  if (check.error || check.data !== true) return new Response(null, { status: 403 });

  let body: { action?: string; email?: string; name?: string; send?: boolean };
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  if (body.action !== "invite" || !/^[a-z0-9._%+-]+@durarengenharia\.com\.br$/.test(email)) {
    return new Response(null, { status: 400 });
  }

  const { data, error } = await admin.auth.admin.generateLink({ type: "invite", email });
  if (error || !data?.user || !data.properties?.hashed_token) {
    const status = (error as { status?: number } | null)?.status;
    return Response.json({ error: error?.message ?? "invite" }, { status: status === 429 ? 429 : status && status < 500 ? 409 : 502 });
  }

  if (body.send !== false) {
    const mail = await admin.rpc("crm_mail_key", { p_secret: secret });
    if (mail.error || !mail.data) return Response.json({ error: "mail key" }, { status: 503 });
    const link = `${SITE}/diretoria/#convite=${encodeURIComponent(data.properties.hashed_token)}`;
    const name = String(body.name ?? "").slice(0, 80) || "diretoria";
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${mail.data}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [email],
        reply_to: REPLY_TO,
        subject: "Seu acesso à Área da Diretoria da DURAR",
        html: emailHtml(name, link),
        text: `Olá, ${name}. A diretoria da DURAR convidou você para acessar o CRM.\n\nAbra o link a seguir para escolher sua senha individual.\n${link}\n\nO link é pessoal e vale por tempo limitado. Não encaminhe este e-mail.`,
      }),
    });
    if (!sent.ok) return Response.json({ error: "mail send", status: sent.status }, { status: 502 });
  }

  return Response.json({ id: data.user.id, email: data.user.email });
});
