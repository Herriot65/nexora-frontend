import { useCallback } from "react";

import { fetchTrades } from "@/api/trades.api";
import { useWorkspace } from "@/workspaces/useWorkspace";
import { useAsyncQuery } from "./useAsyncQuery";

export function useTrades({ page = 1, search = "", asset = "", status = "", ordering = "-entry_datetime,-id", journalId } = {}) {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = journalId ?? activeWorkspace?.id;

  const queryFn = useCallback(
    () =>
      fetchTrades(workspaceId, {
        page,
        ...(search ? { search } : {}),
        ...(asset ? { asset } : {}),
        ...(status ? { status } : {}),
        ordering,
      }),
    [workspaceId, page, search, asset, status, ordering]
  );

  return useAsyncQuery(queryFn, [workspaceId, page, search, asset, status, ordering], {
    enabled: !!workspaceId,
    keepPreviousData: true,
  });
}
