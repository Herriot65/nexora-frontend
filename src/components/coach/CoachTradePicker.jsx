import { useLanguage } from "@/i18n/useLanguage";
import { getLanguage, translate as t } from "@/i18n/language";
import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { fetchTrades } from "@/api/trades.api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { apiError, fieldClass } from "./coachConfiguration";

export default function CoachTradePicker({ journalId, timezone, onSelect, onClose }) {
  useLanguage();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [request, setRequest] = useState(null);
  const [retry, setRetry] = useState(0);
  const requestKey = JSON.stringify([journalId, page, query, retry]);
  const loading = request?.key !== requestKey;
  const result = loading ? null : request.result;
  const error = loading ? "" : request.error;
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await fetchTrades(journalId, { page, page_size: 20, compact: "1", search: query.trim(), ordering: "-entry_datetime,-id" });
        if (!cancelled) setRequest({ key: requestKey, result: Array.isArray(data) ? { results: data, count: data.length } : data, error: "" });
      } catch (err) { if (!cancelled) setRequest({ key: requestKey, result: null, error: apiError(err) }); }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [journalId, page, query, requestKey]);
  const rows = result?.results || [];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="coach-dialog sm:max-w-xl"><DialogHeader><DialogTitle>{t("Choose a trade")}</DialogTitle><DialogDescription>{t("Pick a trade from this journal. Its date, notes, and attachments will be available to your coach.")}</DialogDescription></DialogHeader>
    <label className="relative block"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><span className="sr-only">{t("Search trades")}</span><input autoFocus className={`${fieldClass} pl-9`} value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder={t("Search by instrument or journal notes…")} /></label>
    <div className="max-h-[45dvh] space-y-2 overflow-y-auto" aria-busy={loading}>
      {loading ? <p role="status" className="flex items-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{t("Finding your trades…")}</p> : error ? <div role="alert"><p className="text-sm text-destructive">{error}</p><Button className="mt-2" variant="outline" onClick={() => setRetry(value => value + 1)}>{t("Try again")}</Button></div> : !rows.length ? <p className="py-8 text-center text-sm text-muted-foreground">{query ? t("No matching trades. Try another symbol or a word from your notes.") : t("No trades in this journal yet. You can still ask your coach to help with preparation or a trading goal.")}</p> : rows.map(trade => <button type="button" key={trade.id} onClick={() => onSelect(trade)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary">
        <span><span className="text-sm font-medium">{trade.asset?.symbol || trade.asset} · {trade.side}</span><span className="mt-1 block text-xs text-muted-foreground">{new Date(trade.entry_datetime).toLocaleString(getLanguage(), { timeZone: timezone, dateStyle: "medium", timeStyle: "short" })}</span></span>
        <span className="shrink-0 text-right"><span className="text-sm font-medium">{trade.pnl_r == null ? t("Open") : `${Number(trade.pnl_r) > 0 ? "+" : ""}${Number(trade.pnl_r).toFixed(2)} R`}</span><span className="mt-1 block text-[11px] text-muted-foreground">{t("Trade #")}{trade.id}</span></span>
      </button>)}
    </div>
    <div className="flex items-center justify-between gap-2"><Button variant="outline" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)}>{t("Previous")}</Button><span className="text-xs text-muted-foreground">{t("Page")} {page}</span><Button variant="outline" disabled={loading || !(result?.next || (page * 20 < (result?.count || 0)))} onClick={() => setPage(value => value + 1)}>{t("Next")}</Button></div>
  </DialogContent></Dialog>;
}
