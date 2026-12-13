const publicReads=new Set(['meryo_catalogo_categoria','meryo_barber_catalog_highlights','meryo_catalog_highlights','meryo_inspiracion','meryo_inspiracion_publicacion','meryo_horarios_barbero','horarios_disponibles','meryo_cortes_50_disponibles','meryo_cortes_50_horarios','meryo_belleza_promociones_hoy','meryo_belleza_promocion_horarios','meryo_reservas_config','meryo_contenido_config','meryo_store_products']);
export function readOnlyPreviewFetch(fetcher){
 return (input,options={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  const method=(options.method??input.method??'GET').toUpperCase();
  const rpc=url.pathname.match(/^\/rest\/v1\/rpc\/([^/]+)$/);
  const allowed=rpc?publicReads.has(rpc[1])&&['GET','POST'].includes(method):['GET','HEAD','OPTIONS'].includes(method)||(method==='POST'&&url.pathname.startsWith('/storage/v1/object/sign/'));
  if(!allowed)return Promise.resolve(new Response(JSON.stringify({code:'read_only_preview',message:'Esta vista previa permite únicamente consultas de lectura. No se enviaron cambios.'}),{status:403,headers:{'content-type':'application/json'}}));
  return fetcher(input,options);
 };
}
