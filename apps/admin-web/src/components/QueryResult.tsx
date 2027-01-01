import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorMessage } from "./ErrorMessage";
import { Loading } from "./Loading";

type QueryResultProps<Data> = {
  query: UseQueryResult<Data>;
  children: (data: Data) => ReactNode;
};

/** Shows what a query loaded, or that it is still loading, or that it failed. */
export const QueryResult = <Data,>({ query, children }: QueryResultProps<Data>) => {
  if (query.data !== undefined) {
    return children(query.data);
  }
  return query.isError ? (
    <ErrorMessage error={query.error} onRetry={() => void query.refetch()} />
  ) : (
    <Loading />
  );
};
