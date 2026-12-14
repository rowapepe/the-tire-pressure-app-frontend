import { Pagination as BootstrapPagination } from "react-bootstrap"

interface PaginationProps {
	currentPage: number
	totalPages: number
	onPageChange: (page: number) => void
	disabled?: boolean
}

const SIBLINGS = 1

function pageNumbers(currentPage: number, totalPages: number): Array<number | "ellipsis-left" | "ellipsis-right"> {
	const from = Math.max(2, currentPage - SIBLINGS)
	const to = Math.min(totalPages - 1, currentPage + SIBLINGS)
	const pages: Array<number | "ellipsis-left" | "ellipsis-right"> = [1]

	if (from > 2) pages.push("ellipsis-left")
	for (let page = from; page <= to; page++) pages.push(page)
	if (to < totalPages - 1) pages.push("ellipsis-right")
	if (totalPages > 1) pages.push(totalPages)

	return pages
}

export function Pagination({ currentPage, totalPages, onPageChange, disabled = false }: PaginationProps) {
	if (totalPages <= 1) return null

	const goTo = (page: number) => {
		const next = Math.min(totalPages, Math.max(1, page))
		if (next !== currentPage) onPageChange(next)
	}

	return (
		<BootstrapPagination className="tire-pagination" size="sm">
			<BootstrapPagination.First onClick={() => goTo(1)} disabled={disabled || currentPage === 1} />
			<BootstrapPagination.Prev onClick={() => goTo(currentPage - 1)} disabled={disabled || currentPage === 1} />
			{pageNumbers(currentPage, totalPages).map((page) =>
				typeof page === "number" ? (
					<BootstrapPagination.Item key={page} active={page === currentPage} onClick={() => goTo(page)} disabled={disabled}>
						{page}
					</BootstrapPagination.Item>
				) : (
					<BootstrapPagination.Ellipsis key={page} disabled />
				)
			)}
			<BootstrapPagination.Next onClick={() => goTo(currentPage + 1)} disabled={disabled || currentPage === totalPages} />
			<BootstrapPagination.Last onClick={() => goTo(totalPages)} disabled={disabled || currentPage === totalPages} />
		</BootstrapPagination>
	)
}
