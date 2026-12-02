import type { Ref } from 'react'

const mobilePageButtonLimit = 4

interface PaginationProps {
  currentPage: number
  pageCount: number
  onPageChange: (page: number) => void
  position: 'superior' | 'inferior'
  label: string
  ref?: Ref<HTMLElement>
}

export function Pagination({ currentPage, pageCount, onPageChange, position, label, ref }: PaginationProps) {
  if (pageCount <= 1) return null

  const firstMobilePage = Math.floor((currentPage - 1) / mobilePageButtonLimit) * mobilePageButtonLimit + 1

  return <nav aria-label={`Paginación ${position} de ${label}`} className="recipe-pagination" ref={ref} tabIndex={ref ? -1 : undefined}>
    <button disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)} type="button">Anterior</button>
    <div className="recipe-pagination-pages">
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => {
        const outsideMobileRange = page < firstMobilePage || page >= firstMobilePage + mobilePageButtonLimit
        return <button
          aria-current={page === currentPage ? 'page' : undefined}
          aria-label={`Ir a la página ${page}`}
          className={page === currentPage ? 'active' : undefined}
          data-outside-mobile-range={outsideMobileRange || undefined}
          key={page}
          onClick={() => onPageChange(page)}
          type="button"
        >{page}</button>
      })}
    </div>
    <button disabled={currentPage === pageCount} onClick={() => onPageChange(currentPage + 1)} type="button">Siguiente</button>
  </nav>
}
