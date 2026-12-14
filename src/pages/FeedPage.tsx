import type { TireType } from "../data/tireTypes"
import { publicAsset } from "../media"
import { TireMedia } from "../components/TireMedia"

interface FeedPageProps {
	tire: TireType | null
	position: number
	size: number
	round: number
	onNext: () => void
	onToggleLike: (tire: TireType) => void
	onDelete: (id: number) => void
	isAuthenticated: boolean
	loading: boolean
	error: string | null
}

export function FeedPage({ tire, position, size, round, onNext, onToggleLike, onDelete, isAuthenticated, loading, error }: FeedPageProps) {
	if (!tire) {
		return (
			<section className="feed-empty">
				<p>{loading ? "Формируем ленту…" : (error ?? "Нет доступных шин.")}</p>
			</section>
		)
	}

	return (
		<section className="feed-container">
			<TireMedia tire={tire} mode="video" />
			{size > 0 && (
				<span className="feed-counter" title={`Набор ленты №${round}`}>
					{position} / {size}
				</span>
			)}
			<div className="feed-overlay">
				<div className="feed-text">
					<h2>{tire.title}</h2>
					<details className="feed-more">
						<summary>
							<span className="feed-description">{tire.description ?? "Описание отсутствует."}</span>
							<span className="more-link more-open">Больше</span>
							<span className="more-link more-close">Меньше</span>
						</summary>
					</details>
				</div>
				<div className="feed-fields">
					<span>Оптимальное давление: {tire.optimalPressure} бар</span>
					<span>Радиус: R{tire.radius}</span>
				</div>
			</div>
			<div className="feed-actions">
				<button
					type="button"
					className={`like-btn ${tire.isLiked ? "liked" : ""}`}
					onClick={() => onToggleLike(tire)}
					disabled={loading}
					aria-label={tire.isLiked ? "Убрать лайк" : "Поставить лайк"}
				>
					<span className="like-icon">
						<img src={publicAsset(tire.isLiked ? "icons/like-active.png" : "icons/like.png")} alt="Лайк" />
					</span>
					<span>{tire.likesCount}</span>
				</button>
				<button type="button" className="next-btn" onClick={onNext} disabled={loading} aria-label="Следующая шина">
					<img src={publicAsset("icons/next.png")} alt="Следующая" />
				</button>
				{isAuthenticated && tire.isOwner && (
					<button
						type="button"
						className="next-btn delete-btn"
						onClick={() => onDelete(tire.id)}
						disabled={loading}
						aria-label="Удалить шину"
					>
						×
					</button>
				)}
			</div>
		</section>
	)
}
