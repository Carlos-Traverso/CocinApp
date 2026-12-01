begin;

create function public.admin_list_recipes(p_limit integer default 500, p_offset integer default 0)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid; result jsonb;
begin
  actor := public.lock_my_relational_account();
  if not exists(select 1 from public.roles_usuario ur where ur.user_id = actor and ur.role = 'ADMIN') then
    raise exception 'Se requiere rol ADMIN.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 500 or p_offset is null or p_offset not between 0 and 5000 then
    raise exception 'El límite o desplazamiento no es válido.' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(public.admin_recipe_export(q.id) order by q.id), '[]'::jsonb)
    into result
    from (
      select r.id from public.recetas r
      where r.recipe_source = 'official' and r.owner_user_id is null
      order by r.id offset p_offset limit p_limit
    ) q;
  return result;
end; $$;

revoke all on function public.admin_list_recipes(integer,integer) from public, anon;
grant execute on function public.admin_list_recipes(integer,integer) to authenticated;

commit;
