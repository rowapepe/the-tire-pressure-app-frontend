import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"

import { api } from "./api"
import { BottomNav, type Page } from "./components/BottomNav"
import { LoadingOverlay } from "./components/LoadingOverlay"
import type { TireType } from "./data/tireTypes"
import { AddTirePage } from "./pages/AddTirePage"
import { FeedPage } from "./pages/FeedPage"
import { LoginPage } from "./pages/LoginPage"
import { TilePage } from "./pages/TilePage"
import { createFeedSet, nextFeedItem, reloadFeedItem, showInFeed } from "./store/feedSlice"
import type { AppDispatch, RootState } from "./store/store"
import { deleteTire, fetchTires, toggleMockLike, toggleTireLike } from "./store/tiresSlice"
import { logout, setAuthLoading } from "./store/userSlice"

const PAGE_TITLES: Record<Page, string> = {
	feed: "Лента шин",
	tile: "Каталог шин",
	add: "Добавить шину",
	login: "Авторизация"
}

function App() {
	const dispatch = useDispatch<AppDispatch>()
	const { loading, error, source } = useSelector((state: RootState) => state.tires)
	const feed = useSelector((state: RootState) => state.feed)
	const { username, isAuthenticated, loading: authLoading } = useSelector((state: RootState) => state.user)

	const [page, setPage] = useState<Page>("feed")
	const initialFetchStarted = useRef(false)

	useEffect(() => {
		if (initialFetchStarted.current) return
		initialFetchStarted.current = true
		dispatch(createFeedSet())
		dispatch(fetchTires())
	}, [dispatch])

	useEffect(() => {
		document.title = PAGE_TITLES[page]
	}, [page])

	const busy = loading || authLoading || feed.loading

	const handleNavigate = (next: Page) => {
		if (next === "add" && !isAuthenticated) {
			setPage("login")
			return
		}
		setPage(next)
	}

	const handleLogout = async () => {
		dispatch(setAuthLoading(true))
		try {
			await api.usersControllerLogout()
		} catch {
			// локальный выход выполняется даже при недоступности API
		}
		dispatch(logout())
		dispatch(fetchTires())
		dispatch(reloadFeedItem())
		setPage("feed")
	}

	const handleToggleLike = (tire: TireType) => {
		if (isAuthenticated) {
			dispatch(toggleTireLike(tire))
		} else {
			dispatch(toggleMockLike(tire.id))
		}
	}

	const handleOpenInFeed = (tire: TireType) => {
		dispatch(showInFeed(tire))
		setPage("feed")
	}

	const handleDeleteFromFeed = async (id: number) => {
		await dispatch(deleteTire(id))
		dispatch(nextFeedItem())
		dispatch(fetchTires())
	}

	return (
		<main>
			{page === "feed" && (
				<FeedPage
					tire={feed.current}
					position={feed.position}
					size={feed.size}
					round={feed.round}
					onNext={() => dispatch(nextFeedItem())}
					onToggleLike={handleToggleLike}
					onDelete={handleDeleteFromFeed}
					isAuthenticated={isAuthenticated}
					loading={busy}
					error={feed.error ?? error}
				/>
			)}

			{page === "tile" && <TilePage onOpenInFeed={handleOpenInFeed} />}

			{page === "add" &&
				(isAuthenticated ? (
					<AddTirePage onCreated={() => setPage("tile")} onRequireLogin={() => setPage("login")} />
				) : (
					<LoginPage onLoggedIn={() => setPage("tile")} onGuest={() => setPage("feed")} />
				))}

			{page === "login" && <LoginPage onLoggedIn={() => setPage("tile")} onGuest={() => setPage("feed")} />}

			{source === "mock" && <p className="api-notice">{error ?? "Показаны mock-данные"}</p>}
			{source !== "mock" && error && <p className="form-error notice global-error">{error}</p>}

			{busy && <LoadingOverlay label={authLoading ? "Проверяем авторизацию…" : "Выполняется запрос…"} />}

			<BottomNav
				activePage={page}
				onNavigate={handleNavigate}
				onLogout={handleLogout}
				isAuthenticated={isAuthenticated}
				username={username}
				loading={busy}
			/>
		</main>
	)
}

export default App
