import { getAdminData, saveAdminData, type AdminStorageData } from './localAdminStore'
import type { AdminRecipe } from '../domain/adminModels'
import { hasAdminReferences } from './adminReferences'
import { validateRecipe } from '../domain/adminValidation'
import type { Recipe } from '../../recipes/domain/Recipe'
import { normalizePantryName } from '../../pantry/domain/pantry'
import { recipeSeed } from '../../recipes/data/recipeSeed'
import { adminSeedId, seedUnitDefinitions } from './adminSeed'
import { inferIngredientCategory } from '../domain/ingredientCategory'
import type { DeleteResult } from './deleteResult'

export function createSeedRecipeOverride(recipe: Recipe, now = new Date()): AdminRecipe {
  const data = getAdminData()
  const existing = data.recipes.find((entry) => entry.id === recipe.id)
  if (existing) return existing
  const record = prepareSeedRecipeOverride(data, recipe, now)
  saveAdminData(data)
  return record
}

export function prepareSeedRecipeOverride(data: AdminStorageData, recipe: Recipe, now = new Date()): AdminRecipe {
  const existing = data.recipes.find((entry) => entry.id === recipe.id)
  if (existing) return existing
  const ensureCategory = (name: string) => {
    const id = adminSeedId('category', name)
    if (!data.categories.some((entry) => entry.id === id)) data.categories.push({ id, name, active: true, isDeleted: false })
    return id
  }
  const ensureUnit = (abbreviation: string) => {
    const definition = seedUnitDefinitions[abbreviation as keyof typeof seedUnitDefinitions] ?? { name: abbreviation, dimension: 'conteo' as const }
    const id = adminSeedId('unit', abbreviation)
    if (!data.units.some((entry) => entry.id === id)) {
      const baseAbbreviation = definition.dimension === 'masa' ? 'g' : definition.dimension === 'volumen' ? 'ml' : 'u'
      const baseUnitId = adminSeedId('unit', baseAbbreviation)
      if (baseAbbreviation !== abbreviation) ensureUnit(baseAbbreviation)
      data.units.push({ id, name: definition.name, abbreviation, dimension: definition.dimension,
        baseUnitId: baseAbbreviation === abbreviation ? undefined : baseUnitId,
        equivalenceMultiplier: abbreviation === 'kg' || abbreviation === 'l' ? 1000 : undefined, active: true, isDeleted: false })
    }
    return id
  }
  const ingredients = recipe.ingredients.map((ingredient) => {
    const unitId = ensureUnit(ingredient.unit)
    const definition = seedUnitDefinitions[ingredient.unit as keyof typeof seedUnitDefinitions] ?? { dimension: 'conteo' as const }
    const baseAbbreviation = definition.dimension === 'masa' ? 'g' : definition.dimension === 'volumen' ? 'ml' : 'u'
    const baseUnitId = ensureUnit(baseAbbreviation)
    const ingredientId = adminSeedId('ingredient', ingredient.name)
    const categoryId = ensureCategory(inferIngredientCategory(ingredient.name) ?? 'Otros')
    if (!data.ingredients.some((entry) => entry.id === ingredientId)) data.ingredients.push({ id: ingredientId, name: ingredient.name, categoryId, baseUnitId, active: true, isDeleted: false })
    return { ingredientId, quantity: ingredient.quantity, unitId }
  })
  const override: AdminRecipe = {
    id: recipe.id, title: recipe.name, author: 'CocinAPP', description: recipe.description,
    category: recipe.mealShifts?.[0] ?? recipe.mealShift ?? recipe.category, mealShift: recipe.mealShifts?.[0] ?? recipe.mealShift ?? recipe.category, mealShifts: recipe.mealShifts?.length ? [...recipe.mealShifts] : [recipe.mealShift ?? recipe.category], minutes: recipe.minutes,
    portions: recipe.portions, difficulty: recipe.difficulty, calories: recipe.calories ?? 0,
    dietaryTags: recipe.dietaryTags ?? [], featured: recipe.featured ?? false, ingredients,
    steps: [...recipe.steps], stepMeta: recipe.stepMeta?.map((entry) => ({
      ...entry,
      ingredientIds: entry.stepIngredients?.flatMap((stepIngredient) => {
        const ingredient = data.ingredients.find((item) => normalizePantryName(item.name) === normalizePantryName(stepIngredient.name))
        return ingredient ? [ingredient.id] : []
      }),
      ingredientQuantities: entry.stepIngredients === undefined ? undefined : Object.fromEntries(entry.stepIngredients.map((item) => [adminSeedId('ingredient', item.name), item.quantity])),
      utensils: entry.utensils ? [...entry.utensils] : undefined,
    })) ?? [],
    status: 'published', active: true, isDeleted: false, symbol: recipe.symbol, color: recipe.color,
    image: recipe.image, imageAlt: recipe.imageAlt,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  }
  data.recipes.push(override)
  return override
}

export type AdminRecipeInput = Omit<AdminRecipe, 'id' | 'active' | 'isDeleted' | 'createdAt' | 'updatedAt'> & { active?: boolean }

export function createRecipe(recipe: AdminRecipeInput, now = new Date()): string {
  const data = getAdminData()
  const validRecipe = validateRecipe({ ...recipe, active: recipe.active ?? true }, data.recipes, data.ingredients, data.units)
  const id = crypto.randomUUID()
  data.recipes.push({ ...validRecipe, id, isDeleted: false, createdAt: now.toISOString(), updatedAt: now.toISOString() })
  saveAdminData(data)
  return id
}

export function updateRecipe(id: string, recipe: AdminRecipeInput, now = new Date()): void {
  const data = getAdminData()
  const seed = recipeSeed.find((entry) => entry.id === id)
  if (seed) prepareSeedRecipeOverride(data, seed, now)
  const index = data.recipes.findIndex((entry) => entry.id === id)
  if (index === -1) throw new Error('La receta ya no está disponible en el catálogo.')
  const previous = data.recipes[index]!
  const validRecipe = validateRecipe({ ...recipe, active: recipe.active ?? previous.active }, data.recipes, data.ingredients, data.units, id)
  data.recipes[index] = { ...validRecipe, id, isDeleted: previous.isDeleted, createdAt: previous.createdAt ?? now.toISOString(), updatedAt: now.toISOString() }
  saveAdminData(data)
}

export function deleteRecipe(id: string): DeleteResult {
  const data = getAdminData()
  const index = data.recipes.findIndex(r => r.id === id)
  if (index === -1) return 'not-found'
  const recipe = data.recipes[index]
  if (recipe.isDeleted) return 'deactivated'
  const deactivated = hasAdminReferences('recipe', id) || recipeSeed.some((seed) => seed.id === id)
  if (deactivated) {
    recipe.isDeleted = true
    recipe.active = false
    recipe.updatedAt = new Date().toISOString()
  } else data.recipes.splice(index, 1)
  saveAdminData(data)
  return deactivated ? 'deactivated' : 'deleted'
}

function ensureManagedRecipe(id: string, now = new Date()): AdminRecipe {
  const existing = getAdminData().recipes.find((recipe) => recipe.id === id)
  if (existing) return existing
  const seeded = recipeSeed.find((recipe) => recipe.id === id)
  if (!seeded) throw new Error('La receta no existe.')
  return createSeedRecipeOverride(seeded, now)
}

export function setRecipeActive(id: string, active: boolean, now = new Date()): void {
  const managed = ensureManagedRecipe(id, now)
  const data = getAdminData()
  const recipe = data.recipes.find((entry) => entry.id === managed.id)
  if (!recipe) return
  recipe.active = active
  recipe.updatedAt = now.toISOString()
  saveAdminData(data)
}

export function setRecipeFeatured(id: string, featured: boolean, now = new Date()): void {
  const managed = ensureManagedRecipe(id, now)
  const data = getAdminData()
  const recipe = data.recipes.find((entry) => entry.id === managed.id)
  if (!recipe) return
  recipe.featured = featured
  recipe.updatedAt = now.toISOString()
  saveAdminData(data)
}

export function duplicateRecipe(id: string, now = new Date()): string {
  const source = ensureManagedRecipe(id, now)
  const { id: _id, isDeleted: _isDeleted, createdAt: _createdAt, updatedAt: _updatedAt, ...copy } = source
  const titles = getAdminData().recipes.map((recipe) => normalizePantryName(recipe.title))
  let title = `Copia de ${source.title}`
  let sequence = 2
  while (titles.includes(normalizePantryName(title))) title = `Copia ${sequence++} de ${source.title}`
  return createRecipe({ ...copy, title, status: 'draft', featured: false, ingredients: source.ingredients.map((entry) => ({ ...entry })), steps: [...source.steps], stepMeta: source.stepMeta?.map((entry) => ({ ...entry })) }, now)
}
