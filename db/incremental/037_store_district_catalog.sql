-- REVIEW REQUIRED: do not apply to production before owner approval.
-- Minimal public catalogue change. Existing product writes and pickup flow stay intact.
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';

do $guard$
begin
 if to_regclass('public.meryo_products') is null
    or to_regprocedure('public.meryo_barberia_publicable(bigint)') is null then
  raise exception 'Missing existing Store dependencies; no schema changes applied';
 end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname='meryo_store_products')
    or exists(select 1 from information_schema.columns where table_schema='public'
              and table_name='meryo_products' and column_name='categoria') then
  raise exception 'Store migration already or partially present; inspect before applying';
 end if;
 if to_regclass('public.meryo_products_store_page_idx') is not null
    or to_regclass('public.barberias_store_district_idx') is not null then
  raise exception 'Store index name already present; inspect before applying';
 end if;
 if not (select relrowsecurity from pg_class where oid='public.meryo_products'::regclass)
    or has_table_privilege('anon','public.meryo_products','INSERT,UPDATE,DELETE')
    or has_table_privilege('authenticated','public.meryo_products','INSERT,UPDATE,DELETE') then
  raise exception 'Unexpected Store table permissions; inspect before applying';
 end if;
 if not exists(select 1 from pg_proc where oid=to_regprocedure('public.meryo_products_readable(bigint,boolean,timestamp with time zone)')
  and btrim(regexp_replace(prosrc,'\s+',' ','g'))=btrim(regexp_replace($baseline$
 select (auth.uid() is not null and public.meryo_es_propietario(p_shop)) or
  (p_published and p_archived is null and public.meryo_barberia_publicable(p_shop));
 $baseline$,'\s+',' ','g'))) then
  raise exception 'Original Store read predicate changed; inspect before applying';
 end if;
end $guard$;

alter table public.meryo_products add column categoria text not null default 'otros';
alter table public.meryo_products add constraint meryo_products_categoria_check
 check(categoria in ('cabello','barba','rostro','cuidado','otros'));
create index meryo_products_store_page_idx on public.meryo_products(created_at desc,id desc)
 where publicado and archivado_en is null;
create index barberias_store_district_idx on public.barberias(lower(btrim(distrito)),id);

-- Keep the original owner access and RLS policy; tighten only its public-read branch.
-- The original 021 predicate excluded demos but did not check approval/suspension.
create or replace function public.meryo_products_readable(p_shop bigint,p_published boolean,p_archived timestamptz)
 returns boolean language sql stable security definer set search_path='' as $$
 select (auth.uid() is not null and public.meryo_es_propietario(p_shop)) or
  (p_published and p_archived is null and exists(
   select 1 from public.barberias b where b.id=p_shop and b.verificada is true
    and b.estado='activa' and public.meryo_barberia_publicable(b.id)));
$$;

create function public.meryo_store_products(
 p_district text,p_category text default null,p_search text default null,
 p_sort text default 'recent',p_limit integer default 24,p_offset integer default 0,
 p_shops bigint[] default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 result jsonb;total_count bigint;
 normalized_district text:=lower(btrim(coalesce(p_district,'')));
 normalized_search text:=lower(btrim(coalesce(p_search,'')));
begin
 if length(normalized_district) not between 2 and 80 then raise exception 'Selecciona un distrito válido';end if;
 if p_category is not null and p_category not in ('cabello','barba','rostro','cuidado','otros') then raise exception 'Categoría inválida';end if;
 if length(normalized_search)>80 or p_sort is null or p_sort not in ('recent','price_asc','price_desc','name')
    or p_limit is null or p_limit not between 1 and 48 or p_offset is null or p_offset<0 or p_offset>100000 then
  raise exception 'Filtros de tienda inválidos';
 end if;
 if p_shops is not null and cardinality(p_shops)>100 then raise exception 'Demasiados negocios destacados';end if;

 with eligible as (
  select p.id,p.barberia_id,p.nombre,p.descripcion,p.precio,p.stock_disponible,p.foto_path,p.categoria,p.created_at,
   b.nombre seller_name,b.distrito seller_district,b.direccion seller_address,b.tipos_negocio seller_types
  from public.meryo_products p join public.barberias b on b.id=p.barberia_id
  where p.publicado and p.archivado_en is null and p.stock_disponible>0
   and b.verificada is true and b.estado='activa' and public.meryo_barberia_publicable(b.id)
   and lower(btrim(b.distrito))=normalized_district
   and p.foto_path ~ ('^'||p.barberia_id::text||'/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$')
   and (p_category is null or p.categoria=p_category)
   and (p_shops is null or p.barberia_id=any(p_shops))
   and (normalized_search='' or position(normalized_search in lower(p.nombre||' '||b.nombre))>0)
 ), page as (
  select e.*,row_number() over(order by
   case when p_sort='price_asc' then e.precio end asc nulls last,
   case when p_sort='price_desc' then e.precio end desc nulls last,
   case when p_sort='name' then lower(e.nombre) end asc nulls last,
   e.created_at desc,e.id desc) sort_order
  from eligible e order by sort_order limit p_limit offset p_offset
 )
 select (select count(*) from eligible),
  coalesce((select jsonb_agg(to_jsonb(p)-'sort_order' order by p.sort_order) from page p),'[]'::jsonb)
 into total_count,result;
 return jsonb_build_object('items',result,'total',total_count,'limit',p_limit,'offset',p_offset);
end;$$;
revoke all on function public.meryo_store_products(text,text,text,text,integer,integer,bigint[]) from public;
grant execute on function public.meryo_store_products(text,text,text,text,integer,integer,bigint[]) to anon,authenticated;

-- No grants to insert/update/delete, no changes to existing RLS policies or save/pickup functions.
-- Registration is part of this transaction; a repeated version fails atomically.
insert into supabase_migrations.schema_migrations(version,name,statements)
 values('202612130037','meryo_037_store_district_catalog',
  array['Reviewed MERYO Store district catalogue; canonical SQL: db/incremental/037_store_district_catalog.sql']);
notify pgrst,'reload schema';
commit;
