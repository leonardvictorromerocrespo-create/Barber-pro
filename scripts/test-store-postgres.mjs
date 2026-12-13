import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';

// This harness never reads a remote connection or production credentials.
const cluster='C:/Users/51934/.codex/worktrees/profile-media-fix/Berber pro/.codex-local-output/store-postgres-20261213';
const config={host:'127.0.0.1',port:55448,user:'meryo_store_test',database:'postgres',ssl:false};
const admin=new pg.Client(config);let db,listener,rest;const checks=[];
const check=(name,fn)=>Promise.resolve().then(fn).then(()=>{checks.push(name);console.log('PASS '+name);});
const read=file=>fs.readFile(new URL('../'+file,import.meta.url),'utf8');
const strip=sql=>sql.replace(/^begin;\s*$/gmi,'').replace(/^commit;\s*$/gmi,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const hash=x=>createHash('sha256').update(x).digest('hex');
let name;
try{
 await admin.connect();
 const identity=(await admin.query("select host(inet_server_addr()) host,inet_server_port() port,current_setting('data_directory') dir")).rows[0];
 assert.equal(identity.host,'127.0.0.1');assert.equal(identity.port,55448);assert.equal(path.resolve(identity.dir).toLowerCase(),path.resolve(cluster).toLowerCase());
 name='meryo_store_review_'+Date.now();await admin.query(`create database "${name}"`);
 const meta=JSON.parse(await read('db/reference/storage-ci/system-metadata.json'));
 for(const role of [...new Set(['postgres',...meta.roles])])if(!(await admin.query('select 1 from pg_roles where rolname=$1',[role])).rowCount)await admin.query('create role "'+role.replaceAll('"','""')+'" nologin');
 await admin.query('alter role authenticator login noinherit');await admin.query('grant anon,authenticated to authenticator');
 db=new pg.Client({...config,database:name});await db.connect();
 for(const extension of meta.extensionSchemas)await db.query(`create extension "${extension.name}" with schema "${extension.schema}"`);
 const schema=(await read('db/reference/storage-ci/schema.sql')).replace('CREATE SCHEMA public;','CREATE SCHEMA IF NOT EXISTS public;');
 assert.doesNotMatch(schema,/^COPY /m);await db.query(schema);
 const base=await read('db/incremental/021_product_pickup_store.sql');
 await db.query(base.slice(base.indexOf('create table public.meryo_products'),base.indexOf('create table public.meryo_pickup_orders')));
 const save=base.slice(base.indexOf('create or replace function public.meryo_save_product'),base.indexOf('create function public.meryo_archive_product'));
 await db.query(save);
 const beauty=await read('db/incremental/022_beauty_business_catalog.sql');await db.query(beauty.slice(beauty.indexOf('alter table public.barberias'),beauty.indexOf('alter table public.servicios')));
 await db.query('create schema supabase_migrations;create table supabase_migrations.schema_migrations(version text primary key,name text,statements text[])');
 await db.query('set check_function_bodies=on');
 for(const [id,district,state,verified,types] of [[1,'Ate Vitarte','activa',true,['barberia']],[2,'Ate Vitarte','activa',true,['belleza']],[3,'Miraflores','activa',true,['belleza']],[4,'Ate Vitarte','pendiente',false,['barberia']],[5,'Ate Vitarte','suspendida',true,['barberia']],[6,'Ate Vitarte','activa',false,['barberia']],[7,'Ate Vitarte','activa',true,['barberia']],[8,'Ate','activa',true,['barberia']],[9,'Ate Vitarte','rechazada',false,['belleza']]])await db.query('insert into public.barberias(id,nombre,distrito,direccion,estado,verificada,tipos_negocio) values($1,$2,$3,$4,$5,$6,$7)',[id,'Synthetic shop '+id,district,'Synthetic address',state,verified,types]);
 await db.query("insert into meryo_private.catalog_exclusions(barberia_id,reason,evidence) values(7,'Synthetic excluded shop','isolated test only')");
 const products=[[1,1,'Alpha',12,true,8,null,1],[2,2,'Beta',20,true,8,null,2],[3,3,'Other district',8,true,8,null,3],[4,4,'Pending',9,true,8,null,4],[5,5,'Suspended',9,true,8,null,5],[6,6,'Unverified',9,true,8,null,6],[7,7,'Excluded',9,true,8,null,7],[8,8,'Ate exact',9,true,8,null,8],[9,9,'Rejected',9,true,8,null,9],[10,1,'Draft',9,false,8,null,1],[11,1,'Archived',9,true,8,'2026-01-01',1],[12,1,'No stock',9,true,0,null,1],[13,1,'Wrong photo owner',9,true,8,null,3],[14,1,'No photo',9,true,8,null,null],[15,1,'Gamma',12,true,8,null,1]];
 for(const [id,shop,title,price,published,stock,archived,photoShop] of products)await db.query('insert into public.meryo_products(id,barberia_id,nombre,descripcion,precio,stock_disponible,foto_path,publicado,archivado_en,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[id,shop,title,'Synthetic isolated product',price,stock,photoShop?`${photoShop}/${randomUUID()}.jpg`:null,published,archived,'2026-01-01T00:00:00Z']);
 const originalSave=(await db.query("select pg_get_functiondef('public.meryo_save_product(bigint,jsonb)'::regprocedure) source")).rows[0].source;
 const before=(await db.query('select jsonb_agg(to_jsonb(p) order by p.id)::text source from public.meryo_products p')).rows[0].source;
 const owner=randomUUID(),session=randomUUID();
 await db.query('insert into auth.users(id,email) values($1,$2)',[owner,'synthetic-owner@example.invalid']);
 await db.query("update public.profiles set rol='barbero',barberia_id=4,activo=true where id=$1",[owner]);
 await db.query('insert into meryo_private.shop_owners(barberia_id,user_id) values(4,$1)',[owner]);
 await db.query("insert into public.meryo_team_members(barberia_id,user_id,display_name) values(4,$1,'Synthetic owner') on conflict(user_id) do update set barberia_id=4,display_name='Synthetic owner',active=true",[owner]);
 await db.query("insert into auth.sessions(id,user_id,not_after) values($1,$2,now()+interval '1 day')",[session,owner]);
 await db.query("insert into public.meryo_products(id,barberia_id,nombre,precio,stock_disponible,publicado) values(16,4,'Owner private draft',9,3,false)");
 const rowsBefore=(await db.query('select jsonb_agg(to_jsonb(p) order by p.id)::text source from public.meryo_products p')).rows[0].source;
 const migration=await read('db/incremental/037_store_district_catalog.sql');
 await check('original predicate does not check approval; revised query must',async()=>{
  assert.equal((await db.query('select public.meryo_barberia_publicable(4) visible')).rows[0].visible,true);
 });
 await check('migration transaction can be rolled back without changing existing rows',async()=>{
  await db.query('begin');await db.query(strip(migration));assert.ok((await db.query("select to_regprocedure('public.meryo_store_products(text,text,text,text,integer,integer,bigint[])') id")).rows[0].id);await db.query('rollback');
  assert.equal((await db.query("select to_regprocedure('public.meryo_store_products(text,text,text,text,integer,integer,bigint[])') id")).rows[0].id,null);
  assert.equal((await db.query('select jsonb_agg(to_jsonb(p) order by p.id)::text source from public.meryo_products p')).rows[0].source,rowsBefore);
 });
 const restEnv={...process.env};for(const key of Object.keys(restEnv))if(key.toLowerCase()==='path')delete restEnv[key];restEnv.Path='C:/Program Files/PostgreSQL/17/bin;'+(process.env.Path||process.env.PATH||'');
 rest=spawn(path.join(process.env.LOCALAPPDATA,'MERYO-tests/native-auth/postgrest.exe'),[],{windowsHide:true,env:{...restEnv,PGRST_DB_URI:`postgres://authenticator@127.0.0.1:55448/${name}`,PGRST_DB_ANON_ROLE:'anon',PGRST_DB_SCHEMAS:'public',PGRST_DB_POOL:'2',PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:'55449',PGRST_JWT_SECRET:'isolated-store-test-secret-at-least-32-characters',PGRST_LOG_LEVEL:'error'},stdio:['ignore','pipe','pipe']});
 let restLog='';rest.stdout.on('data',b=>{restLog+=b;});rest.stderr.on('data',b=>{restLog+=b;});rest.on('error',e=>{restLog+=e.message;});
 const request=async body=>{const response=await fetch('http://127.0.0.1:55449/rpc/meryo_store_products',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4000)});return {status:response.status,body:await response.json()};};
 const args={p_district:'Ate Vitarte',p_category:null,p_search:'',p_sort:'recent',p_limit:24,p_offset:0,p_shops:null};
 let absent;for(let n=0;n<100;n++){try{absent=await request(args);if(absent.status!==503)break;}catch{}await sleep(200);}
 if(!absent)throw Error('PostgREST local no respondió; exit='+rest.exitCode+'; '+restLog);
 await check('PostgREST reproduces 404/PGRST202 before migration',async()=>{assert.equal(absent?.status,404,restLog);assert.equal(absent.body.code,'PGRST202');});
 listener=new pg.Client({...config,database:name});await listener.connect();let notifications=0;listener.on('notification',event=>{if(event.channel==='pgrst'&&event.payload==='reload schema')notifications++;});await listener.query('listen pgrst');
 await db.query(migration);
 let http;for(let n=0;n<50;n++){http=await request(args);if(http.status===200)break;await sleep(150);}
 await check('commit reloads actual PostgREST cache and the same seven named parameters return 200',async()=>{assert.equal(http.status,200);assert.equal(http.body.total,3);assert.ok(notifications>=1);});
 const asRole=async(role,sql,params=[],claims=null)=>{const c=new pg.Client({...config,database:name});await c.connect();try{await c.query('begin');await c.query('set local role '+role);if(claims){await c.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[claims.sub,JSON.stringify(claims)]);}return await c.query(sql,params);}finally{await c.query('rollback').catch(()=>{});await c.end();}};
 const catalogue=async(input={},role='anon',claims=null)=>(await asRole(role,'select public.meryo_store_products($1,$2,$3,$4,$5,$6,$7) result',[input.district??'Ate Vitarte',input.category??null,input.search??'',input.sort??'recent',input.limit??24,input.offset??0,input.shops??null],claims)).rows[0].result;
 await check('anonymous and authenticated catalogue excludes drafts, archived, zero stock, bad media, unapproved and demo sellers',async()=>{for(const role of ['anon','authenticated']){const page=await catalogue({},role);assert.deepEqual(page.items.map(x=>Number(x.id)),[15,2,1]);assert.equal(page.total,3);assert.ok(page.items.some(x=>x.seller_types.includes('barberia')));assert.ok(page.items.some(x=>x.seller_types.includes('belleza')));}});
 await check('district boundary remains exact; case and edge whitespace normalize without mixing Ate and Ate Vitarte',async()=>{assert.deepEqual((await catalogue({district:'Miraflores'})).items.map(x=>Number(x.id)),[3]);assert.deepEqual((await catalogue({district:'Ate'})).items.map(x=>Number(x.id)),[8]);assert.equal((await catalogue({district:'  ATE VITARTE  '})).total,3);assert.equal((await catalogue({district:'Barranco'})).total,0);});
 await check('seller filter never bypasses district and approval filters',async()=>{assert.equal((await catalogue({shops:[3,4,5,6,7,8,9]})).total,0);assert.equal((await catalogue({shops:[]})).total,0);assert.equal((await catalogue({shops:[1]})).total,2);});
 await db.query("update public.meryo_products set categoria='barba' where id=1");
 await check('existing rows default to otros and category/search filters are server-side',async()=>{assert.deepEqual((await catalogue({category:'barba'})).items.map(x=>Number(x.id)),[1]);assert.equal((await catalogue({search:'BETA'})).total,1);assert.equal((await catalogue({search:"%' OR true --"})).total,0);});
 await check('stable pagination and all approved sort options preserve totals',async()=>{const page=await catalogue({sort:'price_asc',limit:1,offset:1});assert.equal(page.items.length,1);assert.equal(page.total,3);assert.deepEqual((await catalogue({sort:'price_desc'})).items.map(x=>Number(x.id)),[2,15,1]);assert.deepEqual((await catalogue({sort:'name'})).items.map(x=>Number(x.id)),[1,2,15]);assert.equal((await catalogue({offset:50})).items.length,0);});
 await check('invalid filters fail instead of expanding a query',async()=>{for(const input of [{district:''},{district:'X'},{category:'invalid'},{sort:'invalid'},{limit:0},{limit:49},{offset:-1},{offset:100001},{search:'x'.repeat(81)},{shops:Array(101).fill(1)}])await assert.rejects(catalogue(input));});
 await check('roles cannot insert, update or delete products directly',async()=>{for(const role of ['anon','authenticated'])for(const sql of ["insert into public.meryo_products(barberia_id,nombre,precio) values(1,'Injected',1)",'update public.meryo_products set precio=1 where id=1','delete from public.meryo_products where id=1'])await assert.rejects(asRole(role,sql),{code:'42501'});});
 await check('direct RLS reads also hide unapproved shops; owners retain private access',async()=>{const publicRows=(await asRole('anon','select id,barberia_id from public.meryo_products')).rows;assert.ok(publicRows.every(p=>![4,5,6,7,9].includes(Number(p.barberia_id))));const ownerRows=(await asRole('authenticated','select id from public.meryo_products where barberia_id=4',[],{sub:owner,session_id:session})).rows;assert.ok(ownerRows.some(p=>Number(p.id)===16));assert.equal((await catalogue({shops:[4]},'authenticated',{sub:owner,session_id:session})).total,0);});
 await check('function privileges, volatility and empty search_path are restricted; original save function remains byte-identical',async()=>{const fn=(await db.query("select p.provolatile,p.prosecdef,p.proconfig,exists(select 1 from aclexplode(p.proacl) a where a.grantee=0 and a.privilege_type='EXECUTE') public_exec,has_function_privilege('anon',p.oid,'execute') anon_exec,has_function_privilege('authenticated',p.oid,'execute') auth_exec from pg_proc p where p.oid='public.meryo_store_products(text,text,text,text,integer,integer,bigint[])'::regprocedure")).rows[0];assert.equal(fn.provolatile,'s');assert.equal(fn.prosecdef,true);assert.equal(fn.public_exec,false);assert.equal(fn.anon_exec,true);assert.equal(fn.auth_exec,true);assert.ok(fn.proconfig.includes('search_path=""'));assert.equal((await db.query("select pg_get_functiondef('public.meryo_save_product(bigint,jsonb)'::regprocedure) source")).rows[0].source,originalSave);});
 await check('repeated application fails atomically instead of duplicating schema objects',async()=>{await assert.rejects(db.query(migration),/already or partially/);await db.query('rollback');assert.equal((await db.query("select count(*)::int n from pg_proc where proname='meryo_store_products'")).rows[0].n,1);});
 await check('soft recovery removes only the new endpoint and preserves all product values',async()=>{const snapshot=(await db.query('select jsonb_agg(to_jsonb(p) order by p.id)::text source from public.meryo_products p')).rows[0].source;await db.query(await read('db/rollback/037_store_district_catalog.sql'));assert.equal((await db.query('select jsonb_agg(to_jsonb(p) order by p.id)::text source from public.meryo_products p')).rows[0].source,snapshot);assert.equal((await db.query("select to_regprocedure('public.meryo_store_products(text,text,text,text,integer,integer,bigint[])') id")).rows[0].id,null);assert.equal((await db.query("select pg_get_functiondef('public.meryo_save_product(bigint,jsonb)'::regprocedure) source")).rows[0].source,originalSave);});
 const proof={passed:checks.length,checks,sqlSha256:hash(migration),reference:'Existing definition-only schema + original 021 product objects + original 022 business types',remoteDataImported:false,localOnly:true,database:name,postgresPort:55448,realPostgrestPort:55449,scope:'Synthetic rows and SQL roles/session claims. No remote Auth, commercial reservations, payments or notifications exercised.'};
 await fs.mkdir('store-local-proof',{recursive:true});await fs.writeFile('store-local-proof/result.json',JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));
}catch(error){console.error(error.stack);process.exitCode=1;}finally{if(rest)rest.kill();if(listener)await listener.end().catch(()=>{});if(db){await db.query('rollback').catch(()=>{});await db.end().catch(()=>{});}await admin.end().catch(()=>{});}
