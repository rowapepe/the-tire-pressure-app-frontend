import { StrictMode } from "react"
import { Provider } from "react-redux"
import { createRoot } from "react-dom/client"
import { registerSW } from "virtual:pwa-register"
import "bootstrap/dist/css/bootstrap.min.css"
import "./styles.css"
import App from "./App"
import { store } from "./store/store"

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Provider store={store}>
			<App />
		</Provider>
	</StrictMode>
)

if ("serviceWorker" in navigator) {
	registerSW()
}
