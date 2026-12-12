import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from './client';
import type { components } from './schema';

export type Position = components['schemas']['PositionWithWeight'];
export type PositionCreate = components['schemas']['PositionCreate'];

export function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404;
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

export function usePosition(id: string) {
  const queryClient = useQueryClient();
  return useQuery<Position>({
    queryKey: ['positions', id],
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/positions/{position_id}', {
        params: { path: { position_id: id } },
        signal,
      });
      if (!data) {
        throw new ApiError(response.status, error);
      }
      return data;
    },
    placeholderData: () =>
      queryClient.getQueryData<Position[]>(['positions'])?.find((position) => position.id === id),
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 3,
  });
}

export function useUpdateThesis(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (thesis: string) => {
      const { data, error, response } = await api.PUT('/positions/{position_id}/thesis', {
        params: { path: { position_id: id } },
        body: { thesis },
      });
      if (!data) {
        throw new ApiError(response.status, error);
      }
      return data;
    },
    onSuccess: (position) => {
      queryClient.setQueryData(['positions', id], position);
      return queryClient.invalidateQueries({ queryKey: ['positions'], exact: true });
    },
  });
}

export function useDeletePosition(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error, response } = await api.DELETE('/positions/{position_id}', {
        params: { path: { position_id: id } },
      });
      if (!response.ok && response.status !== 404) {
        throw new ApiError(response.status, error);
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<Position[]>(['positions'], (positions) =>
        positions?.filter((position) => position.id !== id),
      );
      return queryClient.invalidateQueries({ queryKey: ['positions'], exact: true });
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['positions'], exact: true }),
  });
}
