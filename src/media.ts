// BASE_URL учитывает base из vite.config (на GitHub Pages приложение живёт в подпапке).
export function publicAsset(path: string): string {
	return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`
}

export const DEFAULT_IMAGE = publicAsset("default.jpg")
export const DEFAULT_VIDEO = publicAsset("default.MOV")

export function toMediaProxyUrl(url: string | null | undefined): string {
	if (!url) return ""
	try {
		const parsed = new URL(url)
		if (parsed.pathname.startsWith("/media/") || parsed.port === "9000") return `/s3${parsed.pathname}${parsed.search}`
		return url
	} catch {
		return url
	}
}
