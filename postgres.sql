-- Private to the server. Do not expose this schema through PostgREST.
create schema if not exists ethiofarm;
revoke all on schema ethiofarm from public;
set local search_path = ethiofarm, pg_catalog;

create table if not exists users (
 id serial primary key, name text not null, password text not null,
 phone text unique, role text not null check(role in ('farmer','buyer','feed_trader')),
 admin integer not null default 0, approved integer not null default 0,
 district text, crop text, lang text, version integer not null default 0,
 answer text, joined bigint, recovery text
);
create unique index if not exists name_lower on users (lower(name));
create table if not exists images (name text primary key, content bytea not null);
create table if not exists items (
 id serial primary key, owner integer not null references users, title text not null,
 town text not null, kind text not null check(kind in ('Feed','Crops')),
 kg double precision check(kg>0), price double precision check(price>0),
 notes text, image text references images
);
create table if not exists offers (
 id serial primary key, item integer not null references items, buyer integer not null references users,
 price double precision check(price>0), turn integer references users,
 status text check(status in ('Pending','Declined','Accepted')), contact text, response text
);
create unique index if not exists accepted_item on offers(item) where status='Accepted';
create index if not exists offers_item on offers(item);
create table if not exists codes(phone text primary key,purpose text,digest text,expires bigint,target integer);
create table if not exists attempts(bucket text,stamp bigint);
create index if not exists attempts_bucket on attempts(bucket);
create table if not exists logs(id bigserial primary key,actor integer,action text,target integer,stamp bigint);
create table if not exists prices(id serial primary key,crop text,region text,price double precision,source text,stamp bigint);
create table if not exists diagnoses(owner integer references users,result text,lang text,stamp bigint);
create table if not exists messages(sender integer references users,recipient integer references users,item integer references items,body text,stamp bigint);
create table if not exists reviews(target integer primary key references users,available bigint);
create table if not exists submissions(owner integer references users,ref text,primary key(owner,ref));
create table if not exists favorites(owner integer references users,item integer references items on delete cascade,primary key(owner,item));
create table if not exists flags(item integer references items on delete cascade, reporter integer references users, reason text, stamp bigint,primary key(item,reporter));
-- The backend owns its tables. No browser role receives direct access.
do $$
declare tab text;
begin
 foreach tab in array array['users','images','items','offers','codes','attempts','logs','prices','diagnoses','messages','reviews','submissions','favorites','flags'] loop
  execute format('alter table ethiofarm.%I enable row level security',tab);
 end loop;
end $$;
