import type { Recipe } from '../features/recipes/domain/Recipe'

export type ArgentineIngredient = [
  name: string,
  quantity: number,
  unit: 'g' | 'ml' | 'u',
  category: string,
]

interface ArgentineStep {
  instruction: string
  durationMinutes: number
  utensils: string[]
  ingredients: [name: string, quantity?: number][]
  temperature?: string
  warning?: string
  tip?: string
}

type ArgentineRecipeDraft = Omit<Recipe, 'minutes' | 'image' | 'ingredients' | 'steps' | 'stepMeta'> & {
  ingredients: ArgentineIngredient[]
  steps: ArgentineStep[]
}

export function argentineRecipe({ ingredients: draftIngredients, steps, ...recipe }: ArgentineRecipeDraft): Recipe {
  const ingredients = draftIngredients.map(([name, quantity, unit, category]) => ({ name, quantity, unit, category }))
  const ingredientByName = new Map(ingredients.map((ingredient) => [ingredient.name, ingredient]))

  return {
    ...recipe,
    minutes: steps.reduce((total, step) => total + step.durationMinutes, 0),
    image: `/assets/recipes/${recipe.id}.webp`,
    ingredients,
    steps: steps.map(({ instruction }) => instruction),
    stepMeta: steps.map(({ instruction: _instruction, ingredients: uses, ...meta }) => ({
      ...meta,
      stepIngredients: uses.map(([name, quantity]) => {
        const ingredient = ingredientByName.get(name)
        if (!ingredient) throw new Error(`Ingrediente ${name} sin declarar en ${recipe.id}.`)
        return { ...ingredient, quantity: quantity ?? ingredient.quantity }
      }),
    })),
  }
}
