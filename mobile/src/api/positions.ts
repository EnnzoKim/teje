import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from './client';
import type { components } from './schema';

export type Position = components['schemas']['PositionWithWeight'];
export type PositionCreate = components['schemas']['PositionCreate'];

export function hasQuantity(position: Position) {
  return /[1-9]/.test(position.quantity);
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Request failed with ${status}`);
  }
}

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

export function useCreatePosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: PositionCreate) => {
      const { data, error, response } = await api.POST('/positions', { body });
      if (!data) {
        throw new ApiError(response.status, error);
      }
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['positions'] }),
  });
}
