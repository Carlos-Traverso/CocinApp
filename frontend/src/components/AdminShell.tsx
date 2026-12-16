import { BookOpen, Boxes, FolderTree, History, LayoutDashboard, LogOut, Menu, Ruler, ShieldCheck, UsersRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { authRepository, useAuth } from '../features/auth/data/AuthRepository'
import { availableAdminNavigation, getAdminNavigationItem, type AdminNavigationKey } from '../features/admin/ui/adminNavigation'
import { BrandLogo } from './BrandLogo'
import { useNotifications } from '../shared/notifications/NotificationProvider'
import '../features/admin/ui/AdminLayout.css'

const icons = {
  dashboard: LayoutDashboard,
  recipes: BookOpen,
  ingredients: Boxes,
  categories: FolderTree,
  units: Ruler,
  users: UsersRound,
  audit: History,
  nutrition: ShieldCheck,
} satisfies Record<AdminNavigationKey, typeof LayoutDashboard>

export function AdminShell() {
  const { session } = useAuth()
  const { notify } = useNotifications()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)
  const currentSection = getAdminNavigationItem(location.pathname)

  function closeDrawer() {
    setDrawerOpen(false)
    requestAnimationFrame(() => menuButtonRef.current?.focus())
  }

  useEffect(() => {
    if (!drawerOpen) return
    firstLinkRef.current?.focus()
    const desktop = window.matchMedia('(min-width: 851px)')
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeDrawer()
    }
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setDrawerOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [drawerOpen])

  async function logout() {
    setLoggingOut(true)
    try { await authRepository.logout(); navigate('/', { replace: true }) }
    catch { void notify({ type: 'error', title: 'No se pudo cerrar la sesión', message: 'Intentá de nuevo.' }) }
    finally { setLoggingOut(false) }
  }

  return <div className={`app-shell admin-shell${drawerOpen ? ' drawer-open' : ''}`}>
    <button aria-label="Cerrar menú de administración" className="admin-drawer-overlay" onClick={closeDrawer} tabIndex={-1} type="button" />
    <aside aria-label="Administración" className="sidebar admin-sidebar" id="admin-navigation">
      <div className="admin-sidebar-head">
        <NavLink className="wordmark" ref={firstLinkRef} to="/admin" aria-label="CocinAPP, administración" onClick={() => { if (drawerOpen) closeDrawer() }}><BrandLogo /></NavLink>
        <button aria-label="Cerrar menú" className="admin-drawer-close" onClick={closeDrawer} type="button"><X aria-hidden="true" size={20} /></button>
      </div>
      <p className="sidebar-label">ADMINISTRACIÓN</p>
      <nav aria-label="Navegación de administración" className="primary-nav">
        {availableAdminNavigation.map((item) => {
          const Icon = icons[item.key]
          return <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} end={item.end} key={item.path} onClick={() => { if (drawerOpen) closeDrawer() }} to={item.path}>
            <Icon size={19} aria-hidden="true" /><span>{item.label}</span>
          </NavLink>
        })}
      </nav>
      <div className="admin-sidebar-footer">
        <div className="admin-identity">
          <span className="avatar" aria-hidden="true"><ShieldCheck size={18} /></span>
          <span><strong>{session?.name || 'Administrador'}</strong><small>{session?.email || 'Cuenta local de demostración'}</small></span>
        </div>
        <button className="sidebar-logout" disabled={loggingOut} onClick={() => void logout()} type="button"><LogOut size={18} aria-hidden="true" /><span>{loggingOut ? 'Cerrando…' : 'Cerrar sesión'}</span></button>
      </div>
    </aside>
    <main className="main-content admin-main-content" data-page-background={currentSection?.key ?? 'admin'} inert={drawerOpen}>
      <header className="admin-topbar">
        <button aria-controls="admin-navigation" aria-expanded={drawerOpen} aria-label="Abrir menú de administración" className="admin-menu-button" onClick={() => setDrawerOpen(true)} ref={menuButtonRef} type="button"><Menu aria-hidden="true" size={21} /></button>
        <nav aria-label="Migas de pan" className="admin-breadcrumb"><NavLink to="/admin">Administración</NavLink><span aria-hidden="true">/</span><strong>{currentSection?.label ?? 'Página'}</strong></nav>
      </header>
      <Outlet />
    </main>
  </div>
}
