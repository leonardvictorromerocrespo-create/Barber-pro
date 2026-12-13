import barberScene from '../assets/welcome-barber-scene.jpg';
import beautyScene from '../assets/welcome-beauty-scene.jpg';
import barberHero from '../assets/meryo-hero-barber.webp';
import clipper from '../assets/meryo-landing-clipper.webp';
import beautyStyling from '../assets/beauty-carousel/salon-styling.webp';
import beautyColor from '../assets/beauty-carousel/salon-color.webp';
import beautyManicure from '../assets/beauty-carousel/salon-manicure.webp';
import beautyBlowdry from '../assets/beauty-carousel/salon-blowdry.webp';

const barberImages=[barberScene,barberHero,clipper,barberScene,barberHero,clipper,barberScene,barberHero];
const beautyImages=[beautyScene,beautyStyling,beautyColor,beautyManicure,beautyBlowdry,beautyScene,beautyStyling,beautyColor];
const barberNames=['Distrito Fade Club','Ate Grooming House','Línea Norte Barber','Corte 27 Studio','Barrio Barber Lab','Navaja Urbana','Madero Men Studio','Ritual Barbería','Punto Fino Barber','Central Fade','La Silla Negra','Código Navaja','Estudio 44','Barrio Alto','Clásico Moderno','Origen Barber'];
const beautyNames=['Luz Studio Hair','Casa Lila Beauty','Atelier Vitta','Brisa Color House','Musa Hair Lab','Nube Salon','Aura Estudio','Cerezo Beauty Room','Violeta Hair','Lima Glow Studio','Estación Color','Alma Salón','Marfil Beauty','Raíz Hair Lab','Cobalto Studio','Jardín Beauty'];
const districts=['Ate Vitarte','La Molina','Santa Anita','San Borja','Surco','Miraflores','Lince','Jesús María'];
const barberServices=['Fade y barba','Corte clásico','Diseño de barba','Color masculino'];
const beautyServices=['Corte y brushing','Coloración','Tratamiento capilar','Manicure'];

function makeShops(category,names,images,services){
 return names.map((name,index)=>({
  id:`demo-${category}-${index+1}`,name,district:districts[index%districts.length],address:`Av. Demo ${120+index}, Lima`,horario:'Abierto hoy · 09:00–21:30',image:images[index%images.length],gallery:[images[index%images.length],images[(index+1)%images.length],images[(index+2)%images.length]],
  featured:index<8,likes:index>=8?50-index:24-index*2,rating:Number((4.3+(index%7)*.1).toFixed(1)),reviews:12+index*9,
  demo:true,about:`${name} ofrece una experiencia de cuidado personal profesional en ${districts[index%districts.length]}, con atención cercana y servicios pensados para tu próximo look.`,lat:-12.0464+(index%4)*.004,lng:-77.0428+(index%4)*.004,resenas:[{id:`demo-review-${category}-${index+1}-1`,autor:'Cliente de prueba',calificacion:5,comentario:'Excelente atención y resultado.'},{id:`demo-review-${category}-${index+1}-2`,autor:'Visita local',calificacion:4,comentario:'Espacio agradable y servicio profesional.'}],services:[{id:`demo-service-${category}-${index+1}`,name:services[index%services.length],bookable:true,price:35+index*7,durationMinutes:45}],
  equipo:[{id:`demo-member-${category}-${index+1}`,nombre:category==='belleza'?['Valeria','Camila','Lucía','Renata','Sofía','Alma','Daniela','Mía'][index%8]:['Mateo','Diego','Bruno','Álex','Nicolás','Leo','Samuel','Iván'][index%8],especialidad:category==='belleza'?'Especialista en belleza':'Barbero especialista',servicios:[`demo-service-${category}-${index+1}`]}]
 }));
}

export const WEB_DEMO_SHOPS=[...makeShops('barberia',barberNames,barberImages,barberServices),...makeShops('belleza',beautyNames,beautyImages,beautyServices)];
export const WEB_DEMO_PROFESSIONALS={
 barberia:['Mateo Rivas','Diego Salas','Bruno León','Álex Cárdenas','Nicolás Vega','Leo Paredes','Samuel Ortiz','Iván Cruz'],
 belleza:['Valeria Soto','Camila Ríos','Lucía Méndez','Renata Gil','Sofía Ponce','Alma Torres','Daniela Ruiz','Mía Campos']
};
export const WEB_DEMO_PROFESSIONAL_IMAGES={barberia:barberImages,belleza:beautyImages};
