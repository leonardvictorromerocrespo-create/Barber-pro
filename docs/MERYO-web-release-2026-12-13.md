# MERYO Web: revisión del candidato de publicación

Este candidato reúne los cambios visuales aprobados de meryo-web-redesign sobre main, sin incorporar archivos, dependencias ni paneles de Android/capacitor-app. Conserva los endpoints existentes de reservas, autenticación, pagos y notificaciones. Ahora incluye una propuesta de migración 037 de Store, validada localmente, autorizada y aplicada; no incluye cambios del backend de IA.

## Correcciones y validación

- Portada y perfiles web aprobados, Plus Jakarta Sans local, degradado animado y ajustes móviles.
- Datos sintéticos y agenda de muestra solo en DEV. Vite rechaza módulos de datos/clientes locales en el paquete de producción; prueba adicional del artefacto comprueba marcadores sintéticos y patrones de credenciales privadas.
- Marketplace existente accesible desde Explorar productos; selector web de distrito reutilizado.
- TurnFinder, InspirationGallery y promociones de cada catálogo conectados desde la portada. El asistente abre su pantalla, pero no realiza consultas ni activa OpenAI.
- Preview admite únicamente lecturas públicas de Supabase. El cliente bloquea operaciones de escritura, RPC no autorizados, registro y autenticación; Google OAuth también queda deshabilitado en Preview. Este bloqueo solo se activa mediante VITE_MERYO_READ_ONLY_PREVIEW=true, sin afectar el comportamiento de producción.
- 40 pruebas de API, operaciones, marketplace, TurnFinder y protección de Preview pasan.
- Samsung A16/Chrome real, mediante USB: navegación de ambos catálogos, selección de servicio/profesional, fecha/hora y revisión. Continuar visible y habilitado. Capturas físicas conservadas en el checkout de trabajo. Se usaron exclusivamente datos locales para estas selecciones; no se enviaron solicitudes finales.

## Bloqueo Store resuelto

La migración 037 exacta fue autorizada y aplicada tras descargar y restaurar la copia independiente de Google Drive: ejecución de respaldo 49179864544, aplicación manual 49180556034. La consulta pública devuelve cinco productos reales. Ambos catálogos responden sin datos simulados: una barbería y ninguna peluquería publicada actualmente. No se crearon establecimientos para rellenar el catálogo vacío. Productos, establecimientos y función de guardado conservaron sus valores; RLS y ausencia de escrituras directas se verificaron antes del commit.
La prueba de catálogo general también conserva una discrepancia previa de main: tests/catalog.test.mjs exige Ate, mientras DISTRITOS contiene Ate Vitarte. No se cambió la lista de distritos dentro de esta entrega.

## Recuperación

Producción anterior: dpl_2EWRPfof7CaoK4ZJh7Byiv255dhz, READY, URL inmutable https://barber-hdecaxz31-leonardvictorromerocrespo-creates-projects.vercel.app. Alias existente: https://barber-pro-phi-taupe.vercel.app.

No se reemplazó el alias. Si una publicación posterior exigiera recuperación, Vercel permite devolverlo a ese despliegue. Un rollback del frontend no revierte la base de datos; usar el procedimiento específico db/rollback/037_store_district_catalog.sql después de recuperar el frontend si fuera necesario.
