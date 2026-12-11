import { useQuery } from '@tanstack/react-query';

import { api } from './client';
import { ApiError } from './positions';
import type { components } from './schema';

export type Stock = components['schemas']['StockSearchResult'];
export type StockSearchError = components['schemas']['StockSearchError'];

export function useStockSearch(query: string) {
  return useQuery({
    queryKey: ['stocks', 'search', query.toLowerCase()],
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/stocks/search', {
        params: { query: { q: query } },
        signal,
      });
      if (!data) {
        throw new ApiError(response.status, error);
      }
      return data;
    },
    enabled: query.length > 0,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}
