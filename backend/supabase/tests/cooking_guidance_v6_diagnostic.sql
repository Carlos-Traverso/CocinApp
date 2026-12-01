-- Generated diagnostic: SELECT only; no recipe changes.
-- Close the failed rehearsal transaction, if the editor kept it open.
rollback;
with cg_source as (
  select value->>'slug' slug,value->'before' old_content,value->'after' new_content
  from jsonb_array_elements('[{"slug":"overnight-oats","before":{"title":"Avena nocturna con manzana","description":"Avena fresca preparada con anticipación.","minutes":10,"portions":1,"ingredients":[{"name":"avena","quantity":60,"unit":"g"},{"name":"leche","quantity":180,"unit":"ml"},{"name":"manzana","quantity":1,"unit":"u"}],"steps":[{"instruction":"Mezclá la avena con la leche.","duration":null,"utensils":[],"temperature":null,"tip":"Usá un recipiente con tapa.","warning":null,"special":null,"ingredients":[]},{"instruction":"Refrigerá la preparación.","duration":480,"utensils":[],"temperature":null,"tip":"Dejala reposar durante la noche.","warning":null,"special":null,"ingredients":[]},{"instruction":"Sumá la manzana antes de servir.","duration":null,"utensils":[],"temperature":null,"tip":null,"warning":null,"special":null,"ingredients":[]}]},"after":{"title":"Avena nocturna con manzana","description":"Avena y manzana hidratadas en leche durante la noche, listas para un desayuno fresco.","minutes":490,"portions":1,"ingredients":[{"name":"avena","quantity":60,"unit":"g"},{"name":"leche","quantity":180,"unit":"ml"},{"name":"manzana","quantity":1,"unit":"u"}],"steps":[{"instruction":"Colocá la avena y la leche en un recipiente con tapa. Mezclá bien para humedecer todos los copos.","duration":3,"utensils":["Frasco o recipiente con tapa","Cuchara"],"temperature":null,"tip":"Usá un recipiente limpio y suficientemente grande para mezclar.","warning":null,"special":null,"ingredients":[{"position":1,"quantity":60},{"position":2,"quantity":180}]},{"instruction":"Tapá y refrigerá durante al menos 8 horas (480 minutos), hasta que la avena absorba la leche y quede tierna. Mantené el recipiente refrigerado.","duration":480,"utensils":["Heladera"],"temperature":"Refrigeración","tip":null,"warning":"No dejes la mezcla toda la noche a temperatura ambiente; debe permanecer refrigerada.","special":null,"ingredients":[]},{"instruction":"Lavá la manzana, quitá el centro y rallala o cortala en cubos pequeños. Mezclala con la avena fría y serví.","duration":7,"utensils":["Tabla","Cuchillo o rallador","Cuchara"],"temperature":null,"tip":"Agregá la manzana al servir para conservar mejor su textura.","warning":null,"special":null,"ingredients":[{"position":3,"quantity":1}]}]}}]'::jsonb)
), cg_targets as (
select r.id, s.*, jsonb_build_object(
  'title',r.title,'description',r.description,'minutes',r.total_minutes,'portions',r.portions,
  'ingredients',coalesce((select jsonb_agg(jsonb_build_object('name',i.normalized_name,'quantity',ri.quantity,'unit',u.abbreviation) order by ri.position)
    from public.ingredientes_receta ri join public.ingredientes i on i.id=ri.ingredient_id join public.unidades u on u.id=ri.unit_id where ri.recipe_id=r.id),'[]'::jsonb),
  'steps',coalesce((select jsonb_agg(jsonb_build_object(
    'instruction',p.instruction,'duration',p.duration_minutes,'utensils',p.utensils,
    'temperature',p.temperature,'tip',p.tip,'warning',p.warning,'special',p.special_instructions,
    'ingredients',coalesce((select jsonb_agg(jsonb_build_object('position',ri.position,'quantity',coalesce(l.quantity_override,ri.quantity)) order by ri.position)
      from public.ingredientes_paso_receta l join public.ingredientes_receta ri on ri.id=l.recipe_ingredient_id where l.step_id=p.id),'[]'::jsonb)
    ) order by p.position) from public.pasos_receta p where p.recipe_id=r.id),'[]'::jsonb)
) actual_content
from cg_source s join public.recetas r on r.legacy_id=s.slug
where r.recipe_source='official' and r.owner_user_id is null and r.active and not r.is_deleted and r.publication_status='published'
), fields as (
  select t.slug,k.key campo,t.old_content->k.key original,t.actual_content->k.key actual,t.new_content->k.key propuesto
  from cg_targets t cross join lateral jsonb_object_keys(t.old_content || t.actual_content || t.new_content) k(key)
  where k.key<>'steps'
  union all
  select t.slug,'steps['||n.idx||'].'||k.key,
    t.old_content->'steps'->n.idx->k.key,t.actual_content->'steps'->n.idx->k.key,t.new_content->'steps'->n.idx->k.key
  from cg_targets t
  cross join lateral generate_series(0,greatest(jsonb_array_length(t.old_content->'steps'),jsonb_array_length(t.actual_content->'steps'),jsonb_array_length(t.new_content->'steps'))-1) n(idx)
  cross join lateral jsonb_object_keys(coalesce(t.old_content->'steps'->n.idx,'{}'::jsonb) || coalesce(t.actual_content->'steps'->n.idx,'{}'::jsonb) || coalesce(t.new_content->'steps'->n.idx,'{}'::jsonb)) k(key)
)
select slug receta,campo,original esperado_original,actual valor_actual,propuesto valor_propuesto
from fields where original is distinct from actual
union all
select s.slug,'estado','"receta oficial activa y publicada"'::jsonb,null::jsonb,null::jsonb
from cg_source s where not exists(select 1 from cg_targets t where t.slug=s.slug)
order by receta,campo;
