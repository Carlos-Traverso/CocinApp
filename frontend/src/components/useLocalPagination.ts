import { type RefObject, useLayoutEffect, useRef, useState } from 'react'

export function useLocalPagination<T>(items: readonly T[], pageSize: number, scrollTarget?: RefObject<HTMLElement | null>) {
  const [requestedPage, setRequestedPage] = useState(1)
  const topPaginationRef = useRef<HTMLElement>(null)
  const pendingScroll = useRef(false)
  const pageCount = Math.ceil(items.length / pageSize)
  const currentPage = Math.min(requestedPage, Math.max(1, pageCount))

  if (requestedPage !== currentPage) setRequestedPage(currentPage)

  useLayoutEffect(() => {
    if (!pendingScroll.current) return
    pendingScroll.current = false
    scrollToTopControls(scrollTarget?.current ?? topPaginationRef.current)
  }, [currentPage, scrollTarget])

  function changePage(page: number) {
    if (page < 1 || page > pageCount) return
    if (page === currentPage) {
      scrollToTopControls(scrollTarget?.current ?? topPaginationRef.current)
      return
    }
    pendingScroll.current = true
    setRequestedPage(page)
  }

  function resetPage() {
    pendingScroll.current = false
    setRequestedPage(1)
  }

  return {
    currentPage,
    pageCount,
    pageItems: items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    changePage,
    resetPage,
    topPaginationRef,
  }
}

function scrollToTopControls(target: HTMLElement | null) {
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}
