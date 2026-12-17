-- Chatbot storage for vishnuvardhan.net.
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Only the server (service role key) reads or writes these tables: RLS is on
-- with no policies, so the public anon key cannot touch them.

create table if not exists public.chat_conversations (
  id          text primary key,              -- the chat id the widget generates
  page        text,                          -- page the visitor started on
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id               bigint generated always as identity primary key,
  conversation_id  text not null references public.chat_conversations(id) on delete cascade,
  role             text not null check (role in ('user', 'assistant')),
  content          text not null,
  created_at       timestamptz not null default now()
);
create index if not exists chat_messages_conversation_idx
  on public.chat_messages (conversation_id, created_at);

-- Messages visitors leave for Vishnu through the bot.
create table if not exists public.chat_leads (
  id               bigint generated always as identity primary key,
  conversation_id  text references public.chat_conversations(id) on delete set null,
  name             text not null,
  email            text not null,
  message          text not null,
  created_at       timestamptz not null default now()
);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages      enable row level security;
alter table public.chat_leads         enable row level security;
