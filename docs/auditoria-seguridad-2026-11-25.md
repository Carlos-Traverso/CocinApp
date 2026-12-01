# Auditoría de seguridad de CocinAPP

25 de noviembre de 2026 · Preparación para el uso con datos reales

## Dictamen

CocinAPP está desplegada en Vercel con HTTPS. **La apertura a usuarios reales debe quedar pendiente** hasta verificar el aislamiento de datos en Supabase, reforzar la gestión de cuentas administrativas, corregir los encabezados de producción y comprobar la restauración de cuentas y datos. La prioridad más alta es confirmar el parche que limita el acceso de administradores a recetas privadas. Su instalación se comprobó en el ensayo local documentado y sigue sin confirmación en Supabase.

El análisis cubrió el código de `CocinAPP` en `main` y el despliegue de Vercel asociado al mismo commit, `299cd46`. La revisión incluyó autenticación, perfiles, administración, políticas de datos, persistencia en el navegador, configuración del hosting y dependencias. La evidencia remota corresponde a Vercel y a respuestas HTTP públicas. La configuración de Supabase, las sesiones reales y el contenido de la base remota quedaron pendientes. [Despliegue revisado](https://vercel.com/carli-projects/cocin-app/4dKkzCcQmBmX8JoLUxTmctuHGn)

## Prioridad alta antes de abrir el registro

### 1. Verificar el aislamiento de recetas y datos privados en Supabase

**Estado. Parche en el repositorio, instalación remota pendiente de verificar.** Las políticas incluidas en el corte anterior permitían que un administrador accediera a las recetas privadas ajenas y a sus detalles. La migración `202611200003_isolate_private_recipes.sql` restringe ese acceso y cuenta con una prueba local de regresión. El registro del corte permanente de Supabase certifica la conversión de tablas y precede al parche. [Políticas del corte](../backend/supabase/backfill/cutover_apply.sql#L571) · [Parche de aislamiento](../backend/supabase/migrations/202611200003_isolate_private_recipes.sql) · [Prueba de regresión](../backend/supabase/tests/private_recipe_access.stage.sql#L32) · [Estado de integración](../backend/supabase/CURRENT_STATUS.md#L3)

**Cierre.** Contrastar el estado de las migraciones, las políticas de seguridad por fila (RLS) y los permisos efectivos de la API. Si falta el parche, aplicar la migración correspondiente mediante el procedimiento de despliegue. Con dos cuentas de prueba y una administradora, verificar que el propietario conserva el acceso, que terceros y administradores carecen de acceso a recetas privadas ajenas y que perfil, despensa, planificación, compras e historial quedan aislados según los permisos previstos. Incluir cuentas anónimas, bloqueadas y degradadas de rol en la validación. Evitar repetir el corte permanente. [Lista de seguridad de Supabase](https://supabase.com/docs/guides/security/production-checklist)

### 2. Exigir segundo factor en las operaciones administrativas

**Estado. Confirmado en código.** La función `admin-users` comprueba la sesión y el rol, pero el código actual no exige segundo factor. Una migración retiró el requisito en la base de datos. La toma de una cuenta administrativa con una contraseña comprometida bastaría para realizar las acciones que permite ese rol. [Control de rol en Edge](../backend/supabase/functions/admin-users/index.ts#L92) · [Migración que retiró MFA](../backend/supabase/migrations/202610170004_remove_mfa_admin_requirement.sql#L3)

**Cierre.** Incorporar el enrolamiento y la recuperación de segundo factor. Exigir `aal2` en la función Edge y en las funciones SQL expuestas que ejecutan operaciones administrativas sensibles. Validar que las sesiones de un factor quedan rechazadas y que una sesión de dos factores sigue sujeta al rol y al estado de la cuenta. [MFA y niveles de autenticación en Supabase](https://supabase.com/docs/guides/auth/auth-mfa)

### 3. Cambiar el alta administrativa a invitaciones verificadas

**Estado. Confirmado en código.** La función acepta una contraseña elegida por quien da de alta al usuario y marca el correo como confirmado. El cambio de contraseña posterior es voluntario. El operador conoce así una credencial utilizable por el titular y el alta puede quedar confirmada antes de verificar el control de su correo. [Alta en la función Edge](../backend/supabase/functions/admin-users/index.ts#L107) · [Formulario administrativo](../frontend/src/features/admin/ui/UsersTab.tsx#L167)

**Cierre.** Usar invitaciones de un solo uso para que el titular verifique el correo y elija su propia contraseña. Revisar las cuentas reales que se hayan creado con el mecanismo anterior y exigir el restablecimiento a través del correo verificado cuando corresponda. Probar aceptación, vencimiento y reenvío. [Configuración de Auth para producción](https://supabase.com/docs/guides/security/production-checklist)

### 4. Hacer efectivos los encabezados de seguridad de Vercel

**Estado. Confirmado en producción.** Las respuestas GET de `/` y `/login` devolvieron `200` y HSTS. La entrada por HTTP redirigió con `308` a HTTPS. En las dos respuestas HTML revisadas estuvieron ausentes `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` y `Referrer-Policy`. El `vercel.json` de la raíz define esos encabezados y el de `frontend/` solo define una reescritura. La CSP de la raíz, además, limita el embebido, los objetos y la URL base, y deja sin definir los orígenes permitidos para scripts y conexiones. [Sitio publicado](https://cocin-app-tau.vercel.app/) · [Configuración raíz](../vercel.json) · [Configuración de frontend](../frontend/vercel.json)

**Cierre.** Verificar el directorio raíz efectivo del proyecto en Vercel y aplicar los encabezados desde la configuración que consume el build. Definir una CSP con los orígenes mínimos necesarios para scripts, imágenes, estilos y conexiones, incluido Supabase. Validar la política en modo de informe antes de activarla y comprobar los encabezados sobre la portada, acceso, recuperación y rutas internas. La protección contra embebido debe llegar en la respuesta publicada. [Encabezados en Vercel](https://vercel.com/docs/headers) · [Lista de producción de Vercel](https://vercel.com/docs/production-checklist)

### 5. Probar que se pueden recuperar datos y cuentas

**Estado. Respaldo parcial documentado.** La copia registrada cubre el esquema `public` y se verificó su archivo. La restauración y la recuperación de Auth siguen pendientes. Una pérdida o cambio accidental podría dejar las cuentas inaccesibles incluso si se recuperan las tablas de aplicación. [Estado del respaldo](../backend/supabase/CURRENT_STATUS.md#L4) · [Procedimiento de respaldo](../backend/supabase/operations/BACKUP.md)

**Cierre.** Identificar qué cubre el respaldo disponible y ensayar la restauración en un entorno separado. Verificar que funcionan el inicio de sesión y la relación entre las cuentas y sus datos. Documentar acceso a respaldos, retención, pérdida máxima de datos aceptable y tiempo de recuperación. [Respaldos de Supabase](https://supabase.com/docs/guides/platform/backups)

## Otros hallazgos y comprobaciones

| Prioridad | Evidencia e impacto | Criterio de cierre |
| --- | --- | --- |
| Media | El perfil heredado copia datos personales a `localStorage` cuando está deshabilitado el perfil relacional. La copia puede incluir fecha de nacimiento, peso y altura y persistir tras cerrar sesión. El flujo relacional evita esa copia completa, aunque el registro local de sesión conserva nombre y correo. [Repositorio de perfiles](../frontend/src/features/profile/data/ProfileRepository.ts#L148) · [Persistencia de sesión](../frontend/src/features/auth/data/localAuthStore.ts#L119) | Comprobar el flujo relacional publicado, minimizar los datos personales guardados en el navegador y limpiar copias heredadas tras preservar los datos que deban migrarse. Verificar el estado después de cerrar sesión y cambiar de cuenta. |
| Media | Los límites de inactividad de la aplicación se aplican en el navegador. La confirmación de correo, los destinos de recuperación, los límites de intentos y la duración de sesión en Supabase siguen pendientes de corroborar. [Temporizador del cliente](../frontend/src/features/auth/data/sessionTimeout.ts) · [Sesiones de Supabase](https://supabase.com/docs/guides/auth/sessions) | Revisar los controles del servidor y probar recuperación, cambio de contraseña y cierre de sesión. Confirmar el requisito de contraseña actual en Auth y validar con el frontend cualquier cambio de reautenticación o límite de sesiones. [Seguridad de contraseñas de Supabase](https://supabase.com/docs/guides/auth/password-security) |
| Media | Vercel lista los ocho flags relacionales para producción. Los valores efectivos del build y el valor de `COCINAPP_RELATIONAL_PROFILES` en Edge siguen pendientes de verificar. Las variables de conexión de Vercel también aparecen asignadas a previews, cuyo proyecto de destino no se determinó. [Estado de la función Edge](../backend/supabase/CURRENT_STATUS.md#L7) · [Configuración del cliente](../frontend/src/shared/data/supabaseClient.ts) | Verificar cada flujo relacional publicado y la versión y configuración de `admin-users`. Confirmar que previews y pruebas usan un entorno separado con datos ficticios. |
| Media | `admin-users` devuelve algunos mensajes internos al cliente, importa el SDK remoto por versión mayor y, en algunos flujos, registra la auditoría después de la modificación. Si ese registro falla, el cambio puede persistir. [Función administrativa](../backend/supabase/functions/admin-users/index.ts) | Usar mensajes públicos controlados y registros privados sin credenciales, fijar la versión del SDK y garantizar que las acciones sensibles tengan un registro durable, incluso ante un fallo parcial. |
| Media | En las superficies revisadas falta un aviso de privacidad y un procedimiento operativo de retención y eliminación de datos. El perfil admite fecha de nacimiento, medidas y preferencias alimentarias. [Modelo de perfil](../backend/supabase/migrations/202610300002_add_relational_domain_tables.sql#L24) | Publicar un aviso acorde a los datos que realmente se recopilan. Habilitar un canal para solicitudes de acceso, rectificación y eliminación. Definir y probar el proceso para datos activos y respaldos. |
| Baja | El adaptador demo guarda contraseñas en texto claro en el navegador. El build productivo exige autenticación de Supabase. [Almacén de demo](../frontend/src/features/auth/data/localAuthStore.ts#L49) · [Regla de producción](../frontend/src/features/auth/domain/security.ts#L4) | Retirar la persistencia de contraseñas del demo, usar datos ficticios y revisar si hubo reutilización de contraseñas reales. |

La corrección de noviembre que vincula las pantallas privadas a la identidad ya forma parte del código publicado. Queda probar el cambio de usuario en dos pestañas. El escaneo de comprobantes actual es una demostración con datos de muestra, oculta en el flujo conectado a Supabase. La implementación revisada carece de procesamiento remoto de la imagen. [Guarda de rutas](../frontend/src/app/AuthGuards.tsx#L15) · [Pantalla de despensa](../frontend/src/pages/PantryPage.tsx) · [Escáner de muestra](../frontend/src/features/pantry/data/mockReceiptScanner.ts)

## Comprobaciones realizadas

| Comprobación | Resultado |
| --- | --- |
| Pruebas locales de frontend, incluidos contratos de Auth y administración | 217 aprobadas, 0 fallos. |
| Build de producción local | Correcto. |
| `npm audit` del frontend | 0 avisos reportados por npm en el lockfile revisado. La importación remota de la función Edge queda fuera de este resultado. |
| Hosting | Producción en `299cd46`, dominio verificado en Vercel, HTTPS y HSTS presentes y encabezados del hallazgo 4 ausentes en las dos rutas revisadas. |
| Ensayo SQL | El estado del repositorio documenta un PASS local en PostgreSQL del 24 de noviembre, incluido aislamiento de recetas. Se tomó como evidencia previa del repositorio. [Estado de integración](../backend/supabase/CURRENT_STATUS.md#L10) |
| Supabase remoto | Pendientes las políticas efectivas, la configuración de Auth y Edge, las pruebas con cuentas de prueba y la restauración. |

Para autorizar el uso con datos reales, cerrar los cinco puntos de prioridad alta y registrar la validación con cuentas de prueba, los encabezados publicados y el resultado de la restauración. Esta entrega deja documentados los hallazgos y sus correcciones. Las comprobaciones remotas fueron de solo lectura.
