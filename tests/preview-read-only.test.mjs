import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readOnlyPreviewFetch} from '../src/lib/preview-read-only.js';
test('preview never forwards writes, unknown RPCs or authentication that could create accounts',async()=>{
 let sent=0;const guarded=readOnlyPreviewFetch(async()=>{sent++;return new Response('{}');});
 for(const [path,method] of [['/rest/v1/reservas','POST'],['/rest/v1/barberias','PATCH'],['/rest/v1/rpc/meryo_solicitar_cita','POST'],['/rest/v1/rpc/meryo_solicitar_cita','GET'],['/auth/v1/signup','POST'],['/auth/v1/token','POST'],['/storage/v1/object/bucket/photo.jpg','POST']])assert.equal((await guarded('https://backend.example'+path,{method})).status,403);
 assert.equal(sent,0);
 for(const [path,method] of [['/rest/v1/rpc/meryo_catalogo_categoria','POST'],['/rest/v1/rpc/meryo_store_products','POST'],['/rest/v1/barberias','GET'],['/storage/v1/object/sign/meryo-shop-content','POST']])assert.equal((await guarded('https://backend.example'+path,{method})).status,200);
 assert.equal(sent,4);
});
