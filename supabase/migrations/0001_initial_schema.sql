-- =============================================================================
-- Personal Command Center — Initial PostgreSQL Schema
-- Migration: 0001_initial_schema.sql
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. user_settings
-- -----------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'bn')),
  timezone text not null default 'Asia/Dhaka',
  currency text not null default 'BDT' check (char_length(currency) = 3),
  theme text not null default 'dark' check (theme in ('dark')),
  sidebar_collapsed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- Auto-create profile and default settings for new auth users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  has_existing_owner boolean;
begin
  select exists (select 1 from public.profiles where role = 'owner') into has_existing_owner;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    case when has_existing_owner then 'member' else 'owner' end
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id, language, timezone, currency, theme)
  values (new.id, 'en', 'Asia/Dhaka', 'BDT', 'dark')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 3. accounts
-- -----------------------------------------------------------------------------
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  type text not null check (type in ('cash', 'bank', 'mobile_banking', 'other')),
  currency text not null default 'BDT' check (char_length(currency) = 3),
  opening_balance numeric(14, 2) not null default 0.00,
  institution_name text,
  account_last4 text check (account_last4 is null or account_last4 ~ '^[0-9]{4}$'),
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint uq_accounts_id_user unique (id, user_id)
);

create index if not exists idx_accounts_user_id on public.accounts (user_id);
create index if not exists idx_accounts_user_archived on public.accounts (user_id, is_archived);

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. categories
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  color text not null default '#8B7CF6' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint uq_categories_id_user unique (id, user_id),
  constraint uq_categories_user_type_name unique (user_id, type, name)
);

create index if not exists idx_categories_user_type on public.categories (user_id, type);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. transactions
-- Composite foreign keys enforce that account_id, destination_account_id,
-- and category_id ALWAYS belong to the same user_id as the transaction.
-- -----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'transfer')),
  amount numeric(14, 2) not null check (amount > 0),
  account_id uuid not null,
  destination_account_id uuid,
  category_id uuid,
  description text,
  transaction_date date not null,
  transfer_group_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint fk_transactions_account_owner
    foreign key (account_id, user_id)
    references public.accounts (id, user_id)
    on delete restrict,
  constraint fk_transactions_dest_account_owner
    foreign key (destination_account_id, user_id)
    references public.accounts (id, user_id)
    on delete restrict,
  constraint fk_transactions_category_owner
    foreign key (category_id, user_id)
    references public.categories (id, user_id)
    on delete restrict,
  constraint chk_transactions_transfer_rules check (
    (type = 'transfer' and destination_account_id is not null and destination_account_id <> account_id and category_id is null)
    or
    (type in ('income', 'expense') and destination_account_id is null)
  )
);

create index if not exists idx_transactions_user_date on public.transactions (user_id, transaction_date desc);
create index if not exists idx_transactions_user_type_date on public.transactions (user_id, type, transaction_date desc);
create index if not exists idx_transactions_account_id on public.transactions (account_id);
create index if not exists idx_transactions_dest_account_id on public.transactions (destination_account_id) where destination_account_id is not null;
create index if not exists idx_transactions_category_id on public.transactions (category_id) where category_id is not null;

-- Enforce category type matches transaction type for income/expense rows
create or replace function public.validate_transaction_category_type()
returns trigger
language plpgsql
as $$
declare
  cat_type text;
begin
  if new.type in ('income', 'expense') and new.category_id is not null then
    select c.type into cat_type
    from public.categories c
    where c.id = new.category_id and c.user_id = new.user_id;

    if cat_type is null then
      raise exception 'Category does not belong to the transaction owner';
    end if;

    if cat_type <> new.type then
      raise exception 'Category type (%) must match transaction type (%)', cat_type, new.type;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_transactions_validate_category on public.transactions;
create trigger trg_transactions_validate_category
  before insert or update on public.transactions
  for each row execute function public.validate_transaction_category_type();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. documents
-- Storage layout: {user_id}/{document_id}/{filename}
-- -----------------------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  original_filename text not null check (char_length(trim(original_filename)) between 1 and 255),
  storage_path text not null unique,
  mime_type text not null check (
    mime_type in (
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
  ),
  file_size bigint not null check (file_size > 0 and file_size <= 20971520),
  category text not null default 'General',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_documents_storage_path_prefix check (storage_path like (user_id::text || '/%'))
);

create index if not exists idx_documents_user_created on public.documents (user_id, created_at desc);
create index if not exists idx_documents_user_category on public.documents (user_id, category);

drop trigger if exists trg_documents_updated_at on public.documents;
create trigger trg_documents_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. tasks
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_status on public.tasks (user_id, status);
create index if not exists idx_tasks_user_due_date on public.tasks (user_id, due_date asc nulls last);
create index if not exists idx_tasks_user_priority on public.tasks (user_id, priority);

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. notes
-- -----------------------------------------------------------------------------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  content text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notes_user_pinned_updated on public.notes (user_id, is_pinned desc, updated_at desc);
create index if not exists idx_notes_tags_gin on public.notes using gin (tags);

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. events
-- -----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text,
  event_type text not null default 'general' check (event_type in ('general', 'birthday', 'important', 'bill', 'reminder')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  recurrence_yearly boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_events_time_order check (ends_at is null or ends_at >= starts_at)
);

create index if not exists idx_events_user_starts_at on public.events (user_id, starts_at asc);
create index if not exists idx_events_user_type on public.events (user_id, event_type);

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. family_members
-- -----------------------------------------------------------------------------
create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  relationship text not null check (char_length(trim(relationship)) between 1 and 60),
  date_of_birth date,
  important_dates jsonb not null default '[]'::jsonb,
  phone text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_family_members_user_id on public.family_members (user_id);

drop trigger if exists trg_family_members_updated_at on public.family_members;
create trigger trg_family_members_updated_at
  before update on public.family_members
  for each row execute function public.set_updated_at();
