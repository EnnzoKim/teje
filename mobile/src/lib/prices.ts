const YAHOO_CHART_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';

export async function fetchPrice(ticker: string): Promise<number> {
  const response = await fetch(
    `${YAHOO_CHART_URL}/${encodeURIComponent(ticker)}?range=1d&interval=1d`,
  );
  if (!response.ok) {
    throw new Error(`price request failed: ${response.status}`);
  }
  const body = await response.json();
  const price = body?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (typeof price !== 'number') {
    throw new Error('price missing');
  }
  return price;
}

export function priceQuery(ticker: string) {
  return {
    queryKey: ['price', ticker],
    queryFn: () => fetchPrice(ticker),
    staleTime: 60 * 60 * 1000,
  };
}

export function formatPrice(price: number): string {
  return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
