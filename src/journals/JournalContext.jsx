import { createContext, useCallback, useEffect, useState } from "react";

import {
  createWorkspace as apiCreate,
  deleteWorkspace as apiDelete,
  disableSyntheticData as apiDisableSynthetic,
  enableSyntheticData as apiEnableSynthetic,
  fetchWorkspaces,
  updateWorkspace as apiUpdate,
} from "@/api/journals.api";
import { useLocation, useNavigate } from "react-router-dom";
import { scopeHref, readScope } from "./journalScope";
import { useAuth } from "@/auth/useAuth";

import { clearQueryCache } from "@/lib/queryCache";
import { metadataConflicts, journalPayload } from "./journalConfiguration";

const metaKey = (id) => `journal_meta_${id}`;

function loadMeta(id) {
  try {
    const raw = localStorage.getItem(metaKey(id));
    const value = raw ? JSON.parse(raw) : {};
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function enrichJournal(journal) {
  const local = loadMeta(journal.id);
  let reviewed = null;
  try { reviewed = JSON.parse(localStorage.getItem(`journal_meta_reviewed_${journal.id}`)); } catch { /* Keep the original metadata for review. */ }
  return {
    ...journal,
    journalType: journal.journal_type,
    startingCapital: journal.starting_capital == null ? null : Number(journal.starting_capital),
    breakEvenMethod: journal.break_even_method,
    breakEvenValue: journal.break_even_value == null ? null : Number(journal.break_even_value),
    riskCapital: journal.risk_capital ?? "starting",
    currentBalance: journal.current_balance == null ? null : Number(journal.current_balance),
    // Optional built-in trade fields the trader deleted with their values.
    deletedFields: Array.isArray(journal.deleted_fields) ? journal.deleted_fields : [],
    metadataConflicts: JSON.stringify(reviewed) === JSON.stringify(local) ? [] : metadataConflicts(journal, local),
  };
}

export const JournalContext = createContext(null);

export function JournalProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const scopeKey = `journal_scope_${user?.id ?? "anonymous"}`;
  const settingsId = location.pathname.match(/^\/journals\/([^/]+)\/settings$/)?.[1];
  let savedScope = "all";
  try { savedScope = localStorage.getItem(scopeKey) ?? localStorage.getItem("last_journal_id") ?? "all"; } catch { /* URL still works without storage. */ }
  const journalScope = settingsId ?? readScope(new URLSearchParams(location.search).get("journal"), savedScope);

  let savedType = "trading";
  try { savedType = localStorage.getItem(`${scopeKey}_type`) ?? "trading"; } catch { /* URL scope still works. */ }
  const requestedType = new URLSearchParams(location.search).get("journal_type") ?? savedType;
  const journalTypeFilter = requestedType === "backtest" ? "backtest" : requestedType === "all" && location.pathname === "/trades" ? "all" : "trading";
  useEffect(() => {
    if (!isAuthenticated) return;
    try { localStorage.setItem(`${scopeKey}_type`, journalTypeFilter); } catch { /* Local preference is optional. */ }
  }, [journalTypeFilter, scopeKey, isAuthenticated]);

  const [journals, setJournals] = useState([]);
  const activeJournal = journalScope === "all" ? null : journals.find(journal => String(journal.id) === journalScope) ?? null;
  const activeJournals = journals.filter(journal => !journal.is_archived);
  useEffect(() => {
    if (!isAuthenticated) return;
    try { localStorage.setItem(scopeKey, journalScope); } catch { /* URL remains authoritative. */ }
    if (/^\/(dashboard|trades|analytics|coach|journals|settings)(\/|$)/.test(location.pathname)) {
      const params = new URLSearchParams(location.search);
      if (params.get("journal") !== journalScope) {
        params.set("journal", journalScope);
        navigate(`${location.pathname}?${params}`, { replace: true });
      }
    }
  }, [journalScope, scopeKey, isAuthenticated, location.pathname, location.search, navigate]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyticsVersion, setAnalyticsVersion] = useState(0);

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setJournals([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchWorkspaces();
      const enriched = list.map(enrichJournal);

      setJournals(enriched);

    } catch (err) {
      setError(err?.response?.data?.detail ?? err.message ?? "Failed to load journals");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Bootstrap asynchronous journal loading when authentication changes.
    load();
  }, [load]);

  const selectJournal = useCallback((journal) => {
    const next = journal ? String(journal.id) : "all";
    // Settings belong to a specific journal. All journals returns to management.
    const path = settingsId ? (journal ? `/journals/${journal.id}/settings` : "/journals") : location.pathname;
    navigate(scopeHref(path, next, location.search));
  }, [navigate, location.pathname, location.search, settingsId]);

  const createJournal = useCallback(
    async (payload) => {
      const created = await apiCreate(journalPayload(payload));
      const enriched = enrichJournal(created);
      setJournals((prev) => [...prev, enriched]);
      return enriched;
    },
    [],
  );

  const renameJournal = useCallback(
    async (id, name) => {
      const updated = await apiUpdate(id, { name });
      const enriched = enrichJournal(updated);
      setJournals((prev) => prev.map((j) => (j.id === id ? enriched : j)));
      return enriched;
    },
    [],
  );

  const updateJournal = useCallback(
    async (id, payload) => {
      const updated = await apiUpdate(id, journalPayload(payload));
      clearQueryCache();
      const enriched = enrichJournal(updated);
      setJournals((prev) => prev.map((j) => (j.id === id ? enriched : j)));
      if (payload.displayUnit == null) setAnalyticsVersion((v) => v + 1);
      return enriched;
    },
    [],
  );

  const setSyntheticData = useCallback(async (id, enabled) => {
    const result = enabled ? await apiEnableSynthetic(id) : await apiDisableSynthetic(id);

    clearQueryCache();
    const patch = { synthetic_data_enabled: !!result.enabled };
    setJournals((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    setAnalyticsVersion((v) => v + 1);
    return result;
  }, []);

  const deleteJournal = useCallback(
    async (id) => {
      await apiDelete(id);
      clearQueryCache();
      try {
        localStorage.removeItem(metaKey(id));
      } catch {
        /* Storage may be unavailable in private browsing. */
      }
      const remaining = journals.filter((j) => j.id !== id);
      setJournals(remaining);
      if (activeJournal?.id === id) navigate(scopeHref("/journals", "all"), {replace: true});
    },
    [activeJournal?.id, journals, navigate],
  );

  const resolveMetadata = useCallback(async (id, useLocal) => {
    const local = loadMeta(id);
    if (useLocal) await apiUpdate(id, journalPayload(local));
    // Retain the original local-only configuration as a recovery copy.
    // A changed local snapshot triggers review again; failed writes never acknowledge it.
    localStorage.setItem(`journal_meta_reviewed_${id}`, JSON.stringify(local));
    await load();
  }, [load]);

  const refreshAnalytics = useCallback(() => { clearQueryCache(); setAnalyticsVersion(version => version + 1); }, []);

  const value = {
    // Primary journal API
    journals,
    activeJournals,
    journalScope,
    journalTypeFilter,
    resolveMetadata,
    activeJournal,
    selectJournal,
    createJournal,
    renameJournal,
    updateJournal,
    deleteJournal,
    setSyntheticData,
    refetchJournals: load,
    loading,
    error,
    analyticsVersion,
    refreshAnalytics,
    // Backward-compat aliases so existing hooks (useTrades, useHubAnalytics, etc.)
    // continue to work without modification
    workspaces: journals,
    activeWorkspace: activeJournal,
    selectWorkspace: selectJournal,
    createWorkspace: createJournal,
    renameWorkspace: renameJournal,
    deleteWorkspace: deleteJournal,
    refetchWorkspaces: load,
  };

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}
