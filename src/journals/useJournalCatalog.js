import { useState, useCallback, useMemo, useEffect } from "react";

import { USE_MOCK } from "@/mocks/mockData";
import {
  fetchCatalog,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
} from "@/api/journals.api";

// ── Default labels / symbols ──────────────────────────────────────────────────

const DEFAULT_ASSETS = [
  "EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD",
  "XAUUSD", "XAGUSD", "NAS100", "US30", "US500", "GER40", "UK100",
];
// Default objects with stable IDs (index + 1).
// IMPORTANT: must stay in sync with MOCK_*_CATALOG arrays in mockData.js.
export const DEFAULT_ASSET_OBJECTS   = DEFAULT_ASSETS.map((symbol, i) => ({ id: i + 1, symbol }));

// ── localStorage helpers (mock mode only) ─────────────────────────────────────

const assetsKey  = (id) => `journal_assets_${id}`;

// Reads {id, symbol} objects, migrating old plain-string arrays on first read.
function readAssetList(key, defaults) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaults;
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return defaults;
    return data.map((item, i) =>
      typeof item === "string" ? { id: i + 1, symbol: item } : item
    );
  } catch { return defaults; }
}

function writeList(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* ignore quota errors */ }
}

// Normalize paginated or plain array responses from the API.
function toArray(data) {
  return Array.isArray(data) ? data : (data?.results ?? []);
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useJournalCatalog(journalId) {
  const [assetObjects,   setAssetObjects]   = useState(() =>
    USE_MOCK ? readAssetList(assetsKey(journalId),   DEFAULT_ASSET_OBJECTS)   : []
  );
  // loading is only meaningful in real-API mode; starts true if journalId is already known
  const [loading, setLoading] = useState(!USE_MOCK && !!journalId);

  // ── Real API: fetch all catalogs when journalId changes ───────────────────────
  useEffect(() => {
    if (USE_MOCK || !journalId) return;
    let cancelled = false;
    setLoading(true); // eslint-disable-line react-hooks/set-state-in-effect
    fetchCatalog(journalId, "assets")
      .then((assets) => {
        if (!cancelled) setAssetObjects(toArray(assets));
      })
      .catch(() => { /* catalogs remain empty on error */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [journalId]);

  // ── String arrays for pickers (unchanged external interface) ─────────────────
  const assets      = useMemo(() => assetObjects.map((a) => a.symbol),  [assetObjects]);

  // ── ID maps (display-string → backend id) for submit transformation ──────────
  const assetMap   = useMemo(() => new Map(assetObjects.map((a) => [a.symbol, a.id])),  [assetObjects]);

  // ── Asset CRUD ────────────────────────────────────────────────────────────────

  const addAsset = useCallback(async (symbol) => {
    const n = symbol.trim().toUpperCase();
    if (!n) return;
    if (USE_MOCK) {
      setAssetObjects((prev) => {
        if (prev.some((a) => a.symbol === n)) return prev;
        const next = [...prev, { id: Date.now(), symbol: n }].sort((a, b) => a.symbol.localeCompare(b.symbol));
        writeList(assetsKey(journalId), next);
        return next;
      });
    } else {
      const item = await createCatalogItem(journalId, "assets", { symbol: n });
      setAssetObjects((prev) => {
        if (prev.some((a) => a.id === item.id)) return prev;
        return [...prev, item].sort((a, b) => a.symbol.localeCompare(b.symbol));
      });
    }
  }, [journalId]);

  const removeAsset = useCallback(async (value) => {
    const item = assetObjects.find(item => item.symbol === value);
    if (!item) return;
    if (!USE_MOCK) await deleteCatalogItem(journalId, "assets", item.id);
    setAssetObjects(prev => {
      const next = prev.filter(entry => entry.id !== item.id);
      if (USE_MOCK) writeList(assetsKey(journalId), next);
      return next;
    });
  }, [journalId, assetObjects]);

  const updateAsset = useCallback(async (oldValue, newValue) => {
    const n = newValue.trim().toUpperCase();
    const item = assetObjects.find(item => item.symbol === oldValue);
    if (!n || !item || n === oldValue) return;
    if (assetObjects.some(entry => entry.id !== item.id && entry.symbol.toLowerCase() === n.toLowerCase())) throw new Error("This option already exists.");
    const updated = USE_MOCK ? {...item, symbol: n} : await updateCatalogItem(journalId, "assets", item.id, {symbol:n});
    setAssetObjects(prev => {
      const next = prev.map(entry => entry.id === item.id ? updated : entry).sort((a,b) => a.symbol.localeCompare(b.symbol));
      if (USE_MOCK) writeList(assetsKey(journalId), next);
      return next;
    });
  }, [journalId, assetObjects]);

  // ── Public API ────────────────────────────────────────────────────────────────

  return {
    assets, assetObjects, assetMap, loading,
    addAsset, removeAsset, updateAsset,
  };
}
