import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import pg from 'pg';

// Manual execution only. Owner authorized proceeding after Drive recovery on 2026-12-13.
const hash='5dc1a089126124b4a4b25c2de2b9444dbf9ad13d3c12399b3e4dc9c89d1a7ca7';
const repo='leonardvictorromerocrespo-create/Barber-pro';
const backup=49179864544;
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_EVENT_NAME!=='workflow_dispatch'||process.env.GITHUB_REPOSITORY!==repo||process.env.APPROVED_SQL_SHA256!==hash)throw Error('Manual authorization guard failed');
const sql=(await fs.readFile('db/incremental/037_store_district_catalog.sql','utf8')).replace(/\r\n/g,'\n');
const proof=JSON.parse(await fs.readFile('docs/MERYO-store-local-proof-2026-12-13.json','utf8'));
if(createHash('sha256').update(sql).digest('hex')!==hash||proof.sqlSha256!==hash||proof.passed!==15)throw Error('Reviewed SQL/local evidence mismatch');
const gh=(args)=>execFileSync('gh',args,{encoding:'utf8',maxBuffer:8*1024*1024});
const run=JSON.parse(gh(['api',`repos/${repo}/actions/runs/${backup}`]));
if(run.conclusion!=='success'||run.head_branch!=='main'||!run.path.endsWith('meryo-hosted-backup.yml')||Date.now()-Date.parse(run.updated_at)>7200000)throw Error('Fresh backup gate failed');
const logs=gh(['run','view',String(backup),'--repo',repo,'--log']);
const restored=logs.split('\n').some(line=>{
 const start=line.indexOf('{');if(start<0)return false;
 try{const v=JSON.parse(line.slice(start));return v.external==='Google Drive'&&v.encrypted===true&&v.downloadHashVerified===true&&v.independentDownloadRestored===true&&v.tables>=82;}catch{return false;}
});
if(!restored)throw Error('Independent Drive restoration not verified');
const config=JSON.parse(process.env.MERYO_DB_CONFIG||'null');
if(!config||config.projectRef!=='prdmcjykjpxpcomonwuy'||config.host!=='aws-1-us-east-2.pooler.supabase.com'||config.user!=='postgres.prdmcjykjpxpcomonwuy'||config.ssl?.rejectUnauthorized!==true)throw Error('Unexpected production target');
const db=new pg.Client({...config,application_name:'meryo-owner-authorized-037',connectionTimeoutMillis:20000});
const fingerprint=async()=>{
 const {rows:[sizes]}=await db.query("select pg_table_size('public.meryo_products')<16777216 and pg_table_size('public.barberias')<16777216 bounded");
 if(!sizes.bounded)throw Error('Fingerprint size guard failed');
 return (await db.query(`select
 (select md5(coalesce(string_agg((to_jsonb(p)-'categoria')::text,'' order by id),'')) from public.meryo_products p) products,
 (select md5(coalesce(string_agg(to_jsonb(b)::text,'' order by id),'')) from public.barberias b) shops,
 (select md5(pg_get_functiondef('public.meryo_save_product(bigint,jsonb)'::regprocedure))) save`)).rows[0];
};
try{
 await db.connect();await db.query('begin isolation level repeatable read');
 await db.query("set local statement_timeout='60s';set local lock_timeout='3s'");
 const before=await fingerprint();
 // Keep every reviewed statement; outer transaction permits verification before commit.
 await db.query(sql.replace(/^begin;$/m,'').replace(/^commit;$/m,''));
 const after=await fingerprint();
 if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Existing data/save function changed');
 const {rows:[verified]}=await db.query(`select
 exists(select 1 from supabase_migrations.schema_migrations where version='202612130037') registered,
 (select count(*)=1 from pg_proc where pronamespace='public'::regnamespace and proname='meryo_store_products') one_function,
 has_function_privilege('anon','public.meryo_store_products(text,text,text,text,integer,integer,bigint[])','EXECUTE') anon_execute,
 has_function_privilege('authenticated','public.meryo_store_products(text,text,text,text,integer,integer,bigint[])','EXECUTE') authenticated_execute,
 not has_table_privilege('anon','public.meryo_products','INSERT,UPDATE,DELETE') anon_no_writes,
 not has_table_privilege('authenticated','public.meryo_products','INSERT,UPDATE,DELETE') authenticated_no_writes,
 (select relrowsecurity from pg_class where oid='public.meryo_products'::regclass) rls_enabled`);
 if(Object.values(verified).some(v=>v!==true))throw Error('Post-migration security guard failed');
 await db.query('commit');
 console.log(JSON.stringify({applied:true,sqlSha256:hash,backupRun:backup,existingDataUnchanged:true,saveFunctionUnchanged:true,...verified}));
}catch(error){await db.query('rollback').catch(()=>{});console.error('Migration stopped; code: '+(error.code||'GUARD_FAILED'));process.exitCode=1;}finally{await db.end().catch(()=>{});}
