param(
  [string]$PostgresBin = 'C:/Program Files/PostgreSQL/18/bin'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$seedDirectory = Join-Path $repoRoot 'backend/supabase/seeds'
$baselinePath = Join-Path $repoRoot 'docs/reference/cooking-guidance-baseline.json'
$rehearsalPath = Join-Path $seedDirectory 'cooking_guidance_v6_rehearsal.sql'
$applyPath = Join-Path $seedDirectory 'cooking_guidance_v6.sql'
$fixturePaths = @(
  (Join-Path $PSScriptRoot 'fixtures/relational_backfill_local.sql'),
  (Join-Path $PSScriptRoot 'fixtures/relational_permissions_local.sql'),
  (Join-Path $PSScriptRoot 'fixtures/shopping_transfer_pantry_local.sql'),
  (Join-Path $PSScriptRoot 'fixtures/catalog_admin_local.sql'),
  (Join-Path $PSScriptRoot 'fixtures/recipe_admin_schema_local.sql'),
  (Join-Path $repoRoot 'backend/supabase/migrations/202611010009_rename_tables_spanish.sql')
)

foreach ($path in @($baselinePath, $rehearsalPath, $applyPath) + $fixturePaths) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Required baseline, fixture, or generated seed is missing: $path" }
}
$initdb = Join-Path $PostgresBin 'initdb.exe'
$pgCtl = Join-Path $PostgresBin 'pg_ctl.exe'
$psql = Join-Path $PostgresBin 'psql.exe'
foreach ($path in @($initdb, $pgCtl, $psql)) {
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "PostgreSQL 18 executable is missing: $path" }
}

function Quote-Sql([string]$Value) { return "'" + $Value.Replace("'", "''") + "'" }
function Nullable-Sql($Value) { if ($null -eq $Value -or [string]$Value -eq '') { return 'NULL' }; return Quote-Sql ([string]$Value) }
function Number-Sql($Value) { return ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0}', [decimal]$Value)) }
function Normalize-Name([string]$Value) {
  $formD = $Value.Normalize([Text.NormalizationForm]::FormD)
  $plain = [regex]::Replace($formD, '\p{Mn}', '')
  return [regex]::Replace($plain.Trim(), '\s+', ' ').ToLowerInvariant()
}
function Stable-Id([string]$Key) {
  $bytes = [Security.Cryptography.MD5]::HashData([Text.Encoding]::UTF8.GetBytes($Key))
  return ([guid]::new($bytes)).ToString()
}
function Text-ArraySql($Values) {
  $items = @($Values | Where-Object { $null -ne $_ -and [string]$_ -ne '' } | ForEach-Object { Quote-Sql ([string]$_) })
  if ($items.Count -eq 0) { return "'{}'::text[]" }
  return 'ARRAY[' + ($items -join ',') + ']::text[]'
}

$baseline = @(Get-Content -LiteralPath $baselinePath -Raw -Encoding utf8 | ConvertFrom-Json)
if ($baseline.Count -ne 62) { throw "Expected 62 recipes in the immutable baseline; found $($baseline.Count)." }
$seedText = Get-Content -LiteralPath $applyPath -Raw -Encoding utf8
$payloadMatch = [regex]::Match($seedText, "from jsonb_array_elements\('(?<payload>.*?)'::jsonb\)", [Text.RegularExpressions.RegexOptions]::Singleline)
if (-not $payloadMatch.Success) { throw 'Could not read the generated seed target list.' }
$seedTargets = @($payloadMatch.Groups['payload'].Value.Replace("''", "'") | ConvertFrom-Json)
if ($seedTargets.Count -eq 0) { throw 'The generated seed has no recipe changes to apply.' }
$conflictSlug = [string]$seedTargets[0].slug
$conflictRecipe = $baseline | Where-Object { $_.id -eq $conflictSlug } | Select-Object -First 1
if ($null -eq $conflictRecipe) { throw "The generated seed references a recipe absent from the baseline: $conflictSlug" }

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port
$listener.Stop()
$taskTemp = Join-Path $env:TEMP ('cocinapp-cooking-guidance-' + [guid]::NewGuid().ToString('N'))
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
  $previousErrorAction = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $output = & $psql @Arguments 2>&1
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $previousErrorAction }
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
function Invoke-Query([string]$Query) {
  return Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', $Query)
}
function Get-Snapshot {
  $query = @'
select concat_ws('|',
  (select count(*) from public.recetas),
  (select count(*) from public.pasos_receta),
  (select count(*) from public.ingredientes_receta),
  (select count(*) from public.ingredientes_paso_receta),
  (select count(*) from public.registro_auditoria),
  (select md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by x.id),'')) from public.recetas x),
  (select md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by x.id),'')) from public.pasos_receta x),
  (select md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by x.id),'')) from public.ingredientes_receta x),
  (select md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by x.step_id,x.recipe_ingredient_id),'')) from public.ingredientes_paso_receta x),
  (select md5(coalesce(string_agg(to_jsonb(x)::text,E'\n' order by x.id),'')) from public.registro_auditoria x));
'@
  return Invoke-Query $query
}

try {
  Write-Output "Initializing isolated PostgreSQL 18 cluster on 127.0.0.1:$port"
  & $initdb -D $cluster -U postgres --auth=trust --encoding=UTF8 --no-locale --no-sync | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Temporary PostgreSQL 18 cluster initialization failed.' }
  & $pgCtl -D $cluster -l (Join-Path $taskTemp 'server.log') -o "-h 127.0.0.1 -p $port" -w start
  if ($LASTEXITCODE -ne 0) { throw 'Temporary PostgreSQL cluster failed to start on localhost.' }

  foreach ($path in $fixturePaths) { Invoke-File $path }

  $fixtureSql = [System.Collections.Generic.List[string]]::new()
  $categoryId = Stable-Id 'cooking-guidance-fixture:category'
  $fixtureSql.Add("insert into public.categorias(id,name,normalized_name) values ('$categoryId','Synthetic cooking fixture','synthetic cooking fixture');")

  $units = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
  foreach ($recipe in $baseline) {
    foreach ($ingredient in $recipe.ingredients) { $units[[string]$ingredient.unit] = [string]$ingredient.unit }
  }
  $unitIds = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
  foreach ($abbreviation in @($units.Keys | Sort-Object)) {
    $dimension = switch ($abbreviation) { 'g' { 'mass' } 'ml' { 'volume' } 'u' { 'count' } default { throw "Unexpected baseline unit: $abbreviation" } }
    $unitId = Stable-Id "cooking-guidance-fixture:unit:$abbreviation"
    $unitIds[$abbreviation] = $unitId
    $fixtureSql.Add("insert into public.unidades(id,name,normalized_name,abbreviation,dimension) values ('$unitId',$(Quote-Sql $abbreviation),$(Quote-Sql $abbreviation),'$abbreviation','$dimension');")
  }

  $ingredientMap = [System.Collections.Generic.Dictionary[string,object]]::new([StringComparer]::Ordinal)
  foreach ($recipe in $baseline) {
    foreach ($ingredient in $recipe.ingredients) {
      $normalized = Normalize-Name ([string]$ingredient.name)
      $key = "$normalized|$($ingredient.unit)"
      if (-not $ingredientMap.ContainsKey($key)) {
        $ingredientMap[$key] = [pscustomobject]@{ id = (Stable-Id "cooking-guidance-fixture:ingredient:$normalized|$($ingredient.unit)"); name = [string]$ingredient.name; normalized = $normalized; unit = [string]$ingredient.unit }
      }
    }
  }
  $ingredientIds = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
  foreach ($key in @($ingredientMap.Keys | Sort-Object)) {
    $ingredient = $ingredientMap[$key]
    $ingredientIds[$key] = $ingredient.id
    $fixtureSql.Add("insert into public.ingredientes(id,name,normalized_name,category_id,base_unit_id) values ('$($ingredient.id)',$(Quote-Sql $ingredient.name),$(Quote-Sql $ingredient.normalized),'$categoryId','$($unitIds[$ingredient.unit])');")
  }

  foreach ($recipe in $baseline) {
    $recipeId = Stable-Id "cooking-guidance-fixture:recipe:$($recipe.id)"
    $fixtureSql.Add("insert into public.recetas(id,legacy_id,recipe_source,title,author,description,category_label,total_minutes,portions,difficulty,publication_status) values ('$recipeId',$(Quote-Sql $recipe.id),'official',$(Quote-Sql $recipe.name),'Synthetic fixture',$(Quote-Sql $recipe.description),'Synthetic',$(Number-Sql $recipe.minutes),$(Number-Sql $recipe.portions),'easy','published');")
    for ($ingredientIndex = 0; $ingredientIndex -lt $recipe.ingredients.Count; $ingredientIndex++) {
      $ingredient = $recipe.ingredients[$ingredientIndex]
      $key = "$(Normalize-Name ([string]$ingredient.name))|$($ingredient.unit)"
      $recipeIngredientId = Stable-Id "cooking-guidance-fixture:recipe-ingredient:$($recipe.id):$($ingredientIndex + 1)"
      $fixtureSql.Add("insert into public.ingredientes_receta(id,recipe_id,ingredient_id,quantity,unit_id,position) values ('$recipeIngredientId','$recipeId','$($ingredientIds[$key])',$(Number-Sql $ingredient.quantity),'$($unitIds[$ingredient.unit])',$($ingredientIndex + 1));")
    }
    for ($stepIndex = 0; $stepIndex -lt $recipe.steps.Count; $stepIndex++) {
      $stepId = Stable-Id "cooking-guidance-fixture:recipe-step:$($recipe.id):$($stepIndex + 1)"
      $meta = if ($recipe.stepMeta -and $stepIndex -lt $recipe.stepMeta.Count) { $recipe.stepMeta[$stepIndex] } else { $null }
      $duration = if ($null -ne $meta.durationMinutes) { Number-Sql $meta.durationMinutes } elseif ($null -ne $meta.minutes) { Number-Sql $meta.minutes } else { 'NULL' }
      $temperature = if ($null -ne $meta.temperature) { Nullable-Sql $meta.temperature } else { 'NULL' }
      $tip = if ($null -ne $meta.tip) { Nullable-Sql $meta.tip } else { 'NULL' }
      $warning = if ($null -ne $meta.warning) { Nullable-Sql $meta.warning } else { 'NULL' }
      $special = if ($null -ne $meta.specialInstructions) { Nullable-Sql $meta.specialInstructions } else { 'NULL' }
      $utensils = Text-ArraySql $meta.utensils
      $fixtureSql.Add("insert into public.pasos_receta(id,recipe_id,position,instruction,duration_minutes,utensils,temperature,tip,warning,special_instructions) values ('$stepId','$recipeId',$($stepIndex + 1),$(Quote-Sql ([string]$recipe.steps[$stepIndex])),$duration,$utensils,$temperature,$tip,$warning,$special);")
      $stepIngredients = if ($null -ne $meta -and $meta.stepIngredients) { @($meta.stepIngredients) } else { @() }
      foreach ($stepIngredient in $stepIngredients) {
        $normalized = Normalize-Name ([string]$stepIngredient.name)
        $unit = [string]$stepIngredient.unit
        $position = -1
        for ($ingredientIndex = 0; $ingredientIndex -lt $recipe.ingredients.Count; $ingredientIndex++) {
          $candidate = $recipe.ingredients[$ingredientIndex]
          if ((Normalize-Name ([string]$candidate.name)) -eq $normalized -and [string]$candidate.unit -eq $unit) { $position = $ingredientIndex + 1; break }
        }
        if ($position -lt 1) { throw "Step ingredient doesn't resolve to its recipe ingredient: $($recipe.id) / $($stepIngredient.name)" }
        $recipeIngredientId = Stable-Id "cooking-guidance-fixture:recipe-ingredient:$($recipe.id):$position"
        $fixtureSql.Add("insert into public.ingredientes_paso_receta(step_id,recipe_ingredient_id,quantity_override) values ('$stepId','$recipeIngredientId',$(Number-Sql $stepIngredient.quantity));")
      }
    }
  }

  $privateId = Stable-Id 'cooking-guidance-fixture:private-recipe'
  $fixtureSql.Add("insert into public.recetas(id,owner_user_id,recipe_source,title,author,description,category_label,total_minutes,portions,difficulty,publication_status) values ('$privateId','11111111-1111-1111-1111-111111111111','user','Private fixture recipe','User','Keep unchanged','Private',5,1,'easy','published');")
  $fixturePath = Join-Path $taskTemp 'baseline_catalog.sql'
  $fixtureSql -join "`n" | Set-Content -LiteralPath $fixturePath -Encoding utf8
  Invoke-File $fixturePath

  $expectedJson = ConvertTo-Json -InputObject @($seedTargets | ForEach-Object { @{ slug = $_.slug; expected = $_.before } }) -Depth 100 -Compress
  $expectedSql = Quote-Sql $expectedJson
  $canonicalCheck = @"
with src as (select value->>'slug' slug,value->'expected' expected from jsonb_array_elements($expectedSql::jsonb)), actual as (
  select s.slug,s.expected,jsonb_build_object(
    'title',r.title,'description',r.description,'minutes',r.total_minutes,'portions',r.portions,
    'ingredients',coalesce((select jsonb_agg(jsonb_build_object('name',i.normalized_name,'quantity',ri.quantity,'unit',u.abbreviation) order by ri.position)
      from public.ingredientes_receta ri join public.ingredientes i on i.id=ri.ingredient_id join public.unidades u on u.id=ri.unit_id where ri.recipe_id=r.id),'[]'::jsonb),
    'steps',coalesce((select jsonb_agg(jsonb_build_object('instruction',p.instruction,'duration',p.duration_minutes,'utensils',p.utensils,
      'temperature',p.temperature,'tip',p.tip,'warning',p.warning,'special',p.special_instructions,
      'ingredients',coalesce((select jsonb_agg(jsonb_build_object('position',ri.position,'quantity',coalesce(l.quantity_override,ri.quantity)) order by ri.position)
        from public.ingredientes_paso_receta l join public.ingredientes_receta ri on ri.id=l.recipe_ingredient_id where l.step_id=p.id),'[]'::jsonb))
      order by p.position) from public.pasos_receta p where p.recipe_id=r.id),'[]'::jsonb)) content
  from src s join public.recetas r on r.legacy_id=s.slug
)
select concat_ws(': ',a.slug,k.key, a.expected->k.key, a.content->k.key)
from actual a cross join lateral jsonb_object_keys(a.expected) k(key)
where a.expected->k.key is distinct from a.content->k.key order by a.slug,k.key;
"@
  $canonicalPath = Join-Path $taskTemp 'canonical_compare.sql'
  $canonicalCheck | Set-Content -LiteralPath $canonicalPath -Encoding utf8
  $canonicalMismatch = Invoke-LocalPsql -Arguments @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-f', $canonicalPath)
  if ($canonicalMismatch.Trim()) { throw "Synthetic baseline doesn't match generated old content: $canonicalMismatch" }

  $diagnosticPath = Join-Path $PSScriptRoot 'cooking_guidance_v6_diagnostic.sql'
  $beforeDiagnostic = Get-Snapshot
  $diagnosticArguments = @('-X', '-qAt', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', 'begin;', '-f', $diagnosticPath)
  $baselineDiagnostic = Invoke-LocalPsql -Arguments $diagnosticArguments
  if ($baselineDiagnostic.Trim()) { throw "Diagnostic reported differences on the original baseline: $baselineDiagnostic" }
  Invoke-Query "update public.pasos_receta set duration_minutes=240 where recipe_id=(select id from public.recetas where legacy_id='overnight-oats') and position=2" | Out-Null
  $beforeChangedDiagnostic = Get-Snapshot
  $changedDiagnostic = Invoke-LocalPsql -Arguments $diagnosticArguments
  if ($changedDiagnostic -notmatch 'overnight-oats\|steps\[1\]\.duration\|480\|240\|480') { throw "Diagnostic did not isolate the modified duration: $changedDiagnostic" }
  if ((Get-Snapshot) -ne $beforeChangedDiagnostic) { throw 'Diagnostic modified persisted data.' }
  Invoke-Query "update public.pasos_receta set duration_minutes=480 where recipe_id=(select id from public.recetas where legacy_id='overnight-oats') and position=2" | Out-Null
  if ((Get-Snapshot) -ne $beforeDiagnostic) { throw 'Diagnostic test did not restore the original fixture.' }
  Write-Output 'PASS: read-only diagnostic reports the exact overnight-oats duration difference.'

  $initial = Get-Snapshot
  $privateBefore = Invoke-Query "select concat_ws('|',id,title,version,updated_at) from public.recetas where id='$privateId'"
  Write-Output 'Running rollback rehearsal against the 62-recipe synthetic original catalog.'
  Invoke-File $rehearsalPath
  $afterRehearsal = Get-Snapshot
  if ($afterRehearsal.Trim() -ne $initial.Trim()) { throw "Rehearsal changed catalog rows. Before=$initial After=$afterRehearsal" }

  # Reproduce the exact remote state reported by the operator: only the
  # second overnight-oats step duration is NULL instead of the original 480.
  $oatsStep = "recipe_id=(select id from public.recetas where legacy_id='overnight-oats') and position=2"
  Invoke-Query "update public.pasos_receta set duration_minutes=240 where $oatsStep" | Out-Null
  $beforeOtherDuration = Get-Snapshot
  $otherDurationFailure = Invoke-LocalPsql -ExpectFailure -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $applyPath)
  if ($otherDurationFailure -notmatch 'No se sobrescriben: overnight-oats') { throw "Unexpected duration-conflict result: $otherDurationFailure" }
  if ((Get-Snapshot) -ne $beforeOtherDuration) { throw 'Duration conflict changed persisted rows.' }
  Invoke-Query "update public.pasos_receta set duration_minutes=null,instruction=instruction||' [local conflict]' where $oatsStep" | Out-Null
  $beforeOatsConflict = Get-Snapshot
  $oatsConflictFailure = Invoke-LocalPsql -ExpectFailure -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $applyPath)
  if ($oatsConflictFailure -notmatch 'No se sobrescriben: overnight-oats') { throw "Unexpected oats instruction-conflict result: $oatsConflictFailure" }
  if ((Get-Snapshot) -ne $beforeOatsConflict) { throw 'Oats instruction conflict changed persisted rows.' }
  $oatsOriginal = [string]($baseline | Where-Object { $_.id -eq 'overnight-oats' }).steps[1]
  $restoreOatsPath = Join-Path $taskTemp 'restore_oats_instruction.sql'
  "update public.pasos_receta set instruction=$(Quote-Sql $oatsOriginal) where $oatsStep;" | Set-Content -LiteralPath $restoreOatsPath -Encoding utf8
  Invoke-File $restoreOatsPath
  $beforeNullableOats = Get-Snapshot
  Invoke-File $rehearsalPath
  if ((Get-Snapshot) -ne $beforeNullableOats) { throw 'Nullable oats rehearsal changed persisted rows.' }
  Write-Output 'PASS: exact NULL-duration oats variant accepted; other duration and instruction edits rejected.'

  $availabilitySql = Join-Path $taskTemp 'missing_target.sql'
  "update public.recetas set active=false where legacy_id=$(Quote-Sql $conflictSlug);" | Set-Content -LiteralPath $availabilitySql -Encoding utf8
  Invoke-File $availabilitySql
  $deactivated = Invoke-Query "select count(*)||'|'||coalesce(bool_and(not active)::text,'false') from public.recetas where legacy_id=$(Quote-Sql $conflictSlug)"
  if ($deactivated.Trim() -ne '1|true') { throw "Could not prepare missing-target fixture for '$conflictSlug': $deactivated" }
  $activeTargets = Invoke-Query "select count(*) from public.recetas where legacy_id=$(Quote-Sql $conflictSlug) and recipe_source='official' and owner_user_id is null and active and not is_deleted and publication_status='published'"
  if ($activeTargets.Trim() -ne '0') { throw "Target '$conflictSlug' remained eligible after deactivation: $activeTargets" }
  $beforeMissingTarget = Get-Snapshot
  $missingFailure = Invoke-LocalPsql -ExpectFailure -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $applyPath)
  if ($missingFailure -notmatch 'Faltan recetas oficiales activas') { throw "Missing target failed for an unexpected reason: $missingFailure" }
  if ((Get-Snapshot).Trim() -ne $beforeMissingTarget.Trim()) { throw 'Missing target abort changed data or audit rows.' }
  Invoke-LocalPsql -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-c', "update public.recetas set active=true where legacy_id=$(Quote-Sql $conflictSlug)") | Out-Null

  $conflictStepId = Stable-Id "cooking-guidance-fixture:recipe-step:$($conflictSlug):1"
  $originalInstruction = [string]$conflictRecipe.steps[0]
  $conflictSql = Join-Path $taskTemp 'modified_recipe_conflict.sql'
  "update public.pasos_receta set instruction=$(Quote-Sql ($originalInstruction + ' [local conflict]')) where id='$conflictStepId';" | Set-Content -LiteralPath $conflictSql -Encoding utf8
  Invoke-File $conflictSql
  $beforeConflictApply = Get-Snapshot
  $failure = Invoke-LocalPsql -ExpectFailure -Arguments @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', $applyPath)
  if ($failure -notmatch 'modificadas respecto del cat') { throw "The apply failed for an unexpected reason: $failure" }
  $afterConflict = Get-Snapshot
  if ($afterConflict.Trim() -ne $beforeConflictApply.Trim()) { throw 'Conflict abort partially modified recipe content, versions, or audit rows.' }
  $restoreConflict = Join-Path $taskTemp 'restore_conflict.sql'
  "update public.pasos_receta set instruction=$(Quote-Sql $originalInstruction) where id='$conflictStepId';" | Set-Content -LiteralPath $restoreConflict -Encoding utf8
  Invoke-File $restoreConflict

  Invoke-File $applyPath
  $afterApply = Get-Snapshot
  if ((Invoke-Query "select duration_minutes from public.pasos_receta where $oatsStep").Trim() -ne '480') { throw 'Oats resting time was not restored to 480 minutes.' }
  $changedCount = [int](Invoke-Query "select count(*) from public.recetas where version>1")
  if ($changedCount -ne $seedTargets.Count) { throw "Expected $($seedTargets.Count) changed recipe versions after one apply; found $changedCount." }
  $auditCount = [int](Invoke-Query "select count(*) from public.registro_auditoria where action='catalog.recipe_saved' and details->>'source'='cooking-guidance-v6'")
  if ($auditCount -ne $seedTargets.Count) { throw "Expected $($seedTargets.Count) cooking guidance audit events; found $auditCount." }
  $privateAfter = Invoke-Query "select concat_ws('|',id,title,version,updated_at) from public.recetas where id='$privateId'"
  if ($privateAfter.Trim() -ne $privateBefore.Trim()) { throw 'The unrelated private recipe changed during official catalog update.' }

  $quality = [int](Invoke-Query @'
select count(*) from public.recetas r
where r.recipe_source='official' and r.owner_user_id is null and r.legacy_id like '%'
  and (not exists(select 1 from public.pasos_receta s where s.recipe_id=r.id)
    or exists(select 1 from public.pasos_receta s where s.recipe_id=r.id and (coalesce(s.duration_minutes,0)<=0 or cardinality(s.utensils)=0))
    or exists(select 1 from public.ingredientes_receta i where i.recipe_id=r.id and not exists(
      select 1 from public.ingredientes_paso_receta l join public.pasos_receta s on s.id=l.step_id
      where s.recipe_id=r.id and l.recipe_ingredient_id=i.id)));
'@)
  if ($quality -ne 0) { throw "Cooking guidance completeness check found $quality incomplete official recipes after the update." }

  Invoke-File $applyPath
  $afterReplay = Get-Snapshot
  if ($afterReplay.Trim() -ne $afterApply.Trim()) { throw "Replay changed content, recipe versions, or audit rows. First=$afterApply Replay=$afterReplay" }
  Write-Output "PASS: rehearsal rollback preserved all rows; edited-step conflict aborted atomically; $changedCount recipes updated once; replay was idempotent; private recipe unchanged; all 62 official recipes have timed/tool-guided steps and ingredient links."
  Write-Output "Counts: recipes=$($baseline.Count); changed=$changedCount; snapshot=$afterApply"
} finally {
  if (Test-Path -LiteralPath $cluster) { & $pgCtl -D $cluster -m immediate -w stop 2>$null }
  if (Test-Path -LiteralPath $taskTemp) {
    $resolvedTempRoot = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd('\') + '\'
    $resolvedTaskTemp = [System.IO.Path]::GetFullPath($taskTemp)
    $expectedPrefix = $resolvedTempRoot + 'cocinapp-cooking-guidance-'
    if ($resolvedTaskTemp.StartsWith($expectedPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
      Remove-Item -LiteralPath $resolvedTaskTemp -Recurse -Force
    } else { Write-Warning "Leaving unexpected temporary directory untouched: $resolvedTaskTemp" }
  }
  foreach ($key in @($savedPgEnvironment.Keys)) { [System.Environment]::SetEnvironmentVariable($key, [string]$savedPgEnvironment[$key], 'Process') }
}
