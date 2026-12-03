-- 익명 광장용 표와 함수 (Supabase > SQL Editor에 통째로 붙여넣고 Run. 여러 번 실행해도 돼요)

-- 1) 표 (모든 표는 직접 읽고 쓸 수 없고, 아래 함수로만 접근해요 → 작성자 계정이 노출되지 않아요)
create table if not exists ag_profiles(
  user_id uuid primary key references auth.users(id) on delete cascade,
  nick text not null,
  changed_at timestamptz not null default now());
create unique index if not exists ag_profiles_nick_uq on ag_profiles (lower(replace(nick, ' ', '')));

create table if not exists ag_posts(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  board text not null check (board in ('free','mutual','rel','brag','comm')),
  title text not null,
  body text not null,
  image_path text,
  hidden boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists ag_posts_board on ag_posts(board, created_at desc);

create table if not exists ag_comments(
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references ag_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now());
create index if not exists ag_comments_post on ag_comments(post_id, created_at);

create table if not exists ag_likes(
  post_id uuid not null references ag_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id));

create table if not exists ag_reports(
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('post','comment')),
  target uuid not null,
  reporter uuid not null references auth.users(id) on delete cascade,
  reason text not null default '',
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (kind, target, reporter));

create table if not exists ag_bans(
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null default '',
  created_at timestamptz not null default now());
create table if not exists ag_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists ag_badwords(word text primary key);

alter table ag_profiles enable row level security;
alter table ag_posts enable row level security;
alter table ag_comments enable row level security;
alter table ag_likes enable row level security;
alter table ag_reports enable row level security;
alter table ag_bans enable row level security;
alter table ag_admins enable row level security;
alter table ag_badwords enable row level security;
revoke all on ag_profiles, ag_posts, ag_comments, ag_likes, ag_reports, ag_bans, ag_admins, ag_badwords from anon, authenticated;

insert into ag_badwords(word) values ('시발'),('씨발'),('병신'),('개새끼'),('좆'),('지랄'),('ㅅㅂ'),('ㅂㅅ') on conflict do nothing;

-- 2) 확인용 함수
create or replace function ag_is_admin() returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists(select 1 from ag_admins where user_id = auth.uid()) $$;

create or replace function ag_guard() returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  if exists(select 1 from ag_bans where user_id = auth.uid()) then raise exception '규칙 위반으로 차단된 계정이에요'; end if;
end $$;

create or replace function ag_has_bad(t text) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists(select 1 from ag_badwords w
       where position(lower(w.word) in lower(regexp_replace(coalesce(t,''), '\s', '', 'g'))) > 0) $$;

create or replace function ag_valid_nick(n text) returns boolean
  language sql stable security definer set search_path = public as
  $$ select n ~ '^[가-힣A-Za-z0-9 ._-]{2,24}$' and n = btrim(n) and not ag_has_bad(n)
       and (ag_is_admin() or lower(n) !~ '(admin|운영|관리자|공식)') $$;

-- 3) 닉네임
drop function if exists ag_my_nick();
create or replace function ag_my_nick() returns table(nick text, changed_at timestamptz)
  language sql stable security definer set search_path = public as
  $$ select p.nick, p.changed_at from ag_profiles p where p.user_id = auth.uid() $$;

create or replace function ag_nick_free(p_nick text) returns boolean
  language plpgsql security definer set search_path = public as $$
begin
  perform ag_guard();
  p_nick := btrim(coalesce(p_nick, ''));
  return ag_valid_nick(p_nick)
    and not exists(select 1 from ag_profiles where lower(replace(nick, ' ', '')) = lower(replace(p_nick, ' ', '')));
end $$;

create or replace function ag_set_nick(p_nick text) returns text
  language plpgsql security definer set search_path = public as $$
declare cur ag_profiles;
begin
  perform ag_guard();
  p_nick := btrim(coalesce(p_nick, ''));
  if not ag_valid_nick(p_nick) then return 'invalid'; end if;
  select * into cur from ag_profiles where user_id = auth.uid();
  if found then
    if lower(replace(cur.nick, ' ', '')) = lower(replace(p_nick, ' ', '')) then return 'same'; end if;
    if cur.changed_at > now() - interval '24 hours' then return 'cooldown'; end if;
    update ag_profiles set nick = p_nick, changed_at = now() where user_id = auth.uid();
  else
    insert into ag_profiles(user_id, nick, changed_at) values (auth.uid(), p_nick, now() - interval '25 hours');
  end if;
  return 'ok';
exception when unique_violation then
  return 'taken';
end $$;

-- 4) 글 · 댓글 쓰기
create or replace function ag_post_create(p_board text, p_title text, p_body text, p_image text) returns uuid
  language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  perform ag_guard();
  if not exists(select 1 from ag_profiles where user_id = auth.uid()) then raise exception '닉네임을 먼저 정해 주세요'; end if;
  p_title := btrim(coalesce(p_title, '')); p_body := btrim(coalesce(p_body, ''));
  if char_length(p_title) not between 1 and 60 or char_length(p_body) not between 1 and 2000 then
    raise exception '제목은 60자, 내용은 2000자까지예요'; end if;
  if ag_has_bad(p_title || ' ' || p_body) then raise exception '욕설 등 쓸 수 없는 말이 들어 있어요. 반복되면 차단돼요'; end if;
  if exists(select 1 from ag_posts where user_id = auth.uid() and created_at > now() - interval '30 seconds') then
    raise exception '잠시 뒤에 다시 올려 주세요'; end if;
  if p_image is not null and p_image !~ '^[0-9a-f-]{36}\.[a-z0-9]{2,5}$' then p_image := null; end if;
  insert into ag_posts(user_id, board, title, body, image_path) values (auth.uid(), p_board, p_title, p_body, p_image) returning id into nid;
  return nid;
end $$;

create or replace function ag_comment_add(p_post uuid, p_body text) returns uuid
  language plpgsql security definer set search_path = public as $$
declare nid uuid;
begin
  perform ag_guard();
  if not exists(select 1 from ag_profiles where user_id = auth.uid()) then raise exception '닉네임을 먼저 정해 주세요'; end if;
  p_body := btrim(coalesce(p_body, ''));
  if char_length(p_body) not between 1 and 500 then raise exception '댓글은 500자까지예요'; end if;
  if ag_has_bad(p_body) then raise exception '욕설 등 쓸 수 없는 말이 들어 있어요. 반복되면 차단돼요'; end if;
  if not exists(select 1 from ag_posts where id = p_post and not hidden) then raise exception '댓글을 달 수 없는 글이에요'; end if;
  if exists(select 1 from ag_comments where user_id = auth.uid() and created_at > now() - interval '8 seconds') then
    raise exception '잠시 뒤에 다시 달아 주세요'; end if;
  insert into ag_comments(post_id, user_id, body) values (p_post, auth.uid(), p_body) returning id into nid;
  return nid;
end $$;

-- 5) 읽기 (작성자 계정 대신 익명 닉네임만 돌려줘요)
drop function if exists ag_list(text, int, timestamptz);
create or replace function ag_list(p_board text, p_limit int default 20, p_before timestamptz default null)
returns table(post_id uuid, board text, title text, body text, image_path text, nick text, mine boolean,
              likes bigint, comments bigint, liked boolean, created_at timestamptz, hidden boolean)
  language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform ag_guard();
  return query
  select p.id, p.board, p.title, left(p.body, 400), p.image_path, coalesce(a.nick, '알 수 없음'), p.user_id = auth.uid(),
         (select count(*) from ag_likes l where l.post_id = p.id),
         (select count(*) from ag_comments c where c.post_id = p.id and not c.hidden),
         exists(select 1 from ag_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         p.created_at, p.hidden
  from ag_posts p left join ag_profiles a on a.user_id = p.user_id
  where (case when p_board = 'all' then true when p_board = 'mine' then p.user_id = auth.uid() else p.board = p_board end)
    and (not p.hidden or p.user_id = auth.uid() or ag_is_admin())
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
end $$;

drop function if exists ag_get(uuid);
create or replace function ag_get(p_id uuid)
returns table(post_id uuid, board text, title text, body text, image_path text, nick text, mine boolean,
              likes bigint, comments bigint, liked boolean, created_at timestamptz, hidden boolean)
  language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform ag_guard();
  return query
  select p.id, p.board, p.title, p.body, p.image_path, coalesce(a.nick, '알 수 없음'), p.user_id = auth.uid(),
         (select count(*) from ag_likes l where l.post_id = p.id),
         (select count(*) from ag_comments c where c.post_id = p.id and not c.hidden),
         exists(select 1 from ag_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         p.created_at, p.hidden
  from ag_posts p left join ag_profiles a on a.user_id = p.user_id
  where p.id = p_id and (not p.hidden or p.user_id = auth.uid() or ag_is_admin());
end $$;

drop function if exists ag_comments_of(uuid);
create or replace function ag_comments_of(p_post uuid)
returns table(comment_id uuid, body text, nick text, mine boolean, is_op boolean, created_at timestamptz, hidden boolean)
  language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform ag_guard();
  return query
  select c.id, c.body, coalesce(a.nick, '알 수 없음'), c.user_id = auth.uid(),
         c.user_id = (select p.user_id from ag_posts p where p.id = p_post), c.created_at, c.hidden
  from ag_comments c left join ag_profiles a on a.user_id = c.user_id
  where c.post_id = p_post and (not c.hidden or c.user_id = auth.uid() or ag_is_admin())
  order by c.created_at;
end $$;

-- 6) 좋아요 · 삭제 · 신고
create or replace function ag_like_toggle(p_post uuid) returns boolean
  language plpgsql security definer set search_path = public as $$
begin
  perform ag_guard();
  if exists(select 1 from ag_likes where post_id = p_post and user_id = auth.uid()) then
    delete from ag_likes where post_id = p_post and user_id = auth.uid();
    return false;
  end if;
  insert into ag_likes(post_id, user_id) values (p_post, auth.uid()) on conflict do nothing;
  return true;
end $$;

create or replace function ag_delete_post(p_id uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  delete from ag_posts where id = p_id and (user_id = auth.uid() or ag_is_admin());
end $$;

create or replace function ag_delete_comment(p_id uuid) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  delete from ag_comments where id = p_id and (user_id = auth.uid() or ag_is_admin());
end $$;

create or replace function ag_report(p_kind text, p_target uuid, p_reason text) returns void
  language plpgsql security definer set search_path = public as $$
begin
  perform ag_guard();
  if p_kind not in ('post','comment') then raise exception '잘못된 요청이에요'; end if;
  insert into ag_reports(kind, target, reporter, reason) values (p_kind, p_target, auth.uid(), left(coalesce(p_reason, ''), 40))
    on conflict do nothing;
  if (select count(*) from ag_reports where kind = p_kind and target = p_target and not resolved) >= 3 then
    if p_kind = 'post' then update ag_posts set hidden = true where id = p_target;
    else update ag_comments set hidden = true where id = p_target; end if;
  end if;
end $$;

-- 7) 운영자 전용
drop function if exists ag_admin_reports();
create or replace function ag_admin_reports()
returns table(kind text, target uuid, cnt bigint, reasons text, content text, nick text, hidden boolean)
  language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not ag_is_admin() then raise exception '권한이 없어요'; end if;
  return query
  select r.kind, r.target, count(*), string_agg(distinct nullif(r.reason, ''), ' / '),
         coalesce(p.title || E'\n' || p.body, c.body, '(이미 삭제됨)'), a.nick, coalesce(p.hidden, c.hidden)
  from ag_reports r
  left join ag_posts p on r.kind = 'post' and p.id = r.target
  left join ag_comments c on r.kind = 'comment' and c.id = r.target
  left join ag_profiles a on a.user_id = coalesce(p.user_id, c.user_id)
  where not r.resolved
  group by r.kind, r.target, p.title, p.body, c.body, a.nick, p.hidden, c.hidden
  order by count(*) desc, max(r.created_at) desc;
end $$;

create or replace function ag_admin_act(p_kind text, p_target uuid, p_action text) returns void
  language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not ag_is_admin() then raise exception '권한이 없어요'; end if;
  if p_kind = 'post' then select user_id into u from ag_posts where id = p_target;
  else select user_id into u from ag_comments where id = p_target; end if;
  if p_action = 'ban' then
    if u is not null then
      insert into ag_bans(user_id, reason) values (u, '신고 처리') on conflict do nothing;
      update ag_posts set hidden = true where user_id = u;
      update ag_comments set hidden = true where user_id = u;
    end if;
    if p_kind = 'post' then delete from ag_posts where id = p_target; else delete from ag_comments where id = p_target; end if;
  elsif p_action = 'delete' then
    if p_kind = 'post' then delete from ag_posts where id = p_target; else delete from ag_comments where id = p_target; end if;
  elsif p_action = 'restore' then
    if p_kind = 'post' then update ag_posts set hidden = false where id = p_target;
    else update ag_comments set hidden = false where id = p_target; end if;
  end if;
  update ag_reports set resolved = true where kind = p_kind and target = p_target;
end $$;

-- 8) 함수 실행 권한: 로그인한 사용자만
do $$ declare r record; begin
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and left(p.proname, 3) = 'ag_' loop
    execute 'revoke all on function ' || r.sig || ' from public, anon';
    execute 'grant execute on function ' || r.sig || ' to authenticated';
  end loop;
end $$;

-- 9) 광장 사진 저장소 (경로가 무작위라 올린 사람을 알 수 없어요)
insert into storage.buckets(id, name, public) values ('agora', 'agora', true) on conflict (id) do nothing;
drop policy if exists "agora upload" on storage.objects;
create policy "agora upload" on storage.objects for insert to authenticated with check (bucket_id = 'agora');

notify pgrst, 'reload schema';

-- ▼ 운영자 등록: 아래 줄의 이메일을 내 로그인 이메일로 바꾸고 '앞의 -- 를 지운 뒤' 따로 한 번 더 Run
-- insert into ag_admins(user_id) select id from auth.users where email = '내이메일@example.com' on conflict do nothing;
-- ▼ 차단 풀기 (닉네임으로):
-- delete from ag_bans where user_id = (select user_id from ag_profiles where nick = '풀어줄 닉네임');
-- ▼ 금지어 추가:
-- insert into ag_badwords(word) values ('추가할말') on conflict do nothing;
