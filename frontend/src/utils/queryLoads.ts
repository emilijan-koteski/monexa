import type { UseQueryResult } from '@tanstack/react-query';

type Loadable = Pick<UseQueryResult<unknown>, 'isLoadingError' | 'refetch'>;

/** Reports whether any of the queries failed before it ever had data; retry reloads only those. */
export const combineLoads = (...queries: Loadable[]) => {
  const failedQueries = queries.filter((query) => query.isLoadingError);

  return {
    failed: failedQueries.length > 0,
    retry: () => failedQueries.forEach((query) => query.refetch()),
  };
};
