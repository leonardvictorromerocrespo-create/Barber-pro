import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';

test('production artifact excludes the local web fixture, agenda and private credentials',async()=>{
 const files=(await readdir(new URL('../dist/assets/',import.meta.url))).filter(name=>name.endsWith('.js'));
 assert.ok(files.length,'Ejecuta npm run build antes de verificar el artefacto');
 const forbidden=['Distrito Fade Club','Ate Grooming House','Luz Studio Hair','Casa Lila Beauty','Mateo Rivas','Valeria Soto','Av. Demo','demo-service-','demo-slot-','Datos de prueba · vista local','BEGIN PRIVATE KEY','BEGIN RSA PRIVATE KEY','sb_secret_'];
 for(const file of files){
  const code=await readFile(new URL('../dist/assets/'+file,import.meta.url),'utf8');
  for(const text of forbidden)assert.equal(code.includes(text),false,`${file} contiene datos de prueba o una clave privada: ${text}`);
  for(const token of code.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)??[]){
   let payload;try{payload=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));}catch{continue;}
   assert.notEqual(payload.role,'service_role',`${file} contiene una clave privada de Supabase`);
  }
 }
});
