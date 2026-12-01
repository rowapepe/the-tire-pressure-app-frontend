import fs from "node:fs"
import { defineConfig, loadEnv } from "vite"
import react from "@vitejs/plugin-react"
import { VitePWA } from "vite-plugin-pwa"

const base = "/the-tire-pressure-app-frontend/"

/**
 * CORS решается обратным прокси Vite (Node.js):
 *  /api  -> бэкенд NestJS (localhost:3000)
 *  /s3   -> MinIO (localhost:9000); префикс /s3 отрезается.
 * changeOrigin нужен MinIO: подпись presigned-ссылки проверяется по заголовку Host.
 * HTTPS: локальный сертификат mkcert (cert.crt/cert.key) для localhost и IP ноутбука.
 */
const https =
	fs.existsSync("cert.key") && fs.existsSync("cert.crt")
		? { key: fs.readFileSync("cert.key"), cert: fs.readFileSync("cert.crt") }
		: undefined

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, ".", "VITE_")

	return {
		base,
		plugins: [
			react(),
			VitePWA({
				registerType: "autoUpdate",
				devOptions: { enabled: true },
				manifest: {
					name: "Давление в шинах",
					short_name: "Шины",
					description: "Каталог шин с оптимальным давлением",
					start_url: base,
					scope: base,
					display: "standalone",
					background_color: "#ffffff",
					theme_color: "#3a197d",
					orientation: "portrait-primary",
					icons: [
						{ src: `${base}pwa-192x192.png`, type: "image/png", sizes: "192x192" },
						{ src: `${base}pwa-512x512.png`, type: "image/png", sizes: "512x512" },
						{ src: `${base}pwa-512x512.png`, type: "image/png", sizes: "512x512", purpose: "maskable" }
					]
				},
				workbox: {
					globPatterns: ["**/*.{js,css,html,png,jpg,svg,ico,MOV,webmanifest}"],
					maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
					navigateFallback: `${base}index.html`
				}
			})
		],
		server: {
			host: true,
			port: 5173,
			https,
			proxy: {
				"/api": {
					target: env.VITE_BACKEND_URL || "http://localhost:3000",
					changeOrigin: true
				},
				"/s3": {
					target: env.VITE_S3_URL || "http://localhost:9000",
					changeOrigin: true,
					rewrite: (path) => path.replace(/^\/s3/, "")
				}
			}
		},
		preview: {
			host: true,
			port: 4173,
			https
		}
	}
})