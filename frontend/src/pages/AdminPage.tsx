import { PageHeader, type HeaderIllustration } from '../components/PageHeader'
import { isRelationalAdminEnabled } from '../shared/data/supabaseClient'
import { recipeRepository } from '../features/recipes/data/recipeData'
import { LoadingScreen } from '../components/LoadingScreen'
import { useEffect, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowRight, BookOpen, Boxes, CircleCheck, FolderTree, Ruler, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminRepository } from '../features/admin/data/AdminRepository'
import { createAdminDashboard } from '../features/admin/domain/adminDashboard'
import { CategoriesTab } from '../features/admin/ui/CategoriesTab'
import { UnitsTab } from '../features/admin/ui/UnitsTab'
import { IngredientsTab } from '../features/admin/ui/IngredientsTab'
import { RecipesTab } from '../features/admin/ui/RecipesTab'
import { UsersTab } from '../features/admin/ui/UsersTab'
import { AdminAuditTab } from '../features/admin/ui/AdminAuditTab'
import { NutritionTab } from '../features/admin/ui/NutritionTab'
import { useNotifications } from '../shared/notifications/NotificationProvider'

export function AdminPage() {
  return (
    <div className="page feature-page">
      <PageHeader artwork="admin" eyebrow="PANEL GENERAL" title="Dashboard" description="Estado general de los catálogos que alimentan CocinAPP." />
      <OverviewTab />
    </div>
  )
}

function AdminSection({ artwork, eyebrow, title, description, children }: { artwork: HeaderIllustration; eyebrow: string; title: string; description: string; children: ReactNode }) {
  return <div className="page feature-page">
    <PageHeader artwork={artwork} eyebrow={eyebrow} title={title} description={description} />
    <section className="pane">{children}</section>
  </div>
}

export function AdminRecipesPage() {
  return <AdminSection artwork="admin-recipes" eyebrow="CONTENIDO OFICIAL" title="Recetas" description="Creá, revisá y publicá las recetas disponibles para cocinar."><RecipesTab /></AdminSection>
}

export function AdminIngredientsPage() {
  return <AdminSection artwork="ingredients" eyebrow="CATÁLOGO MAESTRO" title="Ingredientes" description="Administrá los ingredientes reutilizados por recetas y despensa."><IngredientsTab /></AdminSection>
}

export function AdminCategoriesPage() {
  return <AdminSection artwork="categories" eyebrow="ORGANIZACIÓN" title="Categorías" description="Clasificá los ingredientes sin perder sus relaciones existentes."><CategoriesTab /></AdminSection>
}

export function AdminUnitsPage() {
  return <AdminSection artwork="units" eyebrow="CATÁLOGO MAESTRO" title="Unidades" description="Definí las unidades compatibles con cantidades e ingredientes."><UnitsTab /></AdminSection>
}

export function AdminUsersPage() {
  return <AdminSection artwork="users" eyebrow="ADMINISTRACIÓN" title="Usuarios" description="Administrá las cuentas de usuario de la aplicación."><UsersTab /></AdminSection>
}

export function AdminAuditPage() {
  return <AdminSection artwork="audit" eyebrow="SEGURIDAD" title="Historial administrativo" description="Consultá quién realizó cambios importantes y cuándo."><AdminAuditTab /></AdminSection>
}

export function AdminNutritionPage() {
  return <AdminSection artwork="nutrition" eyebrow="CONFIGURACIÓN" title="Nutrición" description="Ajustá los parámetros usados para estimar necesidades nutricionales."><NutritionTab /></AdminSection>
}

function OverviewTab() {
  const { notify } = useNotifications()
  const [dashboard, setDashboard] = useState<ReturnType<typeof createAdminDashboard> | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let current = true
    const load = isRelationalAdminEnabled
      ? adminRepository.getCatalog().then((catalog) => createAdminDashboard(catalog))
      : Promise.all([adminRepository.getCatalog(), recipeRepository.listKnown(), recipeRepository.list()]).then(([catalog, known, available]) => createAdminDashboard(catalog, known, available))
    void load.then((summary) => { if (current) { setDashboard(summary); setLoadFailed(false) } })
      .catch(() => { if (current) { setLoadFailed(true); void notify({ type: 'error', title: 'No se pudo cargar el resumen', message: 'No se pudo cargar el resumen del catálogo.' }) } })
    return () => { current = false }
  }, [notify, retry])
  if (!dashboard) return loadFailed ? <button className="button button-quiet" onClick={() => { setLoadFailed(false); setRetry((value) => value + 1) }} type="button">Reintentar carga del resumen</button> : <LoadingScreen message="Cargando resumen…" variant="section" />
  const stats = [
    { label: 'Recetas totales', value: dashboard.metrics.total, icon: BookOpen },
    { label: 'Publicadas y activas', value: dashboard.metrics.active, icon: CircleCheck },
    { label: 'Borradores o inactivas', value: dashboard.metrics.inactive, icon: AlertTriangle },
    { label: 'Recetas destacadas', value: dashboard.metrics.featured, icon: Sparkles },
  ]

  return (
    <div className="admin-dashboard">
      <div className="stats">
        {stats.map((stat) => <article className="stat" key={stat.label}><stat.icon aria-hidden="true" size={19} /><small>{stat.label}</small><strong>{stat.value}</strong></article>)}
      </div>
      <div className="admin-dashboard-grid">
        <section className="admin-dashboard-panel">
          <div className="section-header"><div><p className="eyebrow">CATÁLOGOS</p><h2>Contenido disponible</h2></div></div>
          <div className="admin-catalog-links">
            <Link to="/admin/ingredients"><Boxes size={18} /><span><strong>{dashboard.catalog.ingredients}</strong> ingredientes activos</span><ArrowRight size={16} /></Link>
            <Link to="/admin/categories"><FolderTree size={18} /><span><strong>{dashboard.catalog.categories}</strong> categorías activas</span><ArrowRight size={16} /></Link>
            <Link to="/admin/units"><Ruler size={18} /><span><strong>{dashboard.catalog.units}</strong> unidades activas</span><ArrowRight size={16} /></Link>
          </div>
        </section>
        <section className="admin-dashboard-panel">
          <div className="section-header"><div><p className="eyebrow">CALIDAD</p><h2>Alertas de contenido</h2></div></div>
          <ul className="admin-alert-list">
            <li><span>Recetas sin imagen</span><strong>{dashboard.alerts.missingImage}</strong></li>
            <li><span>Recetas incompletas</span><strong>{dashboard.alerts.incomplete}</strong></li>
            <li><span>Borradores pendientes</span><strong>{dashboard.alerts.drafts}</strong></li>
          </ul>
          <Link className="button button-quiet" to="/admin/recipes">Revisar recetas <ArrowRight size={15} /></Link>
        </section>
      </div>
      <section className="admin-dashboard-panel">
        <div className="section-header"><div><p className="eyebrow">ACTIVIDAD</p><h2>Cambios recientes</h2></div></div>
        {dashboard.recent.length > 0 ? <div className="admin-recent-list">{dashboard.recent.map((recipe) => <div key={recipe.id}><span><strong>{recipe.title}</strong><small>{recipe.status === 'published' ? 'Publicada' : 'Borrador'}</small></span><time dateTime={recipe.updatedAt ?? recipe.createdAt}>{new Date(recipe.updatedAt ?? recipe.createdAt ?? '').toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>)}</div> : <p className="empty">Los cambios que realices en recetas aparecerán acá.</p>}
      </section>
    </div>
  )
}

