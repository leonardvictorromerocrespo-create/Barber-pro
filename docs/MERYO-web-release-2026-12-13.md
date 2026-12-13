# MERYO Web: revisión del candidato de publicación

Este candidato reúne los cambios visuales aprobados de meryo-web-redesign sobre main, sin incorporar archivos, dependencias ni paneles de Android/capacitor-app. Conserva los endpoints existentes de reservas, autenticación, pagos y notificaciones. No incluye migraciones ni cambios del backend de IA.

## Correcciones y validación

- Portada y perfiles web aprobados, Plus Jakarta Sans local, degradado animado y ajustes móviles.
- Datos sintéticos y agenda de muestra solo en DEV. Vite rechaza módulos de datos/clientes locales en el paquete de producción; prueba adicional del artefacto comprueba marcadores sintéticos y patrones de credenciales privadas.
- Marketplace existente accesible desde Explorar productos; selector web de distrito reutilizado.
- TurnFinder, InspirationGallery y promociones de cada catálogo conectados desde la portada. El asistente abre su pantalla, pero no realiza consultas ni activa OpenAI.
- Preview admite únicamente lecturas públicas de Supabase. El cliente bloquea operaciones de escritura, RPC no autorizados, registro y autenticación; Google OAuth también queda deshabilitado en Preview. Este bloqueo solo se activa mediante VITE_MERYO_READ_ONLY_PREVIEW=true, sin afectar el comportamiento de producción.
- 40 pruebas de API, operaciones, marketplace, TurnFinder y protección de Preview pasan.
- Samsung A16/Chrome real, mediante USB: navegación de ambos catálogos, selección de servicio/profesional, fecha/hora y revisión. Continuar visible y habilitado. Capturas físicas conservadas en el checkout de trabajo. Se usaron exclusivamente datos locales para estas selecciones; no se enviaron solicitudes finales.

## Bloqueo de publicación demostrado

Con autorización del propietario se consultó la configuración pública real, sin escrituras: meryo_catalogo_categoria devuelve 1 barbería y 0 peluquerías, sin registros simulados detectados. meryo_store_products responde HTTP 404/PGRST202: la función no existe en la caché del esquema público de producción.

**No integrar ni desplegar en producción mientras Store no esté validado.** El frontend no puede resolver la ausencia de esa función de servidor. No se aplicó SQL ni se creó otro proyecto Supabase. Antes de cualquier cambio de base hacen falta contrastar el esquema real y comprobar función, permisos y aislamiento de productos por distrito en el entorno local aislado o staging. No debe usarse producción para pruebas con escritura.

La prueba de catálogo general también conserva una discrepancia previa de main: tests/catalog.test.mjs exige Ate, mientras DISTRITOS contiene Ate Vitarte. No se cambió la lista de distritos dentro de esta entrega.

## Recuperación

Producción anterior: dpl_2EWRPfof7CaoK4ZJh7Byiv255dhz, READY, URL inmutable https://barber-hdecaxz31-leonardvictorromerocrespo-creates-projects.vercel.app. Alias existente: https://barber-pro-phi-taupe.vercel.app.

No se reemplazó el alias. Si una publicación posterior exigiera recuperación, Vercel permite devolverlo a ese despliegue. Un rollback del frontend no revierte una base de datos; este candidato no contiene migraciones.
