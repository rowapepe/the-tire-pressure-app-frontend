import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit"
import axios from "axios"

import { api } from "../api"
import { getApiErrorMessage } from "../api/http"
import { mapTire, TIRE_TYPES_MOCK, type TireType } from "../data/tireTypes"
import type { RootState } from "./store"
import { deleteTire, toggleMockLike, toggleTireLike } from "./tiresSlice"

interface FeedState {
	current: TireType | null
	position: number
	size: number
	round: number
	loading: boolean
	error: string | null
	source: "api" | "mock" | "empty"
}

const initialState: FeedState = {
	current: null,
	position: 1,
	size: 0,
	round: 0,
	loading: false,
	error: null,
	source: "empty"
}

interface FeedItemResult {
	current: TireType
	position: number
	size: number
	round: number
	source: "api" | "mock"
}

const MAX_SKIPPED = 5

function mockItem(position: number): FeedItemResult {
	const index = (position - 1) % TIRE_TYPES_MOCK.length
	return { current: TIRE_TYPES_MOCK[index], position: index + 1, size: TIRE_TYPES_MOCK.length, round: 1, source: "mock" }
}

async function loadPosition(position: number, round: number): Promise<FeedItemResult> {
	for (let skipped = 0; skipped <= MAX_SKIPPED; skipped++) {
		try {
			const { data } = await api.tireTypesControllerGetFeedSetItem(position + skipped)
			return { current: mapTire(data.item), position: data.position, size: data.size, round: data.round, source: "api" }
		} catch (error) {
			const notFound = axios.isAxiosError(error) && error.response?.status === 404
			if (!notFound) throw error
		}
	}
	throw new Error(`Не удалось загрузить карточку №${position} набора ${round}`)
}

export const createFeedSet = createAsyncThunk<FeedItemResult, void, { state: RootState; rejectValue: string }>(
	"feed/createFeedSet",
	async (_, { getState, rejectWithValue }) => {
		try {
			const { data } = await api.tireTypesControllerCreateFeedSet()
			return await loadPosition(1, data.round)
		} catch (error) {
			if (!getState().user.isAuthenticated) return mockItem(1)
			return rejectWithValue(getApiErrorMessage(error, "Не удалось сформировать ленту"))
		}
	}
)

export const reloadFeedItem = createAsyncThunk<FeedItemResult, void, { state: RootState; rejectValue: string }>(
	"feed/reloadFeedItem",
	async (_, { getState, rejectWithValue }) => {
		const { position, round, source } = getState().feed
		if (source === "mock") return mockItem(position)
		try {
			return await loadPosition(position, round)
		} catch (error) {
			return rejectWithValue(getApiErrorMessage(error, "Не удалось загрузить ленту"))
		}
	}
)

export const nextFeedItem = createAsyncThunk<FeedItemResult, void, { state: RootState; rejectValue: string }>(
	"feed/nextFeedItem",
	async (_, { getState, dispatch, rejectWithValue }) => {
		const { position, size, round, source } = getState().feed
		if (source === "mock") return mockItem(position + 1)
		if (position >= size) return await dispatch(createFeedSet()).unwrap()
		try {
			return await loadPosition(position + 1, round)
		} catch (error) {
			return rejectWithValue(getApiErrorMessage(error, "Не удалось загрузить следующую карточку"))
		}
	}
)

const feedSlice = createSlice({
	name: "feed",
	initialState,
	reducers: {
		showInFeed(state, action: PayloadAction<TireType>) {
			state.current = action.payload
		}
	},
	extraReducers: (builder) => {
		const pending = (state: FeedState) => {
			state.loading = true
			state.error = null
		}
		const fulfilled = (state: FeedState, action: PayloadAction<FeedItemResult>) => {
			state.loading = false
			state.current = action.payload.current
			state.position = action.payload.position
			state.size = action.payload.size
			state.round = action.payload.round
			state.source = action.payload.source
			state.error = action.payload.source === "mock" ? "Бэкенд недоступен — лента из mock-данных (режим гостя)." : null
		}
		const rejected = (state: FeedState, action: { payload?: string; error: { message?: string } }) => {
			state.loading = false
			state.error = action.payload ?? action.error.message ?? "Не удалось загрузить ленту"
		}

		for (const thunk of [createFeedSet, reloadFeedItem, nextFeedItem]) {
			builder.addCase(thunk.pending, pending).addCase(thunk.fulfilled, fulfilled).addCase(thunk.rejected, rejected)
		}

		builder
			.addCase(toggleTireLike.fulfilled, (state, action) => {
				if (state.current?.id !== action.payload.id) return
				state.current.likesCount = action.payload.likesCount
				state.current.isLiked = action.payload.isLiked
			})
			.addCase(toggleMockLike, (state, action) => {
				if (state.current?.id !== action.payload) return
				state.current.isLiked = !state.current.isLiked
				state.current.likesCount += state.current.isLiked ? 1 : -1
			})
			.addCase(deleteTire.fulfilled, (state, action) => {
				if (state.current?.id === action.payload) state.current = null
			})
	}
})

export const { showInFeed } = feedSlice.actions
export default feedSlice.reducer
