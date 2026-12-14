import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit"

import { api } from "../api"
import { getApiErrorMessage } from "../api/http"
import { mapTire, PAGE_SIZE, paginateMockTires, type TireType } from "../data/tireTypes"
import { logout } from "./userSlice"
import type { RootState } from "./store"

export type DataSource = "api" | "mock" | "empty"

interface TiresState {
	items: TireType[]
	loading: boolean
	error: string | null
	source: DataSource
	currentPage: number
	totalPages: number
	total: number
}

const initialState: TiresState = {
	items: [],
	loading: false,
	error: null,
	source: "empty",
	currentPage: 1,
	totalPages: 0,
	total: 0
}

interface FetchTiresResult {
	items: TireType[]
	total: number
	totalPages: number
	source: "api"
}

interface FetchTiresError {
	message: string
	mock: { items: TireType[]; total: number; totalPages: number } | null
	isGuest: boolean
}

export interface NewTireDraftPayload {
	title: string
	image: File
	video: File
}

export interface PublishTirePayload {
	id: number
	title: string
	description: string
	optimalPressure: number
	radius: number
}

export const fetchTires = createAsyncThunk<FetchTiresResult, void, { state: RootState; rejectValue: FetchTiresError }>(
	"tires/fetchTires",
	async (_, { getState, rejectWithValue }) => {
		const state = getState()
		const { currentPage } = state.tires
		try {
			const response = await api.tireTypesControllerGetAllTireTypes({
				radiusMin: state.filters.radiusMin,
				radiusMax: state.filters.radiusMax,
				page: currentPage,
				limit: PAGE_SIZE
			})

			return {
				items: response.data.data.map(mapTire),
				total: response.data.total,
				totalPages: response.data.totalPages,
				source: "api"
			}
		} catch (error) {
			const isGuest = !state.user.isAuthenticated
			return rejectWithValue({
				message: getApiErrorMessage(error, "Не удалось загрузить шины"),
				mock: isGuest ? paginateMockTires(state.filters, currentPage) : null,
				isGuest
			})
		}
	}
)

export const fetchTireDraft = createAsyncThunk<TireType | null, void>("tires/fetchTireDraft", async () => {
	try {
		const response = await api.tireTypesControllerGetDraft()
		return response.data ? mapTire(response.data) : null
	} catch {
		return null
	}
})

export const createTireDraft = createAsyncThunk<TireType, NewTireDraftPayload, { rejectValue: string }>(
	"tires/createTireDraft",
	async (payload, { rejectWithValue }) => {
		try {
			const response = await api.tireTypesControllerCreateTireType({
				title: payload.title,
				image: payload.image,
				video: payload.video
			})
			return mapTire(response.data)
		} catch (error) {
			return rejectWithValue(getApiErrorMessage(error, "Не удалось создать черновик"))
		}
	}
)

export const publishTire = createAsyncThunk<TireType, PublishTirePayload, { rejectValue: string }>(
	"tires/publishTire",
	async (payload, { rejectWithValue }) => {
		try {
			const response = await api.tireTypesControllerPublishTireType(payload.id, {
				title: payload.title,
				description: payload.description,
				optimalPressure: payload.optimalPressure,
				radius: payload.radius
			})
			return mapTire(response.data)
		} catch (error) {
			return rejectWithValue(getApiErrorMessage(error, "Не удалось опубликовать шину"))
		}
	}
)

export const deleteTire = createAsyncThunk<number, number, { rejectValue: string }>("tires/deleteTire", async (id, { rejectWithValue }) => {
	try {
		await api.tireTypesControllerDeleteTireType(id)
		return id
	} catch (error) {
		return rejectWithValue(getApiErrorMessage(error, "Не удалось удалить шину"))
	}
})

export interface LikeResult {
	id: number
	likesCount: number
	isLiked: boolean
}

export const toggleTireLike = createAsyncThunk<LikeResult, Pick<TireType, "id" | "isLiked">, { rejectValue: string }>(
	"tires/toggleTireLike",
	async ({ id, isLiked }, { rejectWithValue }) => {
		try {
			const response = await api.tireTypesControllerSetLike(id, { like: isLiked ? 0 : 1 })
			return { id, likesCount: response.data.likesCount, isLiked: response.data.isLiked === 1 }
		} catch (error) {
			return rejectWithValue(getApiErrorMessage(error, "Не удалось изменить лайк"))
		}
	}
)

const tiresSlice = createSlice({
	name: "tires",
	initialState,
	reducers: {
		toggleMockLike(state, action: PayloadAction<number>) {
			const tire = state.items.find((item) => item.id === action.payload)
			if (!tire) return
			tire.isLiked = !tire.isLiked
			tire.likesCount += tire.isLiked ? 1 : -1
		},
		clearTiresError(state) {
			state.error = null
		},
		setCurrentPage(state, action: PayloadAction<number>) {
			state.currentPage = Math.max(1, action.payload)
		}
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchTires.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchTires.fulfilled, (state, action) => {
				state.loading = false
				state.items = action.payload.items
				state.total = action.payload.total
				state.totalPages = action.payload.totalPages
				state.source = action.payload.source
			})
			.addCase(fetchTires.rejected, (state, action) => {
				state.loading = false
				if (action.payload?.mock) {
					state.items = action.payload.mock.items
					state.total = action.payload.mock.total
					state.totalPages = action.payload.mock.totalPages
					state.source = "mock"
					state.error = "Бэкенд недоступен — показаны mock-данные (режим гостя)."
				} else {
					if (state.source === "mock") {
						state.items = []
						state.total = 0
						state.totalPages = 0
						state.source = "empty"
					}
					state.error = action.payload?.message ?? action.error.message ?? "Не удалось загрузить шины"
				}
			})

			.addCase(fetchTireDraft.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(fetchTireDraft.fulfilled, (state) => {
				state.loading = false
			})

			.addCase(createTireDraft.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(createTireDraft.fulfilled, (state) => {
				state.loading = false
			})
			.addCase(createTireDraft.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload ?? "Не удалось создать черновик"
			})

			.addCase(publishTire.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(publishTire.fulfilled, (state, action) => {
				state.loading = false
				const index = state.items.findIndex((item) => item.id === action.payload.id)
				if (index >= 0) state.items[index] = action.payload
				else state.items.unshift(action.payload)
				state.source = "api"
			})
			.addCase(publishTire.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload ?? "Не удалось опубликовать шину"
			})

			.addCase(deleteTire.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(deleteTire.fulfilled, (state, action) => {
				state.loading = false
				const before = state.items.length
				state.items = state.items.filter((item) => item.id !== action.payload)
				if (state.items.length < before) state.total = Math.max(0, state.total - 1)
			})
			.addCase(deleteTire.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload ?? "Не удалось удалить шину"
			})

			.addCase(toggleTireLike.pending, (state) => {
				state.loading = true
				state.error = null
			})
			.addCase(toggleTireLike.fulfilled, (state, action) => {
				state.loading = false
				const tire = state.items.find((item) => item.id === action.payload.id)
				if (tire) {
					tire.likesCount = action.payload.likesCount
					tire.isLiked = action.payload.isLiked
				}
			})
			.addCase(toggleTireLike.rejected, (state, action) => {
				state.loading = false
				state.error = action.payload ?? "Не удалось изменить лайк"
			})

			.addCase(logout, (state) => {
				state.currentPage = 1
			})
	}
})

export const { toggleMockLike, clearTiresError, setCurrentPage } = tiresSlice.actions
export default tiresSlice.reducer
