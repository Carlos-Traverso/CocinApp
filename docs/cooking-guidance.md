# Revisión del modo cocina

El catálogo contiene 62 recetas: 22 originales, 20 del lote v4 y 20 argentinas del lote v5. La revisión completa las instrucciones de las originales y las cantidades por paso de v4. Las argentinas ya contaban con metadatos completos; en vitel toné se aclaró cómo servir el limón reservado. Cada receta tiene duración por paso, utensilios y cantidades que, sumadas, coinciden con su lista de ingredientes. Los pasos que continúan una preparación pueden declarar una lista vacía. Los tiempos son estimaciones e incluyen reposos, refrigeración y congelación cuando corresponden.

La pantalla de cocina muestra utensilios de toda la receta, notas de contaminación cruzada y contexto al ajustar porciones. Las cantidades de las listas se ajustan; las cantidades escritas dentro de las instrucciones corresponden a las porciones originales. El temporizador activo se conserva al salir y retomar la sesión. La adopción de recetas en el administrador local conserva las cantidades parciales por paso.

Las indicaciones de temperatura interna se contrastaron con [FoodSafety.gov](https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures). La integridad de los datos no sustituye una prueba de cocina de cada plato.

## Generación y pruebas locales

Desde `frontend/`:

```powershell
npm test
npm run build
node --import jiti/register scripts/build-cooking-guidance-sql.ts
```

La prueba del catálogo recorre las 62 recetas: comprueba duración total, metadatos por paso, utensilios, cantidades, ajuste de porciones y avance de la sesión. `docs/reference/cooking-guidance-baseline.json` conserva el contenido anterior a esta revisión para impedir que el parche SQL sobrescriba ediciones posteriores del administrador. No regenerar ese baseline a partir de las recetas corregidas.

Desde la raíz del proyecto, con PostgreSQL 18 instalado:

```powershell
./backend/supabase/tests/run_cooking_guidance_local.ps1
```

## Aplicación en Supabase

Los seeds históricos v3/v4/v5 se mantienen intactos. Primero deben estar instalados el esquema relacional y los lotes existentes. El parche actualiza las recetas oficiales que cambian y conserva sus identificadores, ingredientes, etiquetas y fotografías. Las sesiones de cocina existentes mantienen su snapshot; una nueva sesión recibe las instrucciones actualizadas.

Después del parche, la repetición se comprueba con v6. Los seeds históricos validan su contenido original y pueden rechazar las recetas ya actualizadas; no deben usarse para restaurar las instrucciones anteriores.

1. Ejecutar [`cooking_guidance_v6_rehearsal.sql`](../backend/supabase/seeds/cooking_guidance_v6_rehearsal.sql) completo en el SQL Editor. Termina con `ROLLBACK`: revisar el resultado `PASS` y la reversión antes de seguir.
2. Ejecutar [`cooking_guidance_v6.sql`](../backend/supabase/seeds/cooking_guidance_v6.sql) completo. Termina con `COMMIT`. Al repetirlo, debe devolver cero actualizaciones.
3. Publicar el frontend para mostrar las mejoras de la pantalla de cocina.

Si falta una receta o el contenido actual difiere tanto del original como del nuevo, todo el lote aborta. Revisar la diferencia antes de aplicar cambios manuales; no eliminar la validación. Si falla una ejecución en el editor, ejecutar `ROLLBACK;` en esa sesión antes de reintentar.

### Diagnóstico de overnight-oats

El diagnóstico remoto confirmó una sola diferencia: `steps[1].duration` de `overnight-oats` tiene `NULL`, mientras la referencia y la propuesta tienen 480 minutos. El parche regenerado acepta esa variante únicamente cuando todos los demás campos y relaciones coinciden exactamente con el original. Mantiene el rechazo para otras duraciones o cualquier otra edición. La aplicación completa el reposo con 480 minutos; el ensayo sigue terminando en `ROLLBACK`.

Para inspeccionar diferencias, ejecutar [`cooking_guidance_v6_diagnostic.sql`](../backend/supabase/tests/cooking_guidance_v6_diagnostic.sql) completo en el SQL Editor y revisar las columnas `campo`, `esperado_original`, `valor_actual` y `valor_propuesto`. El archivo cierra una transacción fallida mediante `ROLLBACK` y después ejecuta únicamente consultas; no modifica recetas ni elimina la protección del parche. Los índices de pasos empiezan en cero: `steps[1].duration` corresponde a la duración del segundo paso.

Compartir el resultado antes de adaptar el parche. No cambiar la referencia original ni aceptar automáticamente el estado remoto sin revisar la diferencia.

La validación local usa datos sintéticos y no demuestra la ejecución en Supabase. La aplicación remota y la publicación del frontend requieren ejecutarse por separado.

## Resultado de la validación

**Local PASS (1 de diciembre de 2026):** 226 pruebas frontend y compilación de producción. PostgreSQL 18 verificó la reversión íntegra del ensayo, el rechazo atómico de una receta ausente/inactiva y de una receta editada, la actualización de 43 recetas, la repetición sin nuevas escrituras y la preservación de una receta privada. Las 62 recetas oficiales terminaron con pasos temporizados, utensilios e ingredientes vinculados. Hubo revisión independiente de la pantalla y del contenido; las advertencias de lint y tamaño del bundle no impidieron la compilación.

**Remoto PASS: ensayo corregido, aplicación definitiva y repetición confirmados por el operador.** La segunda ejecución devolvió «guías actualizadas; recetas privadas y ediciones ajenas preservadas», con **43 revisadas y 0 actualizadas**, confirmando la repetición sin nuevas escrituras. El ensayo termina en `ROLLBACK` y el archivo definitivo termina en `COMMIT`. **Publicación del frontend: pendiente.**

El diagnóstico se validó localmente en PostgreSQL 18: no devuelve diferencias contra la referencia original, identifica una duración alterada sin modificarla y el ensayo completo sigue pasando. Ese caso de prueba no demuestra cuál es la diferencia real en Supabase.

La compatibilidad con el estado remoto confirmado también pasó en PostgreSQL 18: acepta el reposo original con duración `NULL`, lo completa con 480 minutos al aplicar, conserva la reversión y la repetición idempotente y rechaza tanto una duración de 240 minutos como una instrucción modificada junto con la duración vacía.
