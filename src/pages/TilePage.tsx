import { useDispatch, useSelector } from "react-redux"

import { FilterPanel } from "../components/FilterPanel"
import { Pagination } from "../components/Pagination/Pagination"
import { TireCard } from "../components/TireCard"
import type { TireType } from "../data/tireTypes"
import type { AppDispatch, RootState } from "../store/store"
import { deleteTire, fetchTires, setCurrentPage, toggleMockLike, toggleTireLike } from "../store/tiresSlice"

interface TilePageProps {
	onOpenInFeed: (tire: TireType) => void
}

export function TilePage({ onOpenInFeed }: TilePageProps) {
	const dispatch = useDispatch<AppDispatch>()
	const { items, loading, error, source, currentPage, totalPages, total } = useSelector((state: RootState) => state.tires)
	const isAuthenticated = useSelector((state: RootState) => state.user.isAuthenticated)

	const handlePageChange = (page: number) => {
		dispatch(setCurrentPage(page))
		dispatch(fetchTires())
		window.scrollTo({ top: 0, behavior: "smooth" })
	}

	const handleDelete = async (id: number) => {
		await dispatch(deleteTire(id))
		if (items.length === 1 && currentPage > 1) dispatch(setCurrentPage(currentPage - 1))
		dispatch(fetchTires())
	}

	return (
		<section className="tile-page">
			<h1 className="page-title">Каталог шин</h1>
			<FilterPanel resultCount={total} loading={loading} />
			{error && source !== "mock" && <p className="form-error notice">{error}</p>}
			<div className="tile-grid">
				{items.map((tire) => (
					<div className="tile-entry" key={tire.id}>
						<TireCard
							tire={tire}
							onOpen={() => onOpenInFeed(tire)}
							isAuthenticated={isAuthenticated}
							loading={loading}
							onToggleLike={() => {
								if (isAuthenticated) dispatch(toggleTireLike(tire))
								else dispatch(toggleMockLike(tire.id))
							}}
							onDelete={() => handleDelete(tire.id)}
						/>
					</div>
				))}
			</div>
			{!items.length && !loading && <p className="empty-result">Ничего не найдено</p>}
			{totalPages > 1 && (
				<div className="pagination-wrap">
					<Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} disabled={loading} />
					<p className="pagination-info">
						Страница {currentPage.toLocaleString("ru-RU")} из {totalPages.toLocaleString("ru-RU")}
					</p>
				</div>
			)}
		</section>
	)
}
