const SEC_TICKERS_URL = 'https://www.sec.gov/files/company_tickers.json';

export type Ticker = {
  cik: number;
  ticker: string;
  name: string;
};

type SecTickerRow = {
  cik_str: number;
  ticker: string;
  title: string;
};

export async function fetchTickers(): Promise<Ticker[]> {
  const response = await fetch(SEC_TICKERS_URL);
  if (!response.ok) {
    throw new Error(`SEC ticker request failed: ${response.status}`);
  }
  const rows: Record<string, SecTickerRow> = await response.json();
  return Object.values(rows).map((row) => ({
    cik: row.cik_str,
    ticker: row.ticker,
    name: row.title,
  }));
}

export function searchTickers(tickers: Ticker[], query: string, limit: number): Ticker[] {
  const keyword = query.trim().toUpperCase();
  if (keyword === '') return [];

  const startsWithTicker: Ticker[] = [];
  const containsName: Ticker[] = [];
  for (const item of tickers) {
    if (item.ticker.startsWith(keyword)) {
      startsWithTicker.push(item);
    } else if (item.name.toUpperCase().includes(keyword)) {
      containsName.push(item);
    }
  }

  startsWithTicker.sort((a, b) => a.ticker.length - b.ticker.length);
  return [...startsWithTicker, ...containsName].slice(0, limit);
}
