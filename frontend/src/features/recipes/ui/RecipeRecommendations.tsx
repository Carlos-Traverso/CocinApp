import { ArrowRight, Clock3, PackageCheck, Sparkles, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { PantryItem } from '../../pantry/domain/pantry'
import { getIngredientAvailability, recipeMealShifts } from '../domain/recipeRules'
import type { RecipeRecommendationSection, RecipeRecommendations } from '../domain/recipeRecommendations'
import type { Recipe } from '../domain/Recipe'
import type { AdminUnit } from '../../admin/domain/adminModels'
import { RecipeImage } from './RecipeImage'

const sectionContent = {
  'recipe-featured': { eyebrow: 'SELECCIÓN COCINAPP', title: 'Recetas destacadas', description: 'Selecciones destacadas desde la administración de CocinAPP.' },
  'recipe-pantry-ready': { eyebrow: 'APROVECHÁ TU STOCK', title: 'Con lo que ya tenés', description: 'Opciones que podés preparar con el stock disponible.' },
  'recipe-history-based': { eyebrow: 'HECHO A TU MEDIDA', title: 'Según lo que cocinaste', description: 'Sugerencias relacionadas con tus últimas preparaciones.' },
  'recipe-recook': { eyebrow: 'OTRA VEZ, POR FAVOR', title: 'Volvé a cocinar', description: 'Tus preparaciones recientes, a un toque de distancia.' },
  'recipe-favorites': { eyebrow: 'TU COLECCIÓN', title: 'Tus favoritas', description: 'Las recetas que marcaste para tener siempre a mano.' },
  'recipe-quick': { eyebrow: 'POCO TIEMPO, MUCHO SABOR', title: 'Listas en 20 minutos', description: 'Preparaciones simples para los días con poco tiempo.' },
} as const satisfies Record<RecipeRecommendationSection['id'], { eyebrow: string; title: string; description: string }>

const countryRecipes = [
  { code: 'ar', name: 'Argentina', recipeIds: ['empanadas-saltenas', 'locro-criollo', 'humita-en-olla', 'alfajores-maicena'] },
  { code: 'it', name: 'Italia', recipeIds: ['tomato-risotto', 'caprese-sandwich', 'spinach-potato-frittata', 'pumpkin-pasta'] },
  { code: 'fr', name: 'Francia', recipeIds: ['banana-rice-crepes', 'vegetable-omelette'] },
  { code: 'gb', name: 'Reino Unido', recipeIds: ['cheese-scones'] },
] as const

function RecommendationArtwork({ recipe, size }: { recipe: Recipe; size: 'hero' | 'mini' }) {
  return <RecipeImage className={`recipe-artwork recipe-artwork-${size}`} loading={size === 'hero' ? 'eager' : 'lazy'} recipe={recipe} />
}

function DietaryInfo({ recipe }: { recipe: Recipe }) {
  return <div className="recipe-dietary-info">
    <span className="recipe-dietary-tags">{recipe.dietaryTags?.length ? recipe.dietaryTags.join(' · ') : 'Sin etiquetas dietéticas declaradas'}</span>
    <span className="recipe-recommendation-ingredients"><strong>Ingredientes:</strong> {recipe.ingredients.map((ingredient) => ingredient.name).join(' · ')}</span>
  </div>
}

function RecommendationRail({ section }: { section: RecipeRecommendationSection }) {
  const content = sectionContent[section.id]
  return <section aria-labelledby={`${section.id}-title`} className="recipe-rail" id={section.id}>
    <div className="recipe-rail-heading"><div><p className="eyebrow">{content.eyebrow}</p><h2 id={`${section.id}-title`}>{content.title}</h2><p>{content.description}</p></div><Link className="recipe-rail-catalog-link" to="/recipes#recipe-catalog">Ver catálogo <ArrowRight aria-hidden="true" size={15} /></Link></div>
    <RecommendationCards recipes={section.recipes} />
  </section>
}

function RecommendationCards({ recipes }: { recipes: Recipe[] }) {
  return <div className="recipe-rail-items">{recipes.map((recipe) => <Link className="recipe-mini-card" key={recipe.id} to={`/recipes/${recipe.id}`}>
    <RecommendationArtwork recipe={recipe} size="mini" />
    <span className="recipe-mini-primary">
      <span className="recipe-category">{recipeMealShifts(recipe).join(' · ')}</span>
      <strong>{recipe.name}</strong>
      <small><Clock3 aria-hidden="true" size={13} /> {recipe.minutes} min · {recipe.difficulty}</small>
    </span>
    <DietaryInfo recipe={recipe} />
    <ArrowRight aria-hidden="true" className="recipe-mini-arrow" size={17} />
  </Link>)}</div>
}

function RecipesByCountry({ recipes }: { recipes: Recipe[] }) {
  const [selectedCode, setSelectedCode] = useState<(typeof countryRecipes)[number]['code']>('ar')
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const countries = countryRecipes.map(({ code, name, recipeIds }) => ({
    code, name, recipes: recipeIds.flatMap((id) => recipesById.get(id) ?? []),
  })).filter((country) => country.recipes.length > 0)
  const selected = countries.find(({ code }) => code === selectedCode) ?? countries[0]
  if (!selected) return null

  return <section aria-labelledby="recipes-by-country-title" className="recipe-rail recipe-country-section">
    <div aria-hidden="true" className="recipe-country-backdrop">
      {countryRecipes.map(({ code }) => <span className="recipe-country-flag" data-country={code} key={code} />)}
    </div>
    <div className="recipe-rail-heading">
      <div>
        <h2 id="recipes-by-country-title">Comidas por países</h2>
        <p>Elegí un país para explorar recetas inspiradas en su cocina.</p>
      </div>
    </div>
    <div aria-label="Elegí un país" className="recipe-country-options" role="group">
      {countries.map(({ code, name }) => <button aria-pressed={selected.code === code} className="button button-quiet" key={code} onClick={() => setSelectedCode(code)} type="button">
        <span aria-hidden="true" className="recipe-country-flag" data-country={code} />
        {name}
      </button>)}
    </div>
    <p className="sr-only" role="status">Recetas de {selected.name}: {selected.recipes.length}</p>
    <RecommendationCards recipes={selected.recipes} />
  </section>
}

function isPersonalSection({ id }: RecipeRecommendationSection) {
  return id === 'recipe-recook' || id === 'recipe-favorites'
}

export function PersonalRecipeRecommendations({ recommendations }: { recommendations: RecipeRecommendations }) {
  const rails = recommendations.sections
    .filter((section) => isPersonalSection(section) && section.recipes.length > 0)
    .map((section) => <RecommendationRail key={section.id} section={section} />)

  if (rails.length === 0) return null

  const layout = rails.length > 1 ? ' recipe-personal-grid' : ''
  return <div className={`dashboard-personal-recommendations${layout}`}>{rails}</div>
}

export function RecipeRecommendationsView({ recommendations, recipes, pantry, today = new Date(), units }: { recommendations: RecipeRecommendations; recipes: Recipe[]; pantry: PantryItem[]; today?: Date; units?: AdminUnit[] }) {
  const hero = recommendations.hero
  const sections = recommendations.sections.filter((section) => !isPersonalSection(section) && section.recipes.length > 0)
  if (!hero && sections.length === 0) return <RecipesByCountry recipes={recipes} />

  const heroAvailability = hero ? getIngredientAvailability(hero, pantry, today, units) : null
  const discoverySections = sections.filter(({ id }) => id !== 'recipe-quick')
  const quickSection = sections.find(({ id }) => id === 'recipe-quick')

  return <section aria-labelledby="recommendations-title" className="dashboard-recommendations">
    <header className="recipes-intro">
      <div><p className="eyebrow">TU PRÓXIMA COMIDA EMPIEZA ACÁ</p><h2 id="recommendations-title">¿Qué cocinamos hoy?</h2><p>Ideas pensadas para tu tiempo, tu despensa y lo que ya disfrutaste.</p></div>
    </header>
    {hero && <section className="recipe-hero pink" aria-labelledby="recipe-hero-title">
      <div className="recipe-hero-copy recipe-hero-intro">
        <p className="recipe-hero-kicker"><Sparkles aria-hidden="true" size={16} /> Recomendación para vos</p>
      </div>
      <RecommendationArtwork recipe={hero} size="hero" />
      <div className="recipe-hero-copy recipe-hero-details">
        <h2 id="recipe-hero-title">{hero.name}</h2>
        <p>{hero.description}</p>
        <div className="recipe-hero-meta">
          <span><Clock3 aria-hidden="true" size={16} />{hero.minutes} min</span>
          <span><UsersRound aria-hidden="true" size={16} />{hero.portions} porciones</span>
          <span>{hero.difficulty}</span>
        </div>
        <DietaryInfo recipe={hero} />
        <div className="recipe-hero-actions">
          <Link className="button button-dark" to={`/recipes/${hero.id}`}>Ver receta <ArrowRight aria-hidden="true" size={17} /></Link>
          {heroAvailability && <span className={heroAvailability.missing.length === 0 ? 'ready' : ''}>
            <PackageCheck aria-hidden="true" size={17} />
            {heroAvailability.missing.length === 0 ? 'Tenés todo para cocinarla' : `Te faltan ${heroAvailability.missing.length} ingredientes`}
          </span>}
        </div>
      </div>
    </section>}
    {discoverySections.map((section) => <RecommendationRail key={section.id} section={section} />)}
    <RecipesByCountry recipes={recipes} />
    {quickSection && <RecommendationRail section={quickSection} />}
  </section>
}
