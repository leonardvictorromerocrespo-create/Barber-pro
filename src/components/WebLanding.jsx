import {useEffect,useMemo,useState} from 'react';
import MeryoLogo from './MeryoLogo';
import {DISTRITOS} from '../lib/distritos';
import {fechaLima,sumarDias} from '../lib/dates';
import ProfessionalAvatar from './ProfessionalAvatar';
import './WebLanding.css';

const categoryCopy={barberia:{label:'Barberías',title:'Estilo preciso, a tu manera.',description:'Descubre profesionales y espacios para tu próximo corte.',accent:'blue'},belleza:{label:'Peluquerías y belleza',title:'Tu próximo look empieza aquí.',description:'Encuentra cuidado capilar y belleza cerca de ti.',accent:'lilac'}};
const initialSearch=(category,service='',district='',date=fechaLima(new Date()))=>({category,service,district,date});
function WebSelect({label,value,options,placeholder,onChange}){
 const [open,setOpen]=useState(false); const selected=options.find(option=>option.value===value);
 return <div className="meryo-web-home__field"><span>{label}</span><div className="meryo-web-home__custom-select"><button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(current=>!current)}>{selected?.label||placeholder}<span aria-hidden="true">⌄</span></button>{open&&<div className="meryo-web-home__select-menu" role="listbox">{options.map(option=><button type="button" role="option" aria-selected={option.value===value} key={option.value} className={option.value===value?'is-selected':''} onClick={()=>{onChange(option.value);setOpen(false)}}>{option.label}</button>)}</div>}</div></div>;
}
function WebDateField({value,onChange}){
 const [open,setOpen]=useState(false); const today=fechaLima(new Date()); const days=Array.from({length:31},(_,index)=>sumarDias(today,index));
 return <div className="meryo-web-home__field"><span>Fecha</span><div className="meryo-web-home__custom-select meryo-web-home__date-picker"><button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(current=>!current)}>{value}<span aria-hidden="true">⌄</span></button>{open&&<div className="meryo-web-home__date-menu" role="dialog" aria-label="Selecciona una fecha"><strong>Selecciona una fecha</strong><div className="meryo-web-home__date-grid">{days.map(day=><button type="button" key={day} className={day===value?'is-selected':''} onClick={()=>{onChange(day);setOpen(false)}}>{day.slice(-2)}</button>)}</div></div>}</div></div>;
}
function DemoRail({title,eyebrow,shops,label,searchNow,onViewAll,onViewShop,category}){
 const business=category==='belleza'?'peluquería':'barbería';
 return <div className="meryo-web-home__rail-block"><div className="meryo-web-home__section-heading meryo-web-home__section-heading--row"><div><p className="meryo-web-home__eyebrow">{eyebrow}</p><h2>{title}</h2></div><button type="button" className="meryo-web-home__text-link" onClick={onViewAll}>Ver todo ↗</button></div><div className="meryo-web-home__rail">{shops.map((shop,index)=><article className="meryo-web-home__shop" key={shop.id||index} role="link" tabIndex={0} onClick={()=>onViewShop?.(shop)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onViewShop?.(shop);}}}><div className="meryo-web-home__shop-media">{shop.image?<img src={shop.image} alt="" loading="lazy"/>:<span aria-hidden="true">{shop.name?.slice(0,1)||'M'}</span>}<small>{label}</small><button type="button" className="meryo-web-home__shop-like" aria-label={`${shop.likes??0} Me gusta`} onClick={event=>event.stopPropagation()}><span className="meryo-web-home__shop-heart" aria-hidden="true">♡</span><span className="meryo-web-home__shop-like-count">{shop.likes??0}</span></button><button type="button" className="meryo-web-home__shop-go" onClick={event=>{event.stopPropagation();onViewShop?.(shop)}}>Ir ↗</button></div><div className="meryo-web-home__shop-body"><div className="meryo-web-home__shop-title"><h3>{shop.name}</h3><span className="meryo-web-home__shop-rating"><span aria-hidden="true">★</span> <b>{shop.rating?.toFixed?.(1)??'—'}</b></span></div><p>{shop.district||'Ubicación por confirmar'} · {shop.address||'Dirección por confirmar'}</p><span>{shop.services?.slice(0,2).map(s=>s.name).join(' · ')||'Servicios publicados'} · {business}</span></div></article>)}</div></div>;
}

export default function WebLanding({category,onCategory,onOpenCategory,shops,loading,error,onRetry,onSearch,onAccount,onProfessional,onViewShop,onAssistant,onPromotions,onStore,onInspiration,onTurns}) {
 const [service,setService]=useState(''),[district,setDistrict]=useState(''),[date,setDate]=useState(()=>fechaLima(new Date()));
 const [showAllDistricts,setShowAllDistricts]=useState(false);
 const copy=categoryCopy[category]||categoryCopy.barberia;
 const demoMode=import.meta.env.DEV;
 const [demoShops,setDemoShops]=useState([]);
 useEffect(()=>{if(!import.meta.env.DEV)return;let active=true;import('../lib/web-demo-data').then(data=>{if(active)setDemoShops(data.WEB_DEMO_SHOPS);});return()=>{active=false;};},[]);
 const allShops=useMemo(()=>{const live=shops??[];if(!demoMode)return live;const liveIds=new Set(live.map(shop=>String(shop.id)));return [...live,...demoShops.filter(shop=>!liveIds.has(String(shop.id))&&(shop.businessTypes?.includes(category)||shop.id.startsWith(`demo-${category}-`)))];},[shops,category,demoMode,demoShops]);
 const services=useMemo(()=>[...new Set(allShops.flatMap(shop=>(shop.services??[]).filter(s=>s.bookable).map(s=>s.name)))].sort((a,b)=>a.localeCompare(b,'es')),[allShops]);
 const featured=useMemo(()=>allShops.filter(shop=>shop.featured||shop.destacado||shop.isFeatured).slice(0,8),[allShops]);
 const liked=useMemo(()=>[...allShops].sort((a,b)=>(b.likes??0)-(a.likes??0)).slice(0,8),[allShops]);
 const discovery=allShops.slice(0,12);
 const professionals=useMemo(()=>allShops.flatMap(shop=>(shop.equipo??[]).map(member=>({shop,member}))).slice(0,8),[allShops]);
 const searchNow=(shop=null)=>{const first=shop?.services?.find(s=>s.bookable)?.name||service;if(!first)return;onSearch({service:first,district:shop?.district||district,date});};
 const submit=event=>{event.preventDefault();onSearch(initialSearch(category,service,district,date));};
 return <div className="meryo-web-home"><div className="meryo-web-home__frame">
  <div className="meryo-web-home__intro"><div className="meryo-web-home__ambient" aria-hidden="true"/>
  <header className="meryo-web-home__header"><a href="#inicio" className="meryo-web-home__brand" aria-label="MERYO, inicio"><MeryoLogo variant="light" className="meryo-web-home__logo"/></a><nav aria-label="Accesos"><a href="#categorias">Explorar</a><button type="button" onClick={onProfessional}>Soy profesional</button><button type="button" onClick={onAccount}>Iniciar sesión</button></nav></header>
  <div className="meryo-web-home__intro-content">
   <section id="inicio" className={`meryo-web-home__hero meryo-web-home__hero--${copy.accent}`}>
    <div className="meryo-web-home__hero-copy"><p className="meryo-web-home__eyebrow">MERYO · CUIDADO PERSONAL</p><h1>{copy.title}</h1><p className="meryo-web-home__lead">{copy.description} Reserva con calma, elige con criterio.</p></div>
    <form className="meryo-web-home__search" onSubmit={submit} aria-label="Buscar servicios">
      <WebSelect label="Servicio" value={`${category}:${service}`} placeholder="Todos los servicios" options={[{value:'barberia:',label:'Todos los servicios'},{value:'belleza:',label:'Peluquerías y belleza'},...services.map(name=>({value:`${category}:${name}`,label:name}))]} onChange={nextValue=>{const [next,...parts]=nextValue.split(':');onCategory(next);setService(parts.join(':'));}}/>
      <WebSelect label="Ubicación" value={district} placeholder="Escoge tu distrito" options={[{value:'',label:'Escoge tu distrito'},...DISTRITOS.map(d=>({value:d,label:d}))]} onChange={setDistrict}/>
      <WebDateField value={date} onChange={setDate}/>
      <button className="meryo-web-home__search-submit" disabled={loading||Boolean(error)||(!services.length&&!loading)}>Buscar <span aria-hidden="true">↗</span></button>
    </form>
    {loading&&<p className="meryo-web-home__status" role="status">Cargando servicios publicados…</p>}{!loading&&!error&&!services.length&&<p className="meryo-web-home__status" role="status">Todavía no hay servicios publicados en esta categoría.</p>}{error&&<p className="meryo-web-home__status" role="alert">No se pudieron cargar los servicios. <button type="button" onClick={onRetry}>Reintentar</button></p>}
   </section>
  </div></div>
  <main>
   <section id="categorias" className="meryo-web-home__section"><div className="meryo-web-home__section-heading"><p className="meryo-web-home__eyebrow">DESCUBRIR POR CATEGORÍA</p><h2>Encuentra tu espacio.</h2></div><div className="meryo-web-home__category-grid"><button type="button" className={category==='barberia'?'is-active':''} onClick={()=>onOpenCategory?.('barberia')}><span className="category-mark category-mark--blue" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M10 18c3-5 8-7 14-7s11 2 14 7M12 21c1 10 4 15 12 18 8-3 11-8 12-18M17 24c2 2 4 3 7 3s5-1 7-3"/></svg></span><b>Barberías</b></button><button type="button" className={category==='belleza'?'is-active':''} onClick={()=>onOpenCategory?.('belleza')}><span className="category-mark category-mark--lilac" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 8c-6 7-12 12-12 20a12 12 0 0 0 24 0c0-8-6-13-12-20Z"/><path d="M18 30c3 2 8 2 12-1"/></svg></span><b>Peluquerías</b></button></div></section>

    <section id="descubrimiento" className="meryo-web-home__section meryo-web-home__section--wide">
      {demoMode&&<div className="meryo-web-home__demo-note">Datos de prueba · vista local</div>}
      <DemoRail category={category} title="Destacados" eyebrow="SELECCIÓN MERYO" shops={featured} label="Destacado" searchNow={searchNow} onViewShop={onViewShop} onViewAll={()=>onSearch({service:'',district,date})}/>
      <DemoRail category={category} title="Más me gusta" eyebrow="LOS MÁS ELEGIDOS" shops={liked} label="Más me gusta" searchNow={searchNow} onViewShop={onViewShop} onViewAll={()=>onSearch({service:'',district,date})}/>
      <DemoRail category={category} title="Todos los establecimientos" eyebrow="DESCUBRIMIENTO LOCAL" shops={discovery} label="Disponible" searchNow={searchNow} onViewShop={onViewShop} onViewAll={()=>onSearch({service:'',district,date})}/>
      {!loading&&!discovery.length&&<p className="meryo-web-home__empty">No hay establecimientos publicados en esta categoría.</p>}
    </section>

   <section className="meryo-web-home__section meryo-web-home__professionals"><div className="meryo-web-home__section-heading meryo-web-home__section-heading--row"><div><p className="meryo-web-home__eyebrow">TALENTO MERYO</p><h2>Conoce a nuestros profesionales.</h2></div><button type="button" className="meryo-web-home__text-link" onClick={()=>onSearch({service:'',district,date})}>Ver todos ↗</button></div><div className="meryo-web-home__professional-rail">{professionals.map(({shop,member})=><article className="meryo-web-home__professional" key={`${shop.id}-${member.id}`}><ProfessionalAvatar shop={shop} member={member}/><div><b>{member.nombre}</b><span>{member.especialidad||'Profesional'}</span><small>{shop.district}</small></div></article>)}</div></section>

   <section className="meryo-web-home__split"><div><p className="meryo-web-home__eyebrow">NUESTRAS FUNCIONES</p><h2>Todo lo que necesitas para cuidarte.</h2><p>Explora inspiración, encuentra turnos, revisa promociones y recibe orientación de MERYO.</p></div><div className="meryo-web-home__feature-list"><button type="button" onClick={onAssistant}><span>01</span><b>Asistente MERYO IA</b><small>Recibe orientación personalizada ↗</small></button><button type="button" onClick={()=>onTurns?.({district})}><span>02</span><b>Turnos para hoy</b><small>Busca por hora y servicio ↗</small></button><button type="button" onClick={onInspiration}><span>03</span><b>Inspiración</b><small>Encuentra tu próximo look ↗</small></button><button type="button" onClick={onPromotions}><span>04</span><b>Promociones</b><small>Descubre ofertas cerca de ti ↗</small></button></div></section>

   <section id="store" className="meryo-web-home__store"><div><p className="meryo-web-home__eyebrow">MERYO STORE</p><h2>Tu rutina, elegida localmente.</h2><p>Descubre productos publicados por establecimientos activos de tu distrito.</p><button type="button" onClick={()=>onStore?.(district)} className="meryo-web-home__dark-button">Explorar productos ↗</button></div><div className="meryo-web-home__store-illustrations" aria-hidden="true"><img src={category==='belleza'?'/meryo-store-peluqueria.png':'/meryo-store-barberia.png'} alt="" loading="lazy"/></div></section>
   <section id="profesionales" className="meryo-web-home__pro"><div><p className="meryo-web-home__eyebrow">MERYO PARA PROFESIONALES</p><h2>Tu oficio merece una mejor plataforma.</h2><p>Gestiona tu negocio, agenda y equipo desde una experiencia clara y preparada para crecer.</p></div><button type="button" onClick={onProfessional}>Soy profesional ↗</button></section>
   <section id="ubicaciones" className="meryo-web-home__section meryo-web-home__locations"><div className="meryo-web-home__section-heading"><p className="meryo-web-home__eyebrow">EXPLORACIÓN POR UBICACIÓN</p><h2>Encuentra cerca de ti.</h2></div><div id="meryo-web-districts" className="meryo-web-home__location-grid">{(showAllDistricts?DISTRITOS:DISTRITOS.slice(0,5)).map(place=><button type="button" key={place} onClick={()=>{setDistrict(place);onSearch({service,district:place,date});}}>{place}<span>Explorar ↗</span></button>)}</div><button type="button" className="meryo-web-home__district-toggle" aria-expanded={showAllDistricts} aria-controls="meryo-web-districts" onClick={()=>setShowAllDistricts(value=>!value)}>{showAllDistricts?'Ver menos':'Ver todos'}</button></section>
  </main>
  <footer className="meryo-web-home__footer"><div><MeryoLogo variant="light" className="meryo-web-home__logo"/><p>Estilo, bienestar y cuidado personal en un solo lugar.</p></div><div><b>Explorar</b><a href="#categorias">Categorías</a><a href="#descubrimiento">Establecimientos</a><a href="#ubicaciones">Ubicaciones</a></div><div><b>Para negocios</b><button type="button" onClick={onProfessional}>Soy profesional</button><a href="/privacidad.html">Privacidad</a><a href="/condiciones.html">Condiciones</a></div></footer>
 </div></div>;
}
