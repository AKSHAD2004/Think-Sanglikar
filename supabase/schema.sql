-- ThinkSanglikar Supabase Schema & Row Level Security (RLS)
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Admin allow-list table
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- Helper function for RLS checks
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where id = auth.uid()
  );
$$;

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  is_visible boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Articles (News, History, Places, Temples, People, Other)
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body_html text not null default '',
  category_slug text not null,
  author text not null default 'ADMIN',
  published_date text not null default '',
  read_time_minutes int not null default 3,
  image_url text not null default '',
  image_alt text not null default '',
  location text default '',
  map_link text default '',
  keywords text[] not null default '{}',
  highlights text[] not null default '{}',
  is_popular boolean not null default false,
  is_trending boolean not null default false,
  feed_page int default 1,
  status text not null default 'published' check (status in ('draft', 'published')),
  sort_order int not null default 0,
  is_visible boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Intro Screen Settings (singleton row id = 1)
create table if not exists public.intro_settings (
  id int primary key default 1 check (id = 1),
  is_enabled boolean not null default true,
  greeting_prefix text not null default 'सांगलीकरांनो!',
  logo_url text not null default '',
  tagline text not null default '',
  instagram_url text not null default '',
  instagram_label text not null default 'इन्स्टाग्रामवर फॉलो करा',
  enter_label text not null default 'संकेतस्थळ पाहा →',
  replay_label text not null default '↻ पुन्हा पाहा',
  auto_close_ms int not null default 6000,
  tiles jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 5. Site Settings (singleton row id = 1)
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  site_title text not null default 'ThinkSanglikar – एक पाऊल समृद्ध सांगली च्या दिशेने!',
  logo_text_top text not null default 'think',
  logo_text_bottom text not null default 'सांगलीकर',
  logo_image_url text default '',
  favicon_url text default '',
  top_tagline text not null default 'SANGLI MAHARASHTRA MARATHI CULTURE, TEMPLES',
  menu_items jsonb not null default '[]'::jsonb,
  social_links jsonb not null default '[]'::jsonb,
  contact_location text not null default 'सांगली, महाराष्ट्र',
  contact_email text not null default 'contact@thinksanglikar.in',
  contact_intro text not null default '',
  privacy_sections jsonb not null default '[]'::jsonb,
  footer_copyright text not null default 'Copyright © 2026 - Think Sanglikar',
  theme_colors jsonb not null default '{}'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  seo_image_url text default '',
  updated_at timestamptz not null default now()
);

-- 6. Media Library
create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  file_path text not null unique,
  public_url text not null,
  alt_text text not null default '',
  size_bytes bigint not null default 0,
  mime_type text not null default 'image/webp',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- 7. Contact Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 3000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable RLS on all tables
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.articles enable row level security;
alter table public.intro_settings enable row level security;
alter table public.site_settings enable row level security;
alter table public.media_library enable row level security;
alter table public.contact_messages enable row level security;

-- admin_users policies
drop policy if exists "Admins can view admin list" on public.admin_users;
create policy "Admins can view admin list"
  on public.admin_users for select
  using (public.is_admin());

-- categories policies
drop policy if exists "Public can read visible categories" on public.categories;
create policy "Public can read visible categories"
  on public.categories for select
  using (is_visible = true and deleted_at is null);

drop policy if exists "Admins have full access to categories" on public.categories;
create policy "Admins have full access to categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- articles policies
drop policy if exists "Public can read published visible articles" on public.articles;
create policy "Public can read published visible articles"
  on public.articles for select
  using (status = 'published' and is_visible = true and deleted_at is null);

drop policy if exists "Admins have full access to articles" on public.articles;
create policy "Admins have full access to articles"
  on public.articles for all
  using (public.is_admin())
  with check (public.is_admin());

-- intro_settings policies
drop policy if exists "Public can read intro settings" on public.intro_settings;
create policy "Public can read intro settings"
  on public.intro_settings for select
  using (true);

drop policy if exists "Admins can modify intro settings" on public.intro_settings;
create policy "Admins can modify intro settings"
  on public.intro_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- site_settings policies
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Admins can modify site settings" on public.site_settings;
create policy "Admins can modify site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- media_library policies
drop policy if exists "Public can read active media" on public.media_library;
create policy "Public can read active media"
  on public.media_library for select
  using (deleted_at is null);

drop policy if exists "Admins have full access to media" on public.media_library;
create policy "Admins have full access to media"
  on public.media_library for all
  using (public.is_admin())
  with check (public.is_admin());

-- contact_messages policies
drop policy if exists "Anyone can submit contact message" on public.contact_messages;
create policy "Anyone can submit contact message"
  on public.contact_messages for insert
  with check (true);

drop policy if exists "Admins can manage contact messages" on public.contact_messages;
create policy "Admins can manage contact messages"
  on public.contact_messages for all
  using (public.is_admin())
  with check (public.is_admin());

-- Storage bucket for media
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/x-icon']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies
drop policy if exists "Public can read media bucket" on storage.objects;
create policy "Public can read media bucket"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Admins can upload to media bucket" on storage.objects;
create policy "Admins can upload to media bucket"
  on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "Admins can update media bucket" on storage.objects;
create policy "Admins can update media bucket"
  on storage.objects for update
  using (bucket_id = 'media' and public.is_admin());

drop policy if exists "Admins can delete from media bucket" on storage.objects;
create policy "Admins can delete from media bucket"
  on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());
