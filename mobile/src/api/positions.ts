import { useQuery } from '@tanstack/react-query';

import { api } from './client';
import type { components } from './schema';

export type Position = components['schemas']['PositionWithWeight'];

export function usePositions() {
  return useQuery({
    queryKey: ['positions'],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/positions', { signal });
      if (!data) {
        throw new Error(`GET /positions failed with ${response.status}`);
      }
      return data;
    },
  });
}
