import { useContext, useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { prepareImage } from "@/lib/prepareImage";
import { deleteScreenshot, fetchScreenshots, uploadScreenshot } from "@/api/trades.api";
import { CustomFieldContext } from "./customFieldContext";

/** An Images custom field: pictures upload right away and are tagged with the field, so they stay out of the notes sections. */
export default function CustomImagesField({ definition, value, onChange, label }) {
  useLanguage();
  const { journalId, getTradeId } = useContext(CustomFieldContext);
  const tradeId = getTradeId?.();
  const ids = Array.isArray(value) ? value : [];
  const [images, setImages] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const section = `field:${definition.id}`;
  useEffect(() => {
    if (!journalId || !tradeId || !ids.length) return;
    let cancelled = false;
    fetchScreenshots(journalId, tradeId).then(list => {
      if (!cancelled) setImages(Object.fromEntries(list.filter(item => item.section === section).map(item => [item.id, item.image_url])));
    }).catch(() => {});
    return () => { cancelled = true; };
  // Loading once per trade is enough; new uploads add their own URLs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journalId, tradeId, section]);
  async function add(files) {
    if (!files?.length || !tradeId) return;
    setBusy(true); setError("");
    const added = [];
    try {
      for (const file of [...files].slice(0, 20 - ids.length)) {
        const prepared = await prepareImage(file);
        const uploaded = await uploadScreenshot(journalId, tradeId, prepared.file, section);
        added.push(uploaded.id);
        setImages(current => ({ ...current, [uploaded.id]: uploaded.image_url }));
      }
    } catch (err) {
      setError(err?.response?.data?.error ?? err.message ?? t("Upload failed."));
    } finally {
      if (added.length) onChange([...ids, ...added]);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }
  async function remove(id) {
    setError("");
    try { await deleteScreenshot(journalId, tradeId, id); } catch (err) { setError(err.message ?? t("Unable to remove the image.")); return; }
    onChange(ids.filter(item => item !== id));
  }
  if (!tradeId) return <p className="flex min-h-10 items-center text-xs text-zinc-500">{t("Save the trade once to add images here.")}</p>;
  return <div className="space-y-2">
    {ids.length > 0 && <div className="grid grid-cols-3 gap-2 min-[480px]:grid-cols-4">
      {ids.map(id => <figure key={id} className="group relative aspect-video overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/60">
        {images[id] ? <a href={images[id]} target="_blank" rel="noopener noreferrer"><img src={images[id]} alt={`${label} ${id}`} className="size-full object-cover" /></a> : <span className="block size-full animate-pulse" />}
        <button type="button" aria-label={`${t("Remove image")} ${id}`} onClick={() => remove(id)} className="absolute right-1 top-1 rounded-md bg-black/60 p-1 text-white opacity-80 hover:opacity-100"><X className="size-3.5" /></button>
      </figure>)}
    </div>}
    <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={event => add(event.target.files)} aria-label={`${t("Add images to")} ${label}`} />
    <button type="button" disabled={busy || ids.length >= 20} onClick={() => inputRef.current?.click()} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-dashed border-zinc-800 px-3 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200 disabled:opacity-40">
      <ImagePlus className="size-3.5" />{busy ? t("Uploading...") : t("Add images")}
    </button>
    {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
  </div>;
}
