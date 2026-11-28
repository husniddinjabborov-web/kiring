-- Kiring: mini app havola nomlari (nom.kiring.uz). Neon SQL Editor'da bir marta ishga tushiring.

create table if not exists links (
  slug        text primary key
              check (slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' and slug !~ '--'),
  repo_id     bigint      not null unique,   -- GitHub repo raqami (repo nomi o'zgarsa ham o'zgarmaydi)
  repo        text        not null,          -- "egasi/repo" (ko'rsatish uchun)
  owner_id    bigint      not null,          -- GitHub egasi raqami
  created_at  timestamptz not null default now(),
  changed_at  timestamptz not null default now()
);

create index if not exists links_owner_idx on links (owner_id);
create index if not exists links_repo_lower_idx on links (lower(repo));

-- Egalikni isbotlash uchun bir martalik kodlar (10 daqiqa amal qiladi)
create table if not exists claim_nonces (
  nonce       text primary key,
  repo_id     bigint      not null,
  slug        text        not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);

create index if not exists claim_nonces_repo_idx on claim_nonces (repo_id, created_at);
