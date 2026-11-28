-- CRM da Diretoria DURAR: armazenamento privado (substitui o bucket R2 da Cloudflare).
-- Registros (operations/records.json), vínculos (members/*, invited/*) e anexos (evidence/*)
-- ficam no schema "private", que não é exposto pela API do Supabase. O servidor do CRM
-- (função da Vercel) só consegue ler e gravar pelas funções crm_get e crm_put, e só com o
-- segredo do servidor. O hash do segredo fica em private.crm_config (nunca o segredo em si).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.crm_config (
  id int primary key default 1 check (id = 1),
  secret_hash text not null
);

create table if not exists private.crm_objects (
  key text primary key check (length(key) between 1 and 200),
  body text not null,
  is_b64 boolean not null default false,
  content_type text,
  owner text,
  etag uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

alter table private.crm_config enable row level security;
alter table private.crm_objects enable row level security;
revoke all on private.crm_config, private.crm_objects from public, anon, authenticated;

create or replace function private.crm_assert(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or length(p_secret) < 32 or not exists (
    select 1 from private.crm_config
    where secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  ) then
    raise exception 'denied' using errcode = '42501';
  end if;
end $$;
revoke all on function private.crm_assert(text) from public, anon, authenticated;

create or replace function public.crm_get(p_secret text, p_key text, p_with_body boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.crm_objects;
begin
  perform private.crm_assert(p_secret);
  select * into r from private.crm_objects where key = p_key;
  if not found then return null; end if;
  return jsonb_build_object(
    'body', case when p_with_body then r.body end,
    'is_b64', r.is_b64, 'content_type', r.content_type, 'owner', r.owner, 'etag', r.etag);
end $$;

-- p_mode: 'create' grava só se a chave não existir; 'match' grava só se o etag ainda for p_etag;
-- 'any' grava sempre. Retorna o novo etag, ou null quando a condição não foi atendida.
create or replace function public.crm_put(
  p_secret text, p_key text, p_body text, p_is_b64 boolean, p_content_type text,
  p_owner text, p_mode text, p_etag uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := gen_random_uuid(); n int;
begin
  perform private.crm_assert(p_secret);
  if p_mode = 'create' then
    insert into private.crm_objects (key, body, is_b64, content_type, owner, etag)
    values (p_key, p_body, coalesce(p_is_b64, false), p_content_type, p_owner, v)
    on conflict (key) do nothing;
  elsif p_mode = 'match' then
    update private.crm_objects
       set body = p_body, is_b64 = coalesce(p_is_b64, false), content_type = p_content_type,
           owner = p_owner, etag = v, updated_at = now()
     where key = p_key and etag = p_etag;
  elsif p_mode = 'any' then
    insert into private.crm_objects (key, body, is_b64, content_type, owner, etag)
    values (p_key, p_body, coalesce(p_is_b64, false), p_content_type, p_owner, v)
    on conflict (key) do update
      set body = excluded.body, is_b64 = excluded.is_b64, content_type = excluded.content_type,
          owner = excluded.owner, etag = excluded.etag, updated_at = now();
  else
    raise exception 'invalid mode' using errcode = '22023';
  end if;
  get diagnostics n = row_count;
  return case when n = 1 then v else null end;
end $$;

-- Usada só pela Edge Function crm-admin (que roda com a chave de serviço, dentro do Supabase).
create or replace function public.crm_secret_ok(p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.crm_assert(p_secret);
  return true;
exception when insufficient_privilege then
  return false;
end $$;

create or replace function public.crm_mail_key(p_secret text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform private.crm_assert(p_secret);
  return (select decrypted_secret from vault.decrypted_secrets where name = 'crm_resend_key' limit 1);
end $$;

revoke all on function public.crm_get(text, text, boolean) from public, anon, authenticated;
revoke all on function public.crm_put(text, text, text, boolean, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.crm_secret_ok(text) from public, anon, authenticated;
revoke all on function public.crm_mail_key(text) from public, anon, authenticated;
grant execute on function public.crm_get(text, text, boolean) to anon;
grant execute on function public.crm_put(text, text, text, boolean, text, text, text, uuid) to anon;
grant execute on function public.crm_secret_ok(text) to service_role;
grant execute on function public.crm_mail_key(text) to service_role;
