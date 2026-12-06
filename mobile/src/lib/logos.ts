const LOGO_BASE_URL = 'https://financialmodelingprep.com/image-stock';

export function logoUrl(ticker: string): string {
  return `${LOGO_BASE_URL}/${encodeURIComponent(ticker)}.png`;
}
