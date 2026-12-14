import { configureStore } from "@reduxjs/toolkit"

import feedReducer from "./feedSlice"
import filtersReducer from "./filtersSlice"
import tiresReducer from "./tiresSlice"
import userReducer from "./userSlice"

export const store = configureStore({
	reducer: {
		feed: feedReducer,
		filters: filtersReducer,
		tires: tiresReducer,
		user: userReducer
	},
	devTools: true
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
