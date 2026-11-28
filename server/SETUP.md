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

## Server-run monsters

The server runs the open-world monsters itself (`server/worldsim.js`), so no player's browser has to act as host.
Map walls, spawn points and monster stats come from `server/worlddata.json`. If you change monsters or spawn points in the game, regenerate it:

    NODE_PATH=$(npm root -g) node server/tools/extract-world.js /full/path/index.html /full/path/server/worlddata.json

Set the environment variable `WORLD_SIM=0` on Render to switch back to the old way (a player's browser runs the monsters). Dungeons still use the old way.
