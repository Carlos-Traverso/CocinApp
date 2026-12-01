param(
  [string]$PostgresBin = 'C:/Program Files/PostgreSQL/18/bin',
  [switch]$Argentina
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$seedDirectory = Join-Path $repoRoot 'backend/supabase/seeds'
$fixturePath = Join-Path $PSScriptRoot 'fixtures/recipe_admin_schema_local.sql'
$baseFixturePath = Join-Path $PSScriptRoot 'fixtures/relational_backfill_local.sql'
$permissionFixturePath = Join-Path $PSScriptRoot 'fixtures/relational_permissions_local.sql'
$pantryFixturePath = Join-Path $PSScriptRoot 'fixtures/shopping_transfer_pantry_local.sql'
$auditFixturePath = Join-Path $PSScriptRoot 'fixtures/catalog_admin_local.sql'
$renamePath = Join-Path $repoRoot 'backend/supabase/migrations/202611010009_rename_tables_spanish.sql'
$discoveryPath = Join-Path $repoRoot 'backend/supabase/migrations/202611010004_recipe_discovery_rpcs.sql'
$recipeReadPath = Join-Path $repoRoot 'backend/supabase/migrations/202611010010_recipe_read_contract.sql'
$batchFilename = if ($Argentina) { 'recipe_expansion_argentina_v5' } else { 'recipe_expansion_v4' }
$batchKey = $batchFilename.Replace('_', '-')
$collisionTitle = if ($Argentina) { 'Locro criollo' } else { 'Porridge de quinoa y manzana' }
$rehearsalPath = Join-Path $seedDirectory "${batchFilename}_rehearsal.sql"
$applyPath = Join-Path $seedDirectory "$batchFilename.sql"
$v4Path = Join-Path $seedDirectory 'recipe_expansion_v4.sql'

$requiredFiles = @($baseFixturePath, $permissionFixturePath, $pantryFixturePath, $auditFixturePath, $fixturePath, $renamePath, $rehearsalPath, $applyPath)
if ($Argentina) { $requiredFiles += @($discoveryPath, $recipeReadPath, $v4Path) }
foreach ($path in $requiredFiles) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Required local fixture/seed file is missing: $path" }
}

$initdb = Join-Path $PostgresBin 'initdb.exe'
$pgCtl = Join-Path $PostgresBin 'pg_ctl.exe'
$psql = Join-Path $PostgresBin 'psql.exe'
foreach ($path in @($initdb, $pgCtl, $psql)) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "PostgreSQL 18 executable is missing: $path" }
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port
$listener.Stop()
$taskTemp = Join-Path $env:TEMP ('cocinapp-recipe-expansion-' + [guid]::NewGuid().ToString('N'))
$cluster = Join-Path $taskTemp 'data'
New-Item -ItemType Directory -Path $taskTemp | Out-Null
$savedPgEnvironment = @{}
foreach ($entry in [System.Environment]::GetEnvironmentVariables().GetEnumerator()) {
  if ($entry.Key.ToString().StartsWith('PG', [System.StringComparison]::OrdinalIgnoreCase)) {
    $savedPgEnvironment[$entry.Key.ToString()] = $entry.Value
    [System.Environment]::SetEnvironmentVariable($entry.Key.ToString(), $null, 'Process')
  }
}
[System.Environment]::SetEnvironmentVariable('PGCLIENTENCODING', 'UTF8', 'Process')

function Invoke-LocalPsql {
  param([string[]]$Arguments, [switch]$ExpectFailure)
  # Windows PowerShell wraps native stderr (including NOTICE) in error records.
  # SQL success is determined by psql's exit code and ON_ERROR_STOP instead.
  $previousErrorAction = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $output = & $psql @Arguments 2>&1
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorAction
  }
  $message = ($output | Out-String).Trim()
  if ($ExpectFailure) {
    if ($code -eq 0) { throw "Expected local SQL to fail, but it succeeded. Output: $message" }
    return $message
  }
  if ($code -ne 0) { throw "Local PostgreSQL command failed (exit $code): $message" }
  return $message
}

function Invoke-File([string]$Path) {
  Invoke-LocalPsql -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $Path) | Out-Null
}

function Get-Snapshot {
  $query = @'
select concat_ws('|',
  (select count(*) from public.categorias),
  (select count(*) from public.unidades),
  (select count(*) from public.ingredientes),
  (select count(*) from public.etiquetas_dieteticas),
  (select count(*) from public.recetas),
  (select count(*) from public.turnos_comida_receta),
  (select count(*) from public.etiquetas_dieteticas_receta),
  (select count(*) from public.ingredientes_receta),
  (select count(*) from public.pasos_receta),
  (select count(*) from public.ingredientes_paso_receta),
  (select count(*) from public.estado_escritura_receta_admin),
  (select count(*) from public.registro_auditoria));
'@
  Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', $query)
}

function Assert-Scalar([string]$Query, [string]$Expected, [string]$Message) {
  $actual = Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', $Query)
  if ($actual.Trim() -ne $Expected) { throw "$Message Expected '$Expected', got '$($actual.Trim())'." }
}

try {
  Write-Output "Initializing temporary PostgreSQL 18 cluster on 127.0.0.1:$port"
  & $initdb -D $cluster -U postgres --auth=trust --encoding=UTF8 --no-locale --no-sync | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Temporary PostgreSQL 18 cluster initialization failed.' }
  & $pgCtl -D $cluster -l (Join-Path $taskTemp 'server.log') -o "-h 127.0.0.1 -p $port" -w start
  if ($LASTEXITCODE -ne 0) { throw 'Temporary PostgreSQL cluster failed to start on localhost.' }
  Write-Output 'Installing synthetic legacy/Auth helpers and recipe schema fixture.'

  Invoke-File $baseFixturePath
  Invoke-File $permissionFixturePath
  Invoke-File $pantryFixturePath
  Invoke-File $auditFixturePath
  Invoke-File $fixturePath
  if ($Argentina) { Invoke-File $discoveryPath }
  Write-Output 'Applying final Spanish table-name migration.'
  Invoke-File $renamePath
  if ($Argentina) { Invoke-File $recipeReadPath }

  # Synthetic pre-existing catalog records exercise preservation without production data.
  $sentinelPath = Join-Path $taskTemp 'sentinel.sql'
  @'
insert into public.categorias(id, name, normalized_name) values ('11111111-1111-4111-8111-111111111111','Sentinel category','sentinel category');
insert into public.unidades(id,name,abbreviation,dimension) values ('22222222-2222-4222-8222-222222222222','Sentinel unit','sentinel-u','count');
insert into public.ingredientes(id,name,normalized_name,category_id,base_unit_id) values ('33333333-3333-4333-8333-333333333333','Sentinel ingredient','sentinel ingredient','11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');
insert into public.recetas(id,recipe_source,title,author,description,category_label,total_minutes,portions,difficulty,publication_status)
values ('44444444-4444-4444-8444-444444444444','official','Sentinel recipe','Local fixture','preserve me','Sentinel',5,1,'easy','published');
-- A partial existing catalog forces name/key resolution to preserve master rows.
insert into public.categorias(id,name,normalized_name) values ('66666666-6666-4666-8666-666666666666','Granos y legumbres','granos y legumbres');
insert into public.unidades(id,name,normalized_name,abbreviation,dimension) values ('77777777-7777-4777-8777-777777777777','Gramo','gramo','g','mass');
insert into public.ingredientes(id,name,normalized_name,category_id,base_unit_id) values ('88888888-8888-4888-8888-888888888888','quinoa','quinoa','66666666-6666-4666-8666-666666666666','77777777-7777-4777-8777-777777777777');
insert into public.etiquetas_dieteticas(tag_key,label,description) values
 ('gluten-free','Gluten free localized',''),('vegetarian','Vegetarian localized',''),('vegan','Vegan localized',''),('lactose-free','Lactose free localized',''),('nut-free','Nut free localized','');
'@ | Set-Content -LiteralPath $sentinelPath -Encoding utf8
  Invoke-File $sentinelPath
  if ($Argentina) {
    Write-Output 'Installing the previous expansion so the Argentine seed reuses its existing references.'
    Invoke-File $v4Path
  }
  $sentinelBefore = Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', "select concat_ws('|', id, title, description, version, active, is_deleted) from public.recetas where id='44444444-4444-4444-8444-444444444444'")
  $initial = Get-Snapshot

  Write-Output 'Running rollback rehearsal.'
  Invoke-File $rehearsalPath
  $afterRehearsal = Get-Snapshot
  if ($afterRehearsal.Trim() -ne $initial.Trim()) { throw "Rehearsal changed persisted row counts. Before=$initial After=$afterRehearsal" }

  # Inject a title collision from the new lot; its failed apply must leave all rows untouched.
  $conflictPath = Join-Path $taskTemp 'collision.sql'
  @"
insert into public.recetas(id,recipe_source,title,author,description,category_label,total_minutes,portions,difficulty,publication_status)
values ('55555555-5555-4555-8555-555555555555','official','$collisionTitle','Collision fixture','','Desayuno',1,1,'easy','published');
"@ | Set-Content -LiteralPath $conflictPath -Encoding utf8
  Invoke-File $conflictPath
  $withConflict = Get-Snapshot
  $failure = Invoke-LocalPsql -ExpectFailure -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $applyPath)
  if ($failure -notmatch 'Colisi.n de id/legacy_id/t.tulo') { throw "The apply failed for an unexpected reason: $failure" }
  Write-Output 'Verified expected collision failure; checking rollback before clean apply.'
  $afterConflict = Get-Snapshot
  if ($afterConflict.Trim() -ne $withConflict.Trim()) { throw "Failed collision apply changed rows. Before=$withConflict After=$afterConflict" }
  Invoke-LocalPsql -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-c', "delete from public.recetas where id='55555555-5555-4555-8555-555555555555'") | Out-Null

  Invoke-File $applyPath
  Write-Output 'Permanent apply succeeded; checking replay idempotence.'
  $batchRecipes = "select r.* from public.recetas r join public.registro_auditoria a on (a.details->>'entity_id')::uuid=r.id and a.action='catalog.recipe_saved' and a.details->>'source'='$batchKey'"
  Assert-Scalar -Query "with batch as ($batchRecipes) select count(*) from batch where recipe_source='official' and owner_user_id is null and publication_status='published' and active and not is_deleted and image_path='/assets/recipes/'||legacy_id||'.webp' and nullif(trim(image_alt),'') is not null" -Expected '20' -Message 'Permanent seed did not create exactly 20 published recipes with images.'
  Assert-Scalar -Query "with batch as ($batchRecipes) select count(*) from batch r where exists(select 1 from public.ingredientes_receta i where i.recipe_id=r.id) and exists(select 1 from public.pasos_receta s where s.recipe_id=r.id) and exists(select 1 from public.turnos_comida_receta t where t.recipe_id=r.id)" -Expected '20' -Message 'One or more recipes are missing ingredients, steps, or meal shifts.'
  $afterApply = Get-Snapshot
  Invoke-File $applyPath
  if ($Argentina) { Invoke-File $v4Path }
  $afterReplay = Get-Snapshot
  if ($afterReplay.Trim() -ne $afterApply.Trim()) { throw "Second apply was not idempotent. First=$afterApply Replay=$afterReplay" }
  $sentinelAfter = Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', "select concat_ws('|', id, title, description, version, active, is_deleted) from public.recetas where id='44444444-4444-4444-8444-444444444444'")
  if ($sentinelAfter.Trim() -ne $sentinelBefore.Trim()) { throw "Pre-existing sentinel recipe was modified. Before=$sentinelBefore After=$sentinelAfter" }

  if ($Argentina) {
    $cookingPath = Join-Path $taskTemp 'argentina_cooking.sql'
    @'
begin;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',true);
select set_config('testing.argentina_slugs',string_agg(r.legacy_id,','),true)
from public.recetas r join public.registro_auditoria a on (a.details->>'entity_id')::uuid=r.id
  and a.action='catalog.recipe_saved' and a.details->>'source'='recipe-expansion-argentina-v5';
set local role authenticated;
do $$
declare slug text; recipe jsonb; snapshot jsonb; recipe_ingredient jsonb;
  session_id uuid; session_version bigint; step_index integer; finished_recipe_id uuid;
begin
  foreach slug in array string_to_array(current_setting('testing.argentina_slugs'),',') loop
    recipe := public.get_my_recipe_detail(p_legacy_id=>slug)->'recipe';
    if recipe is null or recipe->>'image_path' is distinct from '/assets/recipes/'||slug||'.webp' then
      raise exception 'Recipe % unavailable by its frontend slug or missing its image.',slug;
    end if;
    session_id := gen_random_uuid();
    select s.recipe_snapshot,s.version into snapshot,session_version
      from public.start_my_cooking_session(session_id,(recipe->>'id')::uuid,2) s;
    if jsonb_array_length(snapshot->'steps') is distinct from jsonb_array_length(recipe->'steps')
      or coalesce(jsonb_array_length(snapshot->'steps'),0)=0
      or coalesce(jsonb_array_length(snapshot->'ingredients'),0)=0
      or exists(select 1 from jsonb_array_elements(snapshot->'steps') step
        where coalesce((step->>'durationMinutes')::integer,0)<=0 or coalesce(jsonb_array_length(step->'utensils'),0)=0) then
      raise exception 'Recipe % has incomplete cooking instructions.',slug;
    end if;
    for recipe_ingredient in select value from jsonb_array_elements(snapshot->'ingredients') loop
      if not exists(select 1 from jsonb_array_elements(snapshot->'steps') step
        cross join lateral jsonb_array_elements(step->'stepIngredients') linked
        where linked->>'ingredientId'=recipe_ingredient->>'ingredientId'
          and linked->>'unitId'=recipe_ingredient->>'unitId'
          and (linked->>'quantity')::numeric between 0.0001 and (recipe_ingredient->>'quantity')::numeric) then
        raise exception 'Recipe % has an ingredient without a valid step quantity: %.',slug,recipe_ingredient->>'name';
      end if;
    end loop;
    select s.version into session_version
      from public.update_my_cooking_session(session_id,session_version,'timer_start',0) s;
    if public.get_my_cooking_session(session_id)->'steps'->0->>'timer_state' is distinct from 'running' then
      raise exception 'Recipe % could not start the timer.',slug;
    end if;
    for step_index in 0..jsonb_array_length(snapshot->'steps')-1 loop
      select s.version into session_version
        from public.update_my_cooking_session(session_id,session_version,'complete',step_index) s;
    end loop;
    select e.recipe_id into finished_recipe_id from public.finish_my_cooking_session(session_id,session_version,false) e;
    if finished_recipe_id is distinct from (recipe->>'id')::uuid then
      raise exception 'Recipe % could not finish cooking.',slug;
    end if;
  end loop;
end;
$$;
rollback;
'@ | Set-Content -LiteralPath $cookingPath -Encoding utf8
    Invoke-File $cookingPath
    Write-Output 'PASS: authenticated detail by slug, cooking snapshots, timers, step completion and finishing verified for all 20 Argentine recipes.'
  }

  Write-Output 'PASS: localhost PostgreSQL 18 rehearsal rolled back all rows; title collision failed without partial writes; permanent seed created 20 complete recipes; replay preserved counts; pre-existing sentinel recipe unchanged.'
  Write-Output "Counts: rehearsal=$initial; applied=$afterApply; replay=$afterReplay"
} finally {
  if (Test-Path -LiteralPath $cluster) {
    & $pgCtl -D $cluster -m immediate -w stop 2>$null
  }
  if (Test-Path -LiteralPath $taskTemp) {
    $resolvedTempRoot = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd('\') + '\'
    $resolvedTaskTemp = [System.IO.Path]::GetFullPath($taskTemp)
    $expectedPrefix = $resolvedTempRoot + 'cocinapp-recipe-expansion-'
    if ($resolvedTaskTemp.StartsWith($expectedPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
      Remove-Item -LiteralPath $resolvedTaskTemp -Recurse -Force
    } else {
      Write-Warning "Leaving unexpected temporary directory untouched: $resolvedTaskTemp"
    }
  }
  foreach ($key in @($savedPgEnvironment.Keys)) { [System.Environment]::SetEnvironmentVariable($key, [string]$savedPgEnvironment[$key], 'Process') }
}
