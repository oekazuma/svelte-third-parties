export function sendGTMEvent(params: Record<string, unknown>): void {
	if (typeof window !== 'undefined' && window.dataLayer) {
		window.dataLayer.push(params);
	}
}
