-- Turbolu arka uç — Supabase şeması
-- Supabase panelinde SQL Editor'a yapıştırıp bir kez çalıştır.
--
-- Tasarım: ilk aşamada KV uyumluluğu. Worker kodu env.MC_DB üzerinden
-- get/put/delete/list çağırıyor; bu tablo aynı arayüzü Postgres'te sağlar.
-- Girişler Cloudflare'da kalır, mesajlar/veri burada (uçtan uca şifreli metin),
-- medya Wasmer volume'da durur.
--
-- Güvenlik: RLS açık ve hiçbir politika yok; yani anon/authenticated
-- anahtarlarıyla tabloya erişilemez. Yalnızca service_role anahtarı
-- (SUPABASE_SERVICE_KEY) RLS'yi baypas eder. Bu anahtar yalnızca Vercel
-- ortam değişkeninde durur, istemciye asla gönderilmez.

create table if not exists public.kv (
  key        text primary key,
  value      text not null,
  expires_at timestamptz
);

-- Prefix araması (list) için: text_pattern_ops, LIKE 'prefix%' sorgusunun
-- index kullanmasını sağlar (varsayılan collation'da LIKE index kullanamaz).
create index if not exists kv_key_prefix_idx
  on public.kv (key text_pattern_ops);

-- Süresi dolan satırları temizleyen sorgu için.
create index if not exists kv_expires_idx
  on public.kv (expires_at)
  where expires_at is not null;

alter table public.kv enable row level security;
grant select, insert, update, delete on public.kv to service_role;
-- Bilerek politika yok: yalnızca service_role erişir.

-- Süresi dolmuş satırları silen fonksiyon. İstenirse pg_cron ile saatlik
-- çalıştırılır; çalıştırılmasa da shim süresi dolmuş satırı yok sayar,
-- bu yalnızca yer temizliğidir.
create or replace function public.kv_temizle()
returns integer
language sql
security definer
set search_path = public
as $$
  with silinen as (
    delete from public.kv
    where expires_at is not null and expires_at <= now()
    returning 1
  )
  select count(*)::integer from silinen;
$$;

-- ---------------------------------------------------------------------------
-- İkinci aşama önerisi (şimdi çalıştırma; chat KV'den tabloya taşınırken):
--
-- create table public.conversations (
--   id          text primary key,          -- iki kullanıcı adından türetilen kimlik
--   user_a      text not null,
--   user_b      text not null,
--   last_at     timestamptz not null default now(),
--   last_preview text                       -- şifreliyse boş/yer tutucu
-- );
--
-- create table public.messages (
--   id              bigint generated always as identity primary key,
--   conversation_id text not null references public.conversations(id),
--   sender          text not null,
--   kind            text not null,          -- text | signal | media
--   body            text not null,          -- uçtan uca şifreli metin (e2ee1:...)
--   media_url       text,                   -- Wasmer volume bağlantısı
--   created_at      timestamptz not null default now()
-- );
-- create index messages_conv_idx
--   on public.messages (conversation_id, id);
--
-- Bu tablolara geçince Supabase Realtime ile yoklama (polling) kalkar,
-- yeni mesaj anında düşer. RLS yine kapalı tutulur; erişim yalnızca
-- Vercel'deki API üzerinden service_role ile olur.
-- ---------------------------------------------------------------------------
