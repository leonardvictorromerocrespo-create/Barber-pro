import pg from 'pg';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const config=JSON.parse(process.env.MERYO_DB_CONFIG||'null');
if(!config||config.projectRef!=='prdmcjykjpxpcomonwuy'||config.host!=='aws-1-us-east-2.pooler.supabase.com'||config.user!=='postgres.prdmcjykjpxpcomonwuy'||config.ssl?.rejectUnauthorized!==true)throw Error('Destino de auditoría no autorizado');
const db=new pg.Client({...config,application_name:'meryo-store-readonly-check',connectionTimeoutMillis:20000});
try{
 await db.connect();await db.query('begin read only');await db.query("set local statement_timeout='20s';set local lock_timeout='2s'");
 const {rows:[summary]}=await db.query(`select current_setting('transaction_read_only')='on' read_only,
 (select count(*)::integer from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='meryo_store_products') catalogue_overloads,
 to_regprocedure('public.meryo_store_products(text,text,text,text,integer,integer,bigint[])') is not null expected_signature_exists,
 exists(select 1 from information_schema.columns where table_schema='public' and table_name='meryo_products' and column_name='categoria') category_column_exists,
 exists(select 1 from supabase_migrations.schema_migrations where name ilike '%037%' or name ilike '%store_district%' or array_to_string(statements,E'\n') like '%meryo_store_products%') migration_registered,
 (select relrowsecurity from pg_class where oid='public.meryo_products'::regclass) product_rls_enabled,
 has_table_privilege('anon','public.meryo_products','SELECT') anon_can_select,
 has_table_privilege('anon','public.meryo_products','INSERT,UPDATE,DELETE') anon_can_write,
 has_table_privilege('authenticated','public.meryo_products','INSERT,UPDATE,DELETE') authenticated_can_write,
 to_regprocedure('public.meryo_save_product(bigint,jsonb)') is not null original_save_function_exists,
 to_regprocedure('public.meryo_barberia_publicable(bigint)') is not null publication_predicate_exists,
 (select position('verificada' in pg_get_functiondef(p.oid))>0 and position('activa' in pg_get_functiondef(p.oid))>0 from pg_proc p where p.oid=to_regprocedure('public.meryo_barberia_publicable(bigint)')) publication_predicate_also_checks_approval,
 to_regclass('public.meryo_products_store_page_idx') is not null product_page_index_exists,
 to_regclass('public.barberias_store_district_idx') is not null district_index_exists`);
 await db.query('rollback');
 const baseline=await fs.readFile('db/incremental/021_product_pickup_store.sql','utf8');
 const body=baseline.match(/create function public\.meryo_products_readable[\s\S]*?as \$\$([\s\S]*?)\$\$;/i)?.[1];
 if(!body)throw Error('Falta la definición de referencia');
 const fingerprint=createHash('md5').update(body.replace(/\s+/g,' ').trim()).digest('hex');
 await db.query('begin read only');
 summary.readable_predicate_matches_original_021=(await db.query("select md5(btrim(regexp_replace(prosrc,$1,' ','g')))=$2 matches from pg_proc where oid=to_regprocedure('public.meryo_products_readable(bigint,boolean,timestamp with time zone)')",['\\s+',fingerprint])).rows[0]?.matches===true;
 summary.required_columns_match=(await db.query(`select count(*)=17 matches from information_schema.columns c join (values
 ('meryo_products','id','int8'),('meryo_products','barberia_id','int8'),('meryo_products','nombre','text'),('meryo_products','descripcion','text'),('meryo_products','precio','numeric'),('meryo_products','stock_disponible','int4'),('meryo_products','foto_path','text'),('meryo_products','publicado','bool'),('meryo_products','archivado_en','timestamptz'),('meryo_products','created_at','timestamptz'),
 ('barberias','id','int8'),('barberias','nombre','text'),('barberias','distrito','text'),('barberias','direccion','text'),('barberias','tipos_negocio','_text'),('barberias','verificada','bool'),('barberias','estado','text')) e(t,n,k)
 on c.table_schema='public' and c.table_name=e.t and c.column_name=e.n and c.udt_name=e.k`)).rows[0].matches;
 await db.query('rollback');
 // Only the booleans/counts requested by the owner leave this process.
 // No SQL definitions, ACL contents, policies, migration text or business data are exported.
 console.log(JSON.stringify(summary));
}catch(error){await db.query('rollback').catch(()=>{});console.error('Auditoría sin escrituras falló. Código: '+(error.code||'CHECK_FAILED'));process.exitCode=1;}finally{await db.end().catch(()=>{});}
