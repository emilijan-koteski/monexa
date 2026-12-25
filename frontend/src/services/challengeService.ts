import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { liveQuery } from '../api/liveQuery';
import { createResourceRequest } from '../api/resourceRequest';
import { useToday } from '../hooks/useToday';
import type { Challenge, ChallengeDetails, CreateChallengeRequest, UpdateChallengeRequest } from '../types/challenges';

const challengeRequest = createResourceRequest('/challenges');

export const challengeApi = {
  getAll: (today: string) => challengeRequest<Challenge[]>(`?${new URLSearchParams({ today })}`),
  getById: (id: number, today: string) => challengeRequest<ChallengeDetails>(`/${id}?${new URLSearchParams({ today })}`),
  create: (data: CreateChallengeRequest, today: string) => challengeRequest<Challenge>('', 'POST', { ...data, today }),
  update: (id: number, data: UpdateChallengeRequest, today: string) => challengeRequest<Challenge>(`/${id}`, 'PATCH', { ...data, today }),
  delete: (id: number) => challengeRequest<void>(`/${id}`, 'DELETE'),
};

export const challengeQueryKeys = {
  all: ['challenges'] as const,
  lists: () => [...challengeQueryKeys.all, 'list'] as const,
  list: (today: string) => [...challengeQueryKeys.lists(), today] as const,
  detail: (id: number, today: string) => [...challengeQueryKeys.all, 'detail', id, today] as const,
};

export const useChallenges = () => {
  const today = useToday();

  return useQuery({
    queryKey: challengeQueryKeys.list(today),
    queryFn: () => challengeApi.getAll(today),
    placeholderData: (previous) => previous,
    ...liveQuery,
  });
};

export const useChallenge = (id: number) => {
  const today = useToday();

  return useQuery({
    queryKey: challengeQueryKeys.detail(id, today),
    queryFn: () => challengeApi.getById(id, today),
    enabled: id > 0,
    placeholderData: (previous) => (previous?.id === id ? previous : undefined),
    ...liveQuery,
  });
};

export const useCreateChallenge = () => {
  const queryClient = useQueryClient();
  const today = useToday();

  return useMutation({
    mutationFn: (data: CreateChallengeRequest) => challengeApi.create(data, today),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: challengeQueryKeys.all });
    },
  });
};

export const useUpdateChallenge = () => {
  const queryClient = useQueryClient();
  const today = useToday();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateChallengeRequest }) => challengeApi.update(id, data, today),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: challengeQueryKeys.all });
    },
  });
};

export const useDeleteChallenge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: challengeApi.delete,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: challengeQueryKeys.lists() });
    },
  });
};
