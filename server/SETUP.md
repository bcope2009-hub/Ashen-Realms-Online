# Accounts setup

1. In Supabase, open SQL Editor and run:

```sql
create table accounts (
  username text primary key,
  pw text not null,
  slots jsonb not null default '[]',
  updated timestamptz not null default now()
);
alter table accounts enable row level security;
```

2. In Render, open the game server, then Environment, and add:
   - `SUPABASE_URL`: your Project URL
   - `SUPABASE_KEY`: your `service_role` key (keep it secret)
   - `TOKEN_SECRET`: any long random text (keeps players logged in across restarts)

Without the Supabase values the server keeps accounts in a file, which Render deletes on every redeploy.
