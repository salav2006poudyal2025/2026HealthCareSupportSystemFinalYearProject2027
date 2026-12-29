import { useMemo, useState } from 'react'

export default function PaginatedItems({ items, renderItem, ariaLabel = 'List pages', pageSize = 8 }) {
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const currentPage = Math.max(1, Math.min(page, pageCount))
  const pageItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [currentPage, items, pageSize],
  )

  return (
    <>
      {pageItems.map(renderItem)}
      {pageCount > 1 && (
        <nav className="portal-pagination" aria-label={ariaLabel}>
          <span>{items.length} items · Page {currentPage} of {pageCount}</span>
          <div>
            <button className="button button-outline" type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <button className="button button-outline" type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </nav>
      )}
    </>
  )
}
