# MERYO Store: migración 037 autorizada y aplicada

## Causa exacta

La auditoría ejecutó únicamente consultas de catálogo de sistema dentro de transacciones READ ONLY. Sus resultados son booleanos y conteos: no se exportaron definiciones de producción, políticas, credenciales ni datos comerciales.

- Producción tiene **0** funciones llamadas meryo_store_products: no existe una sobrecarga alternativa ni una firma distinta oculta detrás de los siete parámetros que envía la web.
- La columna meryo_products.categoria y los dos índices de la migración 037 tampoco existen. No hay registro de esa migración en supabase_migrations.schema_migrations.
- Las 17 columnas existentes que necesita el catálogo coinciden en nombre y tipo con el contrato esperado.
- RLS de productos está activo. anon y authenticated no tienen INSERT, UPDATE ni DELETE directos.
- meryo_save_product(bigint,jsonb) existe. El predicado meryo_products_readable coincide con el original de la migración 021.
- meryo_barberia_publicable excluye negocios de prueba, pero no verifica aprobación ni suspensión. El borrador anterior 037 confiaba solo en ese predicado; podía mostrar productos de negocios pendientes, suspendidos o sin verificar.

Evidencia de solo lectura: [comprobación inicial](https://github.com/leonardvictorromerocrespo-create/Barber-pro/actions/runs/49166503542), [compatibilidad de columnas y predicado](https://github.com/leonardvictorromerocrespo-create/Barber-pro/actions/runs/49167053940). No se cambió el esquema ni se recargó la caché de producción. Recargar su caché por sí solo no puede crear la función ausente.

## SQL propuesto

Archivo completo: [037_store_district_catalog.sql](../db/incremental/037_store_district_catalog.sql).

SHA-256 de la versión validada: `5dc1a089126124b4a4b25c2de2b9444dbf9ad13d3c12399b3e4dc9c89d1a7ca7`.

La versión reducida reemplaza el borrador local no aplicado de 037. No incorpora 038 ni cambia el guardado de productos, pedidos, reservas, pagos, notificaciones, Android o IA.

1. Cancela ante un estado parcial, un nombre de índice ocupado, una función existente, permisos inesperados o un predicado de lectura distinto del auditado.
2. Añade categoria text NOT NULL DEFAULT 'otros' a la tabla existente, con cinco valores permitidos. Los productos anteriores aparecen como otros. No convierte ni borra productos.
3. Añade dos índices: productos publicados por fecha/id y distrito normalizado del establecimiento.
4. Ajusta la rama pública del predicado RLS existente para exigir establecimiento activo, verificado y no excluido. Conserva la rama privada de los propietarios y las políticas actuales.
5. Crea una sola función meryo_store_products(text,text,text,text,integer,integer,bigint[]). Reutiliza las mismas tablas y un único catálogo por distrito para barberías y peluquerías. No crea tablas de negocio nuevas.
6. Excluye productos no publicados, archivados, sin stock o con una ruta de imagen ajena/inválida. Valida distrito, filtros, orden, límite y desplazamiento. No usa SQL dinámico.
7. SECURITY DEFINER, STABLE, search_path vacío; EXECUTE únicamente para anon y authenticated, revocado a PUBLIC. No añade permisos de escritura.
8. Registra la versión 202612130037 y emite NOTIFY pgrst, 'reload schema' al confirmar la misma transacción.

NOTIFY pgrst es únicamente la recarga de metadatos de la API; no envía notificaciones a usuarios ni modifica el sistema push.

## Impacto y límites

Las modificaciones son de esquema y del filtro de lectura de Store. No hay UPDATE/DELETE sobre productos ni cambios en su precio, stock, fotos o propietario. No se modifican funciones de guardado, solicitudes de recojo ni sus notificaciones. Una cuenta propietaria conserva su acceso privado a sus productos, incluso si no son públicos.

El DDL y la creación de índices pueden bloquear temporalmente escrituras en las tablas afectadas. La espera de bloqueos está limitada a 3 segundos y cada sentencia a 60 segundos; un error cancela la transacción. Esos límites no garantizan una duración total determinada. Debe aplicarse con tráfico reducido y sin sustituir la comprobación previa de un respaldo reciente.

## Prueba local aislada

PostgreSQL 17 nativo, instancia nueva exclusiva en 127.0.0.1:55448; PostgREST existente en 55449. No se importaron datos ni credenciales remotas. Se restauraron definiciones ya disponibles y se crearon únicamente filas sintéticas locales. Se usaron roles SQL y sesiones/claims sintéticos, no usuarios o sesiones comerciales de Supabase.

[Resultado de las 15 comprobaciones](MERYO-store-local-proof-2026-12-13.json). Script reproducible en esta PC: scripts/test-store-postgres.mjs. Incluye:

- Reproducción HTTP 404/PGRST202 y transición real a HTTP 200 mediante NOTIFY después del commit, conservando los siete parámetros del cliente.
- Ensayo de rollback de la transacción completa y rechazo atómico de una segunda aplicación.
- anon/authenticated, filtros y paginación estable, precios, categorías, entradas inválidas e intento de inyección tratado como texto.
- Separación exacta entre Ate, Ate Vitarte y Miraflores; filtros de vendedor sin escape de distrito o aprobación; barberías y peluquerías en el mismo catálogo.
- Negocios pendientes, rechazados, suspendidos, sin verificar y excluidos; productos privados, archivados, sin stock y con imágenes inválidas.
- Rechazo de INSERT/UPDATE/DELETE directos; RLS público reforzado y conservación del acceso privado del propietario.
- Privilegios de ejecución y search_path; definición de meryo_save_product idéntica antes y después.
- Recuperación conservando todos los valores de los productos.

No se probó un pago, una reserva comercial ni el transporte de notificaciones; no forman parte de este cambio. La instancia local se detiene al terminar la revisión, sin borrar sus archivos ni tocar otros proyectos.

## Recuperación

SQL completo: [rollback de 037](../db/rollback/037_store_district_catalog.sql).

1. Si se hubiera publicado la web, devolver primero el alias al despliegue anterior `dpl_2EWRPfof7CaoK4ZJh7Byiv255dhz`.
2. Comprobar que la versión registrada y la función corresponden exactamente a esta entrega y que no hubo cambios posteriores.
3. Ejecutar el rollback suave: revoca y elimina solo el nuevo endpoint, retira su registro de migración y recarga PostgREST. No usa CASCADE ni borra productos.
4. Conserva categoria, su validación, los índices y el predicado público estricto para no perder valores ni reabrir exposición de negocios no aprobados. El guardado anterior sigue funcionando.
5. Una futura reaplicación detectará ese estado parcial y exigirá un script de reanudación revisado. No se propone borrar una columna con datos para simular una reversión exacta.

## Ejecución autorizada y respaldo

El propietario autorizó aplicar 037 tras comprobar el respaldo existente. La ejecución 49179864544 del sistema habitual descargó la copia cifrada desde Google Drive, comprobó su hash y restauró independientemente 82 tablas y 13 objetos Storage (2026-12-13 23:40 UTC). Incluye PostgreSQL, Auth y Storage; no garantiza recuperación continua.

La ejecución manual 49180556034 aplicó exactamente el SHA-256 revisado. Antes del commit comprobó que productos, establecimientos y la función de guardado permanecieran idénticos. Confirmó RLS activo, una sola firma, permisos de ejecución de anon/authenticated y ausencia de escritura directa. La API pública devolvió cinco productos reales. El mecanismo temporal de escritura se retiró después de aplicarlo; el workflow conserva únicamente comprobaciones manuales de lectura.