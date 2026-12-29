import { useEffect, useMemo } from 'react'

const PAGE_SIZE = 8

export default function AdminRecordList({
  items,
  columns,
  getSearchText,
  search,
  onSearchChange,
  searchLabel = 'Search',
  filters,
  sortKey,
  sortDirection,
  onSortChange,
  page,
  onPageChange,
  renderActions,
  loading,
  emptyTitle,
}) {
  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return items
      .filter((item) => !query || getSearchText(item).toLocaleLowerCase().includes(query))
      .sort((left, right) => {
        const leftValue = columns.find((column) => column.key === sortKey)?.sortValue?.(left)
          ?? left[sortKey]
          ?? ''
        const rightValue = columns.find((column) => column.key === sortKey)?.sortValue?.(right)
          ?? right[sortKey]
          ?? ''
        const comparison = String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' })
        return sortDirection === 'asc' ? comparison : -comparison
      })
  }, [columns, getSearchText, items, search, sortDirection, sortKey])
  const pageCount = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = visibleItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  useEffect(() => {
    if (page !== currentPage) onPageChange(currentPage)
  }, [currentPage, onPageChange, page])

  function sortBy(column) {
    if (sortKey === column.key) {
      onSortChange(column.key, sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      onSortChange(column.key, 'asc')
    }
  }

  return (
    <section className="admin-record-section">
      <div className={`portal-card admin-record-toolbar${filters ? ' has-filters' : ''}`}>
        <label>{searchLabel}
          <input type="search" value={search} onChange={(event) => onSearchChange(event.target.value)} />
        </label>
        {filters}
      </div>
      {loading ? (
        <p className="portal-loading" role="status">Loading records…</p>
      ) : visibleItems.length ? (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key} aria-sort={sortKey === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'} scope="col">
                      <button type="button" onClick={() => sortBy(column)}>{column.label}</button>
                    </th>
                  ))}
                  <th className="admin-actions-heading" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item) => (
                  <tr key={item.id}>
                    {columns.map((column) => <td key={column.key}>{column.render ? column.render(item) : item[column.key]}</td>)}
                    <td className="admin-actions-cell"><div className="admin-record-actions">{renderActions(item)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-record-cards">
            {pageItems.map((item) => (
              <article className="portal-card admin-record-card" key={item.id}>
                <h2>{columns[0].render ? columns[0].render(item) : item[columns[0].key]}</h2>
                <dl>
                  {columns.slice(1).map((column) => (
                    <div key={column.key}>
                      <dt>{column.label}</dt>
                      <dd>{column.render ? column.render(item) : item[column.key]}</dd>
                    </div>
                  ))}
                </dl>
                <div className="admin-record-actions">{renderActions(item)}</div>
              </article>
            ))}
          </div>
          <nav className="admin-pagination" aria-label="Record pages">
            <span>{visibleItems.length} {visibleItems.length === 1 ? 'record' : 'records'} · Page {currentPage} of {pageCount}</span>
            <div>
              <button className="button button-outline" type="button" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Previous</button>
              <button className="button button-outline" type="button" disabled={currentPage >= pageCount} onClick={() => onPageChange(currentPage + 1)}>Next</button>
            </div>
          </nav>
        </>
      ) : (
        <div className="portal-card admin-record-empty" role="status">
          <h2>{search ? 'No matching records' : emptyTitle}</h2>
          <p>{search ? 'Try another search term or clear the filters.' : 'There are no records to show yet.'}</p>
        </div>
      )}
    </section>
  )
}
