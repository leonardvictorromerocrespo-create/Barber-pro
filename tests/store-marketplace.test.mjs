import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMeryoApi} from '../src/lib/meryo-api.js';

test('Store forwards district, filters, seller selection and pagination to one server catalogue',async()=>{
 const calls=[];
 const client={rpc:async(name,args)=>{calls.push({name,args});return {data:{items:[{id:7,barberia_id:12,nombre:'Aceite',precio:20,stock_disponible:3,seller_name:'Salón A',seller_district:'Ate Vitarte'}],total:31,limit:24,offset:24},error:null};}};
 const result=await createMeryoApi(client).storeProducts({district:'Ate Vitarte',category:'cuidado',search:'aceite',sort:'price_asc',limit:24,offset:24,shops:[12,13]});
 assert.equal(result.total,31);
 assert.equal(result.items[0].seller_name,'Salón A');
 assert.deepEqual(calls,[{name:'meryo_store_products',args:{p_district:'Ate Vitarte',p_category:'cuidado',p_search:'aceite',p_sort:'price_asc',p_limit:24,p_offset:24,p_shops:[12,13]}}]);
});

test('Store rejects an invalid catalogue payload instead of presenting invented product data',async()=>{
 const client={rpc:async()=>({data:{items:null,total:null},error:null})};
 await assert.rejects(createMeryoApi(client).storeProducts({district:'Ate Vitarte'}),/datos inválidos/);
});
