-- Esquema del projecte de Supabase "bingo-musical" (migració bingo_schema).
create table public.bingo_games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_key uuid not null default gen_random_uuid(),
  title text not null check (char_length(title) <= 80),
  size int not null check (size in (3,4,5)),
  songs jsonb not null,
  cards jsonb not null,
  played jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create table public.bingo_players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.bingo_games(id) on delete cascade,
  token uuid not null default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  card int not null,
  created_at timestamptz not null default now(),
  unique (game_id, card)
);
create unique index bingo_players_name on public.bingo_players (game_id, lower(name));

-- Cap accés directe: tot passa per les funcions de sota.
alter table public.bingo_games enable row level security;
alter table public.bingo_players enable row level security;
revoke all on public.bingo_games, public.bingo_players from anon, authenticated;

create function public.bingo_create(p_title text, p_size int, p_songs jsonb, p_cards jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare g public.bingo_games;
begin
  if jsonb_typeof(p_songs) <> 'array' or jsonb_typeof(p_cards) <> 'array'
     or jsonb_array_length(p_songs) not between 1 and 1000
     or jsonb_array_length(p_cards) not between 1 and 200
     or pg_column_size(p_songs) + pg_column_size(p_cards) > 300000 then
    raise exception 'Partida no vàlida';
  end if;
  delete from public.bingo_games where created_at < now() - interval '30 days';
  insert into public.bingo_games (code, title, size, songs, cards)
  values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), p_title, p_size, p_songs, p_cards)
  returning * into g;
  return json_build_object('code', g.code, 'key', g.host_key);
end $$;

create function public.bingo_join(p_code text, p_name text)
returns json language plpgsql security definer set search_path = '' as $$
declare g public.bingo_games; p public.bingo_players; n text := btrim(p_name); free int;
begin
  select * into g from public.bingo_games where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'No existeix cap partida amb aquest codi'; end if;
  if coalesce(char_length(n), 0) not between 1 and 30 then raise exception 'El nom ha de tenir entre 1 i 30 caràcters'; end if;
  if exists (select 1 from public.bingo_players where game_id = g.id and lower(name) = lower(n)) then
    raise exception 'Aquest nom ja està apuntat';
  end if;
  select i into free from generate_series(0, jsonb_array_length(g.cards) - 1) i
    where not exists (select 1 from public.bingo_players where game_id = g.id and card = i)
    order by i limit 1;
  if free is null then raise exception 'No queden cartrons lliures'; end if;
  insert into public.bingo_players (game_id, name, card) values (g.id, n, free) returning * into p;
  return json_build_object('token', p.token, 'card', p.card);
end $$;

-- Estat públic de la partida. Les cançons només s'envien per al cartró propi.
create function public.bingo_state(p_code text, p_token uuid default null)
returns json language plpgsql security definer stable set search_path = '' as $$
declare g public.bingo_games; me public.bingo_players;
begin
  select * into g from public.bingo_games where code = upper(btrim(p_code));
  if not found then raise exception 'No existeix cap partida amb aquest codi'; end if;
  select * into me from public.bingo_players where game_id = g.id and token = p_token;
  return json_build_object(
    'title', g.title, 'size', g.size, 'cards', g.cards, 'played', g.played,
    'players', (select coalesce(json_agg(json_build_object('name', name, 'card', card) order by created_at), '[]'::json)
                from public.bingo_players where game_id = g.id),
    'me', case when me.id is null then null else json_build_object(
      'name', me.name, 'card', me.card,
      'songs', (select json_agg(case when v::int = -1 then null else g.songs -> (v::int) end order by o)
                from jsonb_array_elements_text(g.cards -> me.card) with ordinality t(v, o))) end);
end $$;

create function public.bingo_host_played(p_code text, p_key uuid, p_played jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_played) <> 'array' or jsonb_array_length(p_played) > 1000 then raise exception 'Dades no vàlides'; end if;
  update public.bingo_games set played = p_played where code = p_code and host_key = p_key;
  if not found then raise exception 'Partida no trobada'; end if;
end $$;

create function public.bingo_host_remove(p_code text, p_key uuid, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bingo_players p using public.bingo_games g
  where p.game_id = g.id and g.code = p_code and g.host_key = p_key and p.name = p_name;
end $$;

revoke execute on function public.bingo_create(text,int,jsonb,jsonb), public.bingo_join(text,text), public.bingo_state(text,uuid),
  public.bingo_host_played(text,uuid,jsonb), public.bingo_host_remove(text,uuid,text) from public;
grant execute on function public.bingo_create(text,int,jsonb,jsonb), public.bingo_join(text,text), public.bingo_state(text,uuid),
  public.bingo_host_played(text,uuid,jsonb), public.bingo_host_remove(text,uuid,text) to anon;
