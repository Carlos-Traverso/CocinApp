import type { ReactNode, Ref } from 'react'

export type HeaderIllustration =
  | 'dashboard' | 'pantry' | 'recipes' | 'favorites' | 'planner' | 'shopping'
  | 'history' | 'profile' | 'cooking' | 'recovery' | 'reset'
  | 'admin' | 'admin-recipes' | 'ingredients' | 'categories' | 'units'
  | 'users' | 'audit' | 'nutrition' | 'onboarding'

export function HeaderArtwork({ illustration }: { illustration: HeaderIllustration }) {
  return <img alt="" className="page-header-art" decoding="async" src={`/assets/page-headers/${illustration}.webp`} />
}

interface PageHeaderProps {
  title: string
  description: ReactNode
  artwork: HeaderIllustration
  titleId?: string
  titleRef?: Ref<HTMLHeadingElement>
  eyebrow?: ReactNode
  actions?: ReactNode
  compact?: boolean
}

export function PageHeader({ title, titleId, titleRef, description, artwork, eyebrow, actions, compact }: PageHeaderProps) {
  return <header className={compact ? 'page-header page-header-compact' : 'page-header'} data-header-artwork={artwork}>
    <div className="page-header-copy">
      {eyebrow && <div className="page-header-eyebrow">{eyebrow}</div>}
      <h1 id={titleId} ref={titleRef} tabIndex={titleRef ? -1 : undefined}>{title}</h1>
      <p className="page-lead">{description}</p>
    </div>
    <HeaderArtwork illustration={artwork} />
    {actions && <div className="page-header-actions">{actions}</div>}
  </header>
}
