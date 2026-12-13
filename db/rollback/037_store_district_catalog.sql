-- REVIEW REQUIRED. Run only for migration 202612130037, after reverting the web deployment.
-- Soft rollback preserves category values and indexes; no product data is deleted.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
do $guard$
begin
 if not exists(select 1 from supabase_migrations.schema_migrations
               where version='202612130037' and name='meryo_037_store_district_catalog') then
  raise exception 'Expected migration not registered; no rollback applied';
 end if;
end $guard$;
revoke all on function public.meryo_store_products(text,text,text,text,integer,integer,bigint[]) from public,anon,authenticated;
drop function public.meryo_store_products(text,text,text,text,integer,integer,bigint[]);
delete from supabase_migrations.schema_migrations
 where version='202612130037' and name='meryo_037_store_district_catalog';
notify pgrst,'reload schema';
commit;
-- categoria, its validation constraint, both indexes and the stricter public-read
-- predicate remain intentionally. Owner-private access is unchanged.
-- Reapplying after this soft rollback requires a separately reviewed resume script.
