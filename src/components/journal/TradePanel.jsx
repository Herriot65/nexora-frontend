import { useTradeDraft } from "@/hooks/useTradeDraft";
import { restoreDraftImages } from "@/lib/tradeDraftStore";
import { prepareImage } from "@/lib/prepareImage";
import { CustomFieldContext } from "./customFieldContext";
import { mapConcurrent } from "@/lib/mapConcurrent";
import EntrySectionHeader from "./EntrySectionHeader";
import EntryFieldActions from "./EntryFieldActions";
import EntryFieldPreferences from "./EntryFieldPreferences";
import { imageSectionOwners, restoreImageLayout, serializeImageLayout, serializeImageNotes, serializeImageDetails } from "@/lib/imageLayout";
import { useEntryFieldPreferences } from "@/hooks/useEntryFieldPreferences";
import { useOptionAppearance } from "@/hooks/useOptionAppearance";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { cloneElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./trade-panel.css";
import TradeQualityInput from "./TradeQualityInput";
import TradePnlInput from "./TradePnlInput";
import TradeRiskInput from "./TradeRiskInput";
import { useAuth } from "@/auth/useAuth";
import { useJournal } from "@/journals/useJournal";
import { getUserTimezone } from "@/lib/timezone";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, Star, Hash } from "lucide-react";
import { fieldIcon } from "./fieldTypeIcons";
import FieldModeToggle from "./FieldModeToggle";
import { UNIT_OPTIONS, tradeAmount } from "@/lib/analytics";

import { tradeSchema } from "@/schemas/tradeSchema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SetupOptionManager from "./SetupOptionManager";
import { useSetupOptions } from "@/hooks/useSetupOptions";
import TimeframeField from "./TimeframeField";
import OptionCombobox from "./OptionCombobox";
import TradeExitReason from "./TradeExitReason";
import FieldInfo from "./FieldInfo";
import TradeFieldList from "./TradeFieldList";
import { FieldReorderContext } from "./fieldReorderContext";
import PropertyComment from "./PropertyComment";
import PropertyLabel from "./PropertyLabel";
import TradeFieldDragHandle from "./TradeFieldDragHandle";
import TradeSideField from "./TradeSideField";
import { findRoleField, isExitReasonField, sideFieldDirection } from "@/lib/tradeCustomFields";
import DateTimePicker from "@/components/ui/date-time-picker";
import {
  toTradeDateTimeInput as toInputDt,
  fromTradeDateTimeInput as fromInputDt,
  newTradeEntry,
  sameDayExit,
} from "@/lib/tradeDateTime";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetBody,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import TradeCustomFields, { AddCustomFieldButton } from "./TradeCustomFields";
import { useTradeCustomFields } from "@/hooks/useTradeCustomFields";
import TagPicker from "./TagPicker";
import TagManager from "./TagManager";
import AssetCombobox from "./AssetCombobox";
import AssetLabel from "./AssetLabel";
import CatalogCombobox from "./CatalogCombobox";
import RichNotesEditor from "@/components/notes/RichNotesEditor";
import { documentFromText, documentText } from "@/lib/noteDocument";
import TradeNotesEditor, { DEFAULT_SECTIONS } from "./TradeNotesEditor";
import { uploadScreenshot, updateScreenshotWidth, deleteScreenshot, fetchTrade } from "@/api/trades.api";

// ─── Options ──────────────────────────────────────────────────────────────────

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Each pair keeps the value that was given (typed, or sent by an integration) and leaves the other
// empty, so the form edits what was entered and the server works out the rest.
function moneyDefaults(trade) {
  const riskGiven = trade.risk_input === "AMOUNT";
  // Older imports stored the broker's profit with no risk; that money is the known result.
  const pnlGiven = trade.pnl_input === "AMOUNT" || (trade.pnl_amount != null && trade.risk_amount == null);
  return {
    risk_percent: riskGiven ? "" : (trade.risk_percent ?? ""),
    risk_amount: riskGiven ? (trade.risk_amount ?? "") : "",
    pnl_r: pnlGiven ? "" : (tradeAmount(trade, "R") ?? ""),
    pnl_amount: pnlGiven ? (trade.pnl_amount ?? "") : "",
  };
}

// Risk in money, from the amount typed or from the % and the capital; null while unknown.
function riskMoney(percent, amount, capital) {
  if (amount !== "" && amount != null && Number(amount) > 0) return Number(amount);
  if (percent !== "" && percent != null && Number(percent) > 0 && capital > 0) return capital * Number(percent) / 100;
  return null;
}

const MONEY_FIELDS = ["risk_percent", "risk_amount", "pnl_r", "pnl_amount"];
const moneyNumber = value => (value === "" || value == null ? null : Number(Number(value).toFixed(6)));

// Sends one value of each pair. An edit that leaves risk and PnL alone sends neither, so saving an
// older trade for another change does not rewrite its result.
function moneyPayload(values, original) {
  if (original && MONEY_FIELDS.every(key => moneyNumber(values[key]) === moneyNumber(original[key]))) return {};
  return {
    ...(moneyNumber(values.risk_amount) !== null ? { risk_amount: moneyNumber(values.risk_amount) } : { risk_percent: moneyNumber(values.risk_percent) }),
    ...(moneyNumber(values.pnl_amount) !== null ? { pnl_amount: moneyNumber(values.pnl_amount) } : { pnl_r: moneyNumber(values.pnl_r) }),
  };
}

function tradeToDefaults(trade, timezone = "UTC", withTime = true) {
  if (!trade) {
    return {
      asset: "",
      side: "",
      entry_datetime: newTradeEntry(timezone, withTime),
      exit_datetime: "",
      risk_percent: "",
      risk_amount: "",
      pnl_r: "",
      pnl_amount: "",
      commission: "",
      swap: "",
      reference_timeframe: "",
      trade_score: "",
      opportunity_timeframe: "",
      entry_timeframe: "",
      trend_direction: "",
      setup: "",
      session: "",
      emotions: [],
      mistakes: [],
      notes: "",
      custom_fields: {},
    };
  }
  // Handle asset: {id, symbol} (API) or string (legacy mock)
  const asset =
    trade.asset && typeof trade.asset === "object" ? trade.asset.symbol : (trade.asset ?? "");
  // Handle emotions: [{id, label}] (API) or string[] or single legacy string
  const emotions = Array.isArray(trade.emotions)
    ? trade.emotions.map((e) => (typeof e === "object" ? e.label : e))
    : trade.emotion
      ? [trade.emotion]
      : [];
  // Handle mistakes: [{id, label}] (API) or string[]
  const mistakes = Array.isArray(trade.mistakes)
    ? trade.mistakes.map((m) => (typeof m === "object" ? m.label : m))
    : [];
  // Handle setup: {id, label} (API) or string (legacy mock)
  const setup =
    trade.setup && typeof trade.setup === "object" ? trade.setup.label : (trade.setup ?? "");
  return {
    asset,
    side: trade.side ?? "BUY",
    entry_datetime: toInputDt(trade.entry_datetime, timezone),
    exit_datetime: toInputDt(trade.exit_datetime, timezone),
    ...moneyDefaults(trade),
    commission: trade.commission ?? "",
    swap: trade.swap ?? "",
    reference_timeframe: trade.reference_timeframe ?? "",
    trade_score: trade.trade_score ?? "",
    opportunity_timeframe: trade.opportunity_timeframe ?? "",
    entry_timeframe: trade.entry_timeframe ?? "",
    trend_direction: trade.trend_direction ?? "",
    setup,
    session: trade.session ?? "",
    emotions,
    mistakes,
    notes: trade.notes_document?.version === 1 ? documentText(trade.notes_document.general) : trade.notes ?? "",
    custom_fields: trade.custom_fields ?? {},
  };
}

// Rebuild notesSections from backend screenshots, preserving default section order.
// Each screenshot carries a `section` string (its section title); nulls fall into
// the first default section.
function buildSections(screenshots = [], document = {}) {
  const sections = document.version === 1 && document.sections?.length ? document.sections : DEFAULT_SECTIONS;
  const restored = sections.map(s => ({...s, text: documentText(s.content) || s.text || "", images: []}));
  const owners = imageSectionOwners(sections);
  for (const sc of screenshots) {
    // Pictures of an Images custom field belong to that field, not to a notes section.
    if (String(sc.section ?? "").startsWith("field:")) continue;
    const owner = sections.find(section => section.id === owners.get(String(sc.id)));
    const title = owner?.title ?? sc.section ?? DEFAULT_SECTIONS[0].title;
    let section = owner ? restored.find(item => item.id === owner.id) : restored.find(item => item.title === title);
    if (!section) {
      section = {id:`section-${title}`,title,text:"",images:[]};
      restored.push(section);
    }
    section.images.push({
      id: sc.id,
      name: `screenshot-${sc.id}`,
      preview: sc.image_url,
      file: null,
      screenshotId: sc.id,
      afterContent: section.image_notes?.[String(sc.id)],
      ...section.image_details?.[String(sc.id)],
      width: sc.display_width ?? 100,
      savedWidth: sc.display_width ?? 100,
      savedSection: sc.section ?? DEFAULT_SECTIONS[0].title,
    });
  }
  return restored.map(section => ({...section,images:restoreImageLayout(section.images,section.image_layout)}));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// Label row with optional action button on the right
function F({ label, error, children, span2 = false, action, id, fullWidth = false, hint }) {
  useLanguage();
  const property=useContext(FieldReorderContext);
  return (
    <div className={`trade-property min-w-0 space-y-1.5${span2 ? " col-span-full" : ""}${fullWidth ? " trade-property-document" : ""}`}>
      <div className="trade-property-heading flex min-h-6 items-center justify-between gap-2">
        <TradeFieldDragHandle/>
        <label htmlFor={id} className="sr-only">{property?.displayLabel??t(label)}</label>
        {action?cloneElement(action,{triggerLabel:property?.displayLabel??t(label)}):<EntryFieldActions id={property?.id??id} label={label} triggerLabel={property?.displayLabel??t(label)} onRename={property?.setLocalLabel}/>}
        {hint && <FieldInfo label={`${String(label).replace(/\s*\*$/, "")} info`}>{hint}</FieldInfo>}
        <PropertyComment/>
      </div>
      <div className="trade-property-value min-w-0">{children}</div>
      {error && <p className="trade-property-error text-xs text-red-400">{t(error)}</p>}
    </div>
  );
}

// Number input prefixed with the originating journal currency
function DollarInput({ className = "", currency = "$", ...props }) {
  useLanguage();
  return (
    <div className="trade-dollar-input relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
        {currency}
      </span>
      <Input
        type="number"
        step="0.01"
        className={`h-9 border-zinc-800 bg-zinc-900/60 ${currency === "$" ? "pl-6" : "pl-12"} text-sm focus-visible:ring-zinc-400/40 ${className}`}
        {...props}
      />
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TradePanel({
  mode,
  trade,
  open,
  onClose,
  onSave,
  onDelete,
  onFieldsChanged,
  catalog,
  journalId,
  journal: originJournal,
  defaultUnit = "R",
}) {
  useLanguage();
  const flatEntry = true;
  const entryFields = useEntryFieldPreferences(journalId);
  const [customizingSection, setCustomizingSection] = useState(null);
  const [saveConfigurationOpen, setSaveConfigurationOpen] = useState(false);
  const [configurationScope, setConfigurationScope] = useState("journal");
  const [exitPending, setExitPending] = useState(false);
  const pendingExit = useRef(null);
  const [configurationNotice, setConfigurationNotice] = useState(null);
  useEffect(() => {
    if (!configurationNotice) return;
    const timer = setTimeout(() => setConfigurationNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [configurationNotice]);
  const draftFlush = useRef(null);
  const tradeChanges=useRef(false);
  const exiting=useRef(false);
  const [draftExitOpen,setDraftExitOpen]=useState(false);
  const pendingDraftExit=useRef(null);
  const continueExit = async action => {
    if(entryFields.saving)return;
    if(!entryFields.dirty){await action();return;}
    pendingExit.current=action;
    setExitPending(true);
    setSaveConfigurationOpen(true);
  };
  const requestExit = async (action = onClose, save=false) => {
    if (isSubmitting || exiting.current) return;
    exiting.current=true;
    try {
    if(save){await continueExit(action);return;}
    if(tradeChanges.current){pendingDraftExit.current=action;setDraftExitOpen(true);return;}
    await continueExit(action);
    } finally {exiting.current=false;}
  };
  const dismissConfiguration = () => {
    if (entryFields.saving) return;
    setSaveConfigurationOpen(false);
    setExitPending(false);
    pendingExit.current = null;
  };
  const toggleCustomization = section => {
    if (section === null && entryFields.dirty) {
      setExitPending(false);
      pendingExit.current = null;
      setSaveConfigurationOpen(true);
    } else setCustomizingSection(section);
  };
  const saveConfiguration = async () => {
    if (await entryFields.save(configurationScope)) {
      const action = pendingExit.current;
      setSaveConfigurationOpen(false);
      setExitPending(false);
      pendingExit.current = null;
      setCustomizingSection(null);
      setConfigurationNotice({message:t(configurationScope === "future" ? "Layout saved for this journal and future journals." : "Layout saved for this journal.")});
      action?.();
    }
  };
  const discardConfiguration = () => {
    const action = pendingExit.current;
    entryFields.discard();
    dismissConfiguration();
    setCustomizingSection(null);
    action?.();
  };
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setCustomizingSection(null);
  }
  const isEdit = mode === "edit";
  const [manageOptions, setManageOptions] = useState(null);
  const { options: trendOptions, archived: archivedTrends, add: addTrend, update: updateTrend, remove: removeTrend, restore: restoreTrend } = useSetupOptions("trends", journalId);
  const { options: sessionOptions, archived: archivedSessions, add: addSession, update: updateSession, remove: removeSession, restore: restoreSession } = useSetupOptions("sessions", journalId);
  const auth = useAuth();
  const timezone = auth?.user?.timezone || getUserTimezone();
  const journalContext = useJournal();
  const journal = originJournal ?? journalContext?.activeJournal ?? journalContext?.activeWorkspace;
  const currencyCode = journal?.currency || "USD";
  const currencyLabel = currencyCode === "USD" ? "$" : currencyCode;
  // A saved trade keeps the capital it was measured against. A new trade uses the journal's choice:
  // the starting capital, or the current balance (the server works out the exact balance at its entry).
  const balanceMode = (journal?.riskCapital ?? journal?.risk_capital) === "balance";
  const capital = Number(
    trade && Object.hasOwn(trade, "capital_basis")
      ? trade.capital_basis
      : balanceMode && (journal?.currentBalance ?? journal?.current_balance) != null
        ? (journal.currentBalance ?? journal.current_balance)
        : (journal?.startingCapital ?? journal?.starting_capital ?? 0),
  );
  const customFields = useTradeCustomFields(journalId, { enabled: open });
  const extraCustomFields = customFields.fields.filter(field=>!isExitReasonField(field)&&!sideFieldDirection(field));
  // With a role the field can be renamed on the server, so its label is shown as saved.
  const exitReasonField = findRoleField(customFields.fields, "exit_reason");
  const [exitReasonSaving, setExitReasonSaving] = useState(false);
  const [propertySaving,setPropertySaving]=useState(false);

  const [uploadStates,setUploadStates]=useState({});
  const uploadBusy=useRef(new Set());
  const [notesSections, setNotesSections] = useState(() => buildSections(trade?.screenshots, trade?.notes_document));
  const [generalDocument, setGeneralDocument] = useState(() => trade?.notes_document?.general ?? documentFromText(trade?.notes));
  const notesLatest=useRef(notesSections),generalLatest=useRef(generalDocument);
  useLayoutEffect(()=>{notesLatest.current=notesSections;generalLatest.current=generalDocument;});
  const savedDraftId = useRef(null);
  const updateFieldRef = useRef(null);
  const convertRef = useRef(null);
  const customFieldContext = useMemo(() => ({ journalId, getTradeId: () => savedDraftId.current ?? trade?.id ?? null, fields: customFields.fields, updateField: (id, changes) => updateFieldRef.current(id, changes), convertBuiltIn: (id, changes) => convertRef.current(id, changes) }), [journalId, trade?.id, customFields.fields]);

  const [removedImageIds,setRemovedImageIds]=useState([]);
  const notesDirty = useRef(false);
  const [draftContentChanged,setDraftContentChanged]=useState(false);
  const hydratedDraft = useRef(null);
  // Include time: on by default; a journal can switch the trade's clock off and keep dates only.
  const {metadata:propertyMeta,setOption:setPropertyOption}=useOptionAppearance('__properties__');
  const tradeTime=!propertyMeta.entry_datetime?.noTime;
  const tradeTimeRef=useRef(tradeTime);
  useLayoutEffect(()=>{tradeTimeRef.current=tradeTime;},[tradeTime]);
  const formBaseline=useRef(tradeToDefaults(trade,timezone,tradeTime));
  const [draftSource, setDraftSource] = useState({ open, tradeId: trade?.id, mode });
  // A new draft must not retain the previous trade's attachments.
  if (draftSource.open !== open || draftSource.tradeId !== trade?.id || draftSource.mode !== mode) {
    setDraftSource({ open, tradeId: trade?.id, mode });
    if (open) {
      setNotesSections(buildSections(trade?.screenshots, trade?.notes_document));
      setGeneralDocument(trade?.notes_document?.general ?? documentFromText(trade?.notes));
      setUploadStates({});

    }
  }
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [manageAssetsOpen, setManageAssetsOpen] = useState(false);
  const [manageEmotionsOpen, setManageEmotionsOpen] = useState(false);
  const [manageMistakesOpen, setManageMistakesOpen] = useState(false);
  const [manageSetupsOpen, setManageSetupsOpen] = useState(false);
  const [panelWidth, setPanelWidth] = useState(560);
  // The journal's entry defaults pick each field's starting unit and rating style; the
  // per-field toggles below change only the trade being edited. Older journals without
  // these settings fall back to the table's display unit and the account rating style.
  const unitDefaults = {
    pnl: (() => {
      const unit = ["R", "USD", "PCT"].includes(journal?.entry_pnl_unit) ? journal.entry_pnl_unit : defaultUnit;
      // A saved money result with no risk cannot be shown in R: open it in money.
      return unit === "R" && trade && moneyDefaults(trade).pnl_amount !== "" && trade.risk_amount == null ? "USD" : unit;
    })(),
    risk: (() => {
      const unit = ["PCT", "USD"].includes(journal?.entry_risk_unit) ? journal.entry_risk_unit : defaultUnit === "USD" ? "USD" : "PCT";
      return unit === "PCT" && trade?.risk_input === "AMOUNT" && !(Number(trade.capital_basis) > 0) ? "USD" : unit;
    })(),
    rating: ["score", "stars"].includes(journal?.rating_style) ? journal.rating_style : auth?.user?.rating_style === "stars" ? "stars" : "score",
  };
  const [pnlUnit, setPnlUnit] = useState(unitDefaults.pnl);
  const [riskUnit, setRiskUnit] = useState(unitDefaults.risk);
  const draftOwner=auth?.user?.id ?? auth?.user?.email ?? 'browser';
  const newDraftStorageKey=`trade-new-draft:${draftOwner}:${journalId}`;
  const makeNewDraftInstance=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const readNewDraftInstance=()=>{try{const stored=localStorage.getItem(newDraftStorageKey);if(stored)return stored;const created=makeNewDraftInstance();localStorage.setItem(newDraftStorageKey,created);return created;}catch{return makeNewDraftInstance();}};
  const [newDraftSource,setNewDraftSource]=useState(()=>({key:newDraftStorageKey,id:readNewDraftInstance()}));
  if(newDraftSource.key!==newDraftStorageKey)setNewDraftSource({key:newDraftStorageKey,id:readNewDraftInstance()});
  const newDraftInstance=newDraftSource.id;
  const rotateNewDraft=()=>{const id=makeNewDraftInstance();try{localStorage.setItem(newDraftStorageKey,id);}catch{/* The in-memory identity still rotates. */}setNewDraftSource({key:newDraftStorageKey,id});};
  const [ratingStyle, setRatingStyle] = useState(unitDefaults.rating);
  const unitSignature = `${unitDefaults.pnl}:${unitDefaults.risk}:${unitDefaults.rating}`;
  const [unitSource, setUnitSource] = useState({ open, trade, unitSignature });
  if (unitSource.open !== open || unitSource.trade !== trade || unitSource.unitSignature !== unitSignature) {
    setUnitSource({ open, trade, unitSignature });
    if (open) {
      setPnlUnit(unitDefaults.pnl);
      setRiskUnit(unitDefaults.risk);
      setRatingStyle(unitDefaults.rating);
    }
  }
  const [resizing, setResizing] = useState(false);
  const resizeFrame = useRef(null);
  const resizeWidth = useRef(560);
  useEffect(() => () => cancelAnimationFrame(resizeFrame.current), []);

  function resizePanel(event) {
    const sheet = event.currentTarget.closest('[data-slot="sheet-content"]');
    resizeWidth.current = Math.min(
      window.innerWidth,
      Math.min(1100, Math.max(420, window.innerWidth - event.clientX)),
    );
    cancelAnimationFrame(resizeFrame.current);
    resizeFrame.current = requestAnimationFrame(() => {
      sheet.style.maxWidth = `${resizeWidth.current}px`;
    });
  }

  function startResize(event) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  }

  function stopResize(event) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setResizing(false);
    setPanelWidth(resizeWidth.current);
  }

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    setError,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: (values, context, options) => zodResolver(tradeSchema)(sameDayExit(values, tradeTime), context, options),
    defaultValues: tradeToDefaults(trade, timezone, tradeTime),
  });

  useEffect(() => {
    if (!open) { hydratedDraft.current = null; return; }
    const identity = `${mode}:${trade?.id ?? newDraftInstance}:${journalId}:${timezone}`;
    // A parent may refresh the same trade after the first save. Keep any
    // pending image layout changes intact so partial-save retries are safe.
    if (hydratedDraft.current === identity) return;
    hydratedDraft.current = identity;
    savedDraftId.current = null;
    setRemovedImageIds([]);
    notesDirty.current = false;
    setDraftContentChanged(false);
    formBaseline.current=tradeToDefaults(trade,timezone,tradeTimeRef.current);
    reset(formBaseline.current);
    if (mode === "edit" && trade?.id && journalId) {
      // The list endpoint doesn't include screenshots; fetch the detail to populate them.
      let cancelled = false;
      fetchTrade(journalId, trade.id)
        .then((full) => {
          if (!cancelled && !notesDirty.current) {
            setNotesSections(buildSections(full.screenshots, full.notes_document));
            setGeneralDocument(full.notes_document?.general ?? documentFromText(full.notes));
            setValue("notes", full.notes_document?.version === 1 ? documentText(full.notes_document.general) : full.notes ?? "");
            formBaseline.current={...formBaseline.current,notes:full.notes_document?.version === 1 ? documentText(full.notes_document.general) : full.notes ?? ""};
          }
        })
        .catch(() => {
          if (!cancelled) setNotesSections(buildSections(trade?.screenshots, trade?.notes_document));
        });
      return () => {
        cancelled = true;
      };
    }
  }, [open, trade, reset, mode, journalId, timezone, setValue, newDraftInstance]);

  const allValues=useWatch({control});
  // Entry and exit can be set together in the entry picker; the choice is remembered in this browser.
  const tradeTimeSwitch={value:tradeTime,onChange:on=>setPropertyOption('entry_datetime',{noTime:!on})};
  const [combinedDates,setCombinedDates]=useState(()=>{try{return localStorage.getItem('nexora_trade_combined_dates')==='1';}catch{return false;}});
  function changeCombinedDates(next){setCombinedDates(next);try{localStorage.setItem('nexora_trade_combined_dates',next?'1':'0');}catch{/* storage unavailable */}}
  const [hiddenFieldsSlot,setHiddenFieldsSlot]=useState(null);
  const mandatoryFieldsReady=Boolean(allValues.asset?.trim()&&fromInputDt(allValues.entry_datetime,timezone));
  const hasTradeChanges=isDirty||draftContentChanged||pnlUnit!==unitDefaults.pnl||riskUnit!==unitDefaults.risk||removedImageIds.length>0;
  useLayoutEffect(()=>{tradeChanges.current=hasTradeChanges;},[hasTradeChanges]);
  useEffect(()=>{
    if(!open||(!hasTradeChanges&&!entryFields.dirty))return;
    const warn=event=>{event.preventDefault();event.returnValue="";};
    window.addEventListener('beforeunload',warn);
    return()=>window.removeEventListener('beforeunload',warn);
  },[open,hasTradeChanges,entryFields.dirty]);
  const draft=useTradeDraft({open,cloudEnabled:!!auth?.user?.id,journalId,scope:mode==="edit"?String(trade?.id):"new",identity:`${draftOwner}:${journalId}:${mode}:${trade?.id ?? newDraftInstance}:${timezone}`,
    snapshot:{timezone,values:allValues,sections:notesSections,generalDocument,pnlUnit,riskUnit,removedImageIds,draftInstance:isEdit?String(trade?.id):newDraftInstance},
    getSavedTradeId:()=>savedDraftId.current,
    getHasChanges:()=>tradeChanges.current,
    onRestore:stored=>{if(!stored||(!isEdit&&stored.draftInstance!==newDraftInstance&&!stored.cloudRevision)){notesDirty.current=false;setDraftContentChanged(false);reset(tradeToDefaults(trade,timezone,tradeTimeRef.current));setNotesSections(buildSections(trade?.screenshots,trade?.notes_document));setGeneralDocument(trade?.notes_document?.general??documentFromText(trade?.notes));setRemovedImageIds([]);savedDraftId.current=null;return;}notesDirty.current=true;setDraftContentChanged(true);const values={...stored.values};if(stored.timezone&&stored.timezone!==timezone)for(const field of ['entry_datetime','exit_datetime']){const instant=fromInputDt(values[field],stored.timezone);if(instant)values[field]=toInputDt(instant,timezone);}reset(values);setNotesSections(restoreDraftImages(stored.sections));setGeneralDocument(stored.generalDocument);setPnlUnit(stored.pnlUnit);setRiskUnit(stored.riskUnit);setRemovedImageIds(stored.removedImageIds??[]);savedDraftId.current=stored.savedTradeId??null;},
  });
  useLayoutEffect(()=>{draftFlush.current=draft.flush;});

  const watchedEmotions = useWatch({ control, name: "emotions" }) ?? [];
  const watchedMistakes = useWatch({ control, name: "mistakes" }) ?? [];
  const watchedSide = useWatch({ control, name: "side" });
  const watchedRisk = useWatch({ control, name: "risk_percent" });
  const watchedRiskAmount = useWatch({ control, name: "risk_amount" });
  const watchedPnlAmount = useWatch({ control, name: "pnl_amount" });
  const knownRisk = riskMoney(watchedRisk, watchedRiskAmount, capital);
  const setMoney = patch => Object.entries(patch).forEach(([key, value]) => setValue(key, value, { shouldDirty: true, shouldValidate: true }));

  async function removeCustomField(id) {
    await customFields.remove(id);
    const values = { ...getValues("custom_fields") };
    delete values[String(id)];
    setValue("custom_fields", values, { shouldDirty: true });
  }

  // A type change also converts the value now in the form, saved or not.
  async function updateCustomField(id, changes) {
    if (!changes.field_type) return customFields.update(id, changes);
    const key = `custom_fields.${id}`, before = getValues(key) ?? null;
    const { value } = await customFields.update(id, { ...changes, value: before });
    if (JSON.stringify(before) !== JSON.stringify(value)) setValue(key, value ?? "", { shouldDirty: before !== null && before !== "", shouldValidate: true });
    onFieldsChanged?.();
  }
  // A built-in field's new type lives in a new custom field; the built-in one leaves the form, its values kept.
  async function convertBuiltIn(fieldId, changes) {
    const { field, value } = await customFields.convert({ ...changes, field: fieldId, ...(trade?.id ? { trade: Number(trade.id) } : {}) });
    if (value !== null && value !== undefined) setValue(`custom_fields.${field.id}`, value, { shouldDirty: false });
    await entryFields.hide(fieldId);
    onFieldsChanged?.();
    return field;
  }
  useLayoutEffect(() => { updateFieldRef.current = updateCustomField; convertRef.current = convertBuiltIn; });

  function imageState(id,patch){setUploadStates(states=>({...states,[id]:{...states[id],...patch}}));}
  async function saveImage(section,image,tradeId) {
    imageState(image.id,{phase:image.file?'optimizing':'uploading',percent:0,error:null});
    try {
      let updated=image;
      if(image.file) {
        const prepared=image.cloudFile?{file:image.file,originalSize:image.file.size}:await prepareImage(image.file);
        imageState(image.id,{phase:'uploading',originalSize:prepared.originalSize,size:prepared.file.size,percent:0});
        const uploaded=await uploadScreenshot(journalId,tradeId,prepared.file,section.title,image.width??100,{clientId:image.id,onProgress:percent=>imageState(image.id,{percent})});
        updated={...image,file:null,screenshotId:uploaded.id,preview:uploaded.image_url,width:uploaded.display_width??image.width??100,savedWidth:uploaded.display_width??image.width??100,savedSection:section.title};
      } else if(image.screenshotId && ((image.width??100)!==(image.savedWidth??100)||section.title!==image.savedSection)) {
        await updateScreenshotWidth(journalId,tradeId,image.screenshotId,image.width??100,section.title);
        updated={...image,savedWidth:image.width,savedSection:section.title};
      }
      imageState(image.id,{phase:'uploaded',percent:100});return updated;
    }catch(error){imageState(image.id,{phase:'failed',error:error?.response?.data?.error??error.message??'Upload failed.'});throw error;}
  }
  function noteDocument(sections) {
    return {version:1,general:generalLatest.current,sections:sections.map(section=>({id:String(section.id).slice(0,100),title:section.title.slice(0,100),content:section.content??documentFromText(section.text),image_layout:serializeImageLayout(section.images),image_notes:serializeImageNotes(section.images),image_details:serializeImageDetails(section.images)}))};
  }
  async function retryImage(id) {
    if(uploadBusy.current.has(id)||isSubmitting)return;
    const section=notesSections.find(section=>section.images.some(image=>image.id===id));
    const image=section?.images.find(image=>image.id===id),tradeId=savedDraftId.current??trade?.id;
    if(!image||!tradeId)return;
    uploadBusy.current.add(id);
    try {
      const updated=await saveImage(section,image,tradeId);
      if(!notesLatest.current.some(current=>current.images.some(currentImage=>currentImage.id===id))) {
        if(image.file&&updated.screenshotId)await deleteScreenshot(journalId,tradeId,updated.screenshotId);
        return;
      }
      const sections=notesLatest.current.map(current=>({...current,images:current.images.map(currentImage=>currentImage.id===id?{...currentImage,file:updated.file,screenshotId:updated.screenshotId,preview:updated.preview,savedWidth:updated.savedWidth,savedSection:updated.savedSection}:currentImage)}));
      setNotesSections(sections);
      await onSave({notes_document:noteDocument(sections)},tradeId);
    }catch(error){imageState(id,{phase:'failed',error:error.message??'Upload failed.'});}
    finally{uploadBusy.current.delete(id);}
  }
  function invalidSubmit(errors) {
    const labels={asset:t('Asset'),side:t('Side'),entry_datetime:t('Entry date/time'),exit_datetime:t('Exit date/time')};
    setError('root',{message:t('Check the highlighted fields before saving.')+' '+Object.keys(errors).map(key=>labels[key]?entryFields.label(key,labels[key]):key.replaceAll('_',' ')).join(', ')});
    requestAnimationFrame(()=>document.getElementById('trade-save-error')?.scrollIntoView({block:'center'}));
  }

  async function submit(values) {
    // Keep the original instant when editing an unchanged repeated DST hour.
    const entry =
      trade?.entry_datetime && values.entry_datetime === toInputDt(trade.entry_datetime, timezone)
        ? new Date(trade.entry_datetime).toISOString()
        : fromInputDt(values.entry_datetime, timezone);
    const exit =
      trade?.exit_datetime && values.exit_datetime === toInputDt(trade.exit_datetime, timezone)
        ? new Date(trade.exit_datetime).toISOString()
        : fromInputDt(values.exit_datetime, timezone);
    if (!entry || (values.exit_datetime && !exit)) {
      setError(!entry ? "entry_datetime" : "exit_datetime", {
        message: "This local time does not exist in your timezone. Choose another time.",
      });
      return;
    }
    if (exit && exit <= entry) {
      setError("exit_datetime", { message: "Exit must be after entry." });
      return;
    }
    const payload = {
      // Non-catalog fields
      side: values.side,
      entry_datetime: entry,
      exit_datetime: exit,
      ...moneyPayload(values, isEdit && trade ? moneyDefaults(trade) : null),
      commission: values.commission ?? null,
      swap: values.swap ?? null,
      reference_timeframe: values.reference_timeframe || null,
      trade_score: values.trade_score ?? null,
      opportunity_timeframe: values.opportunity_timeframe || null,
      entry_timeframe: values.entry_timeframe || null,
      trend_direction: values.trend_direction || null,
      session: values.session || null,
      notes: [values.notes, ...notesSections.flatMap(section => [section.text,...section.images.map(image=>documentText(image.afterContent))])].filter(Boolean).join("\n\n") || null,
      notes_document: { version: 1, general: generalDocument, sections: notesSections.map(section => ({id:String(section.id).slice(0,100),title:section.title.slice(0,100),content:section.content ?? documentFromText(section.text),image_layout:serializeImageLayout(section.images),image_notes:serializeImageNotes(section.images),image_details:serializeImageDetails(section.images)})) },
      custom_fields: values.custom_fields ?? {},
      // Catalog ID fields — replace raw strings with backend IDs
      asset_id: catalog.assetMap.get(values.asset) ?? null,
      emotion_ids: values.emotions.map((l) => catalog.emotionMap.get(l)).filter(Boolean),
      mistake_ids: values.mistakes.map((l) => catalog.mistakeMap.get(l)).filter(Boolean),
      setup_id: values.setup ? (catalog.setupMap.get(values.setup) ?? null) : null,
    };
    try {
      const savedTrade = await onSave(payload, savedDraftId.current);
      const tradeId = savedDraftId.current ?? (isEdit ? trade.id : savedTrade?.id);
      savedDraftId.current = tradeId;
      if (tradeId && journalId) {
        const updates = new Map();
        const tasks=notesSections.flatMap(section=>section.images.filter(image=>image.file||(image.screenshotId&&((image.width??100)!==(image.savedWidth??100)||section.title!==image.savedSection))).map(image=>({section,image})));
        const results=await mapConcurrent(tasks,2,async({section,image})=>{
          try {const updated=await saveImage(section,image,tradeId);updates.set(image.id,updated);return {status:'fulfilled'};}
          catch {return {status:'rejected'};}
        });
        setNotesSections(current => current.map(section => ({...section,images:section.images.map(image => updates.get(image.id) ?? image)})));
        if (results.some(result => result.status === 'rejected')) {
          setError("root", {message:"Trade notes saved, but some images could not be saved. Try saving again to retry the remaining images."});
          requestAnimationFrame(() => document.getElementById("trade-save-error")?.scrollIntoView({block:"center"}));
          return;
        }
        const completedDocument = {...payload.notes_document,sections:payload.notes_document.sections.map((section,index)=>({...section,image_layout:serializeImageLayout(notesSections[index].images.map(image=>updates.get(image.id)??image)),image_notes:serializeImageNotes(notesSections[index].images.map(image=>updates.get(image.id)??image)),image_details:serializeImageDetails(notesSections[index].images.map(image=>updates.get(image.id)??image))}))};
        if (JSON.stringify(completedDocument) !== JSON.stringify(payload.notes_document)) {
          try { await onSave({notes_document:completedDocument},tradeId); }
          catch {
            setError("root", {message:"Trade notes and images were saved, but their layout could not be saved. Save again to retry."});
            requestAnimationFrame(() => document.getElementById("trade-save-error")?.scrollIntoView({block:"center"}));
            return;
          }
        }

      }
      const present=new Set(notesSections.flatMap(section=>section.images.map(image=>image.screenshotId)));
      for(const id of removedImageIds)if(!present.has(id))await deleteScreenshot(journalId,(savedDraftId.current ?? trade?.id),id);
      setRemovedImageIds([]);
      await draft.clear();
      if(!isEdit)rotateNewDraft();
      // In balance mode this trade moved the journal's balance: reload it for the next trade.
      if((journal?.riskCapital ?? journal?.risk_capital)==="balance")journalContext?.refetchJournals?.();
      onClose();
    } catch (err) {
      const fieldErrors = err?.response?.data?.custom_fields;
      if (fieldErrors && typeof fieldErrors === "object") {
        Object.entries(fieldErrors).forEach(([id, message]) =>
          setError(`custom_fields.${id}`, {
            type: "server",
            message: Array.isArray(message) ? message.join(" ") : String(message),
          }),
        );
      }
      setError("root", {
        message: err?.response?.data?.detail ?? err.message ?? "Failed to save trade",
      });
    }
  }

  function handleDeleteBackendImage(screenshotId) {
    setRemovedImageIds(ids=>ids.includes(screenshotId)?ids:[...ids,screenshotId]);
  }

  async function saveDraftAndExit() {
    const action=pendingDraftExit.current;
    const saved=await draft.flush();
    if(saved===false)return;
    pendingDraftExit.current=null;
    setDraftExitOpen(false);
    await continueExit(action??onClose);
  }

  async function discardChangesAndExit() {
    const action=pendingDraftExit.current;
    await draft.clear();
    notesDirty.current=false;
    setDraftContentChanged(false);
    reset(tradeToDefaults(trade,timezone,tradeTimeRef.current));
    setNotesSections(buildSections(trade?.screenshots,trade?.notes_document));
    setGeneralDocument(trade?.notes_document?.general??documentFromText(trade?.notes));
    setRemovedImageIds([]);
    if(!isEdit)rotateNewDraft();
    pendingDraftExit.current=null;
    setDraftExitOpen(false);
    await continueExit(action??onClose);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(trade.id);
      await draft.clear();
      setDeleteOpen(false);
      onClose();
    } catch {
      setDeleting(false);
    }
  }

  const configurationNotification = configurationNotice && <div role="status" aria-live="polite" className="fixed bottom-6 left-1/2 z-[100] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-emerald-500/30 bg-zinc-900 px-4 py-3 text-sm text-emerald-300 shadow-lg">{configurationNotice.message}</div>;

  return (
    <>
      <Sheet open={open} onOpenChange={(v) => !v && requestExit()}>
        <SheetContent
          onEscapeKeyDown={event => {
            // An expanded field handles Escape before the enclosing trade sheet.
            if (document.querySelector('[data-slot="sheet-content"] [data-option-panel]')) event.preventDefault();
          }}
          className={`flex flex-col ${resizing ? "select-none" : ""}`}
          style={{ maxWidth: `${panelWidth}px`, transition: "none" }}
          data-wide-review={panelWidth > 760}
        >
          <div
            role="separator"
            aria-label={t("Resize trade form")}
            aria-orientation="vertical"
            onPointerDown={startResize}
            onPointerMove={(event) => resizing && resizePanel(event)}
            onPointerUp={stopResize}
            onPointerCancel={stopResize}
            className="group absolute inset-y-0 left-0 z-10 hidden w-2 cursor-col-resize sm:block"
            style={{ touchAction: "none" }}
          >
            <span className="absolute inset-y-0 left-0.5 w-px bg-zinc-800 transition-colors group-hover:bg-zinc-500" />
          </div>
          <SheetHeader className="trade-panel-header [&>div]:min-w-0">
            <div className="flex items-center justify-between gap-3">
              <SheetTitle className="min-w-0 truncate text-lg font-semibold tracking-tight">
                {isEdit
                  ? (trade?.asset ? <AssetLabel asset={trade.asset} /> : t("Edit Trade"))
                  : t("New Trade")}
              </SheetTitle>
              <div className="flex min-w-0 shrink-0 items-center gap-2">
                <span role="status" aria-live="polite" className="max-w-40 truncate text-right text-xs text-muted-foreground">
                  {['saved','restored'].includes(draft.status) ? t('Draft saved') : ''}
                </span>
                <div ref={setHiddenFieldsSlot} className="empty:hidden" />
              </div>
            </div>
            <SheetDescription className="sr-only">
              {isEdit ? t("Edit trade details") : t("Log a new trade")}
            </SheetDescription>
          </SheetHeader>

          {draft.cloudStatus==='conflict'&&<div className="flex shrink-0 flex-wrap gap-2 border-b border-border px-6 py-2 text-xs text-muted-foreground"><span className="sr-only">{t('Draft changed on another device')}</span><button type="button" disabled={isSubmitting} onClick={draft.loadCloud} className="min-h-9 rounded border border-border px-2">{t('Load cloud draft')}</button><button type="button" disabled={isSubmitting} onClick={draft.keepLocal} className="min-h-9 rounded border border-border px-2">{t('Keep this draft')}</button></div>}
          {configurationNotification}
          <SheetBody className={`trade-panel-body${flatEntry ? " trade-panel-flat" : ""}`}>
            <CustomFieldContext.Provider value={customFieldContext}>
            <form id="trade-form" onSubmit={event => {event.preventDefault();if(!exitReasonSaving&&!propertySaving)requestExit(() => handleSubmit(submit,invalidSubmit)(),true);}} noValidate>
              <fieldset disabled={isSubmitting || draft.status==="loading"} className="min-w-0">
              {errors.root && (
                <p id="trade-save-error" role="alert" className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  {t(errors.root.message)}
                </p>
              )}

              {customFields.error && (
                <div
                  role="alert"
                  className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-zinc-800 p-3 text-xs text-zinc-400"
                >
                  <span>{t("Custom fields could not be loaded.")}</span>
                  <Button type="button" variant="outline" size="sm" onClick={customFields.refetch}>{t("Retry")}</Button>
                </div>
              )}
              <TradeFieldList hiddenFieldsSlot={hiddenFieldsSlot} propertyType={F} active={customizingSection !== null} customFields={customFields} entryFields={entryFields} errorFields={[...(!allValues.asset?.trim()?['asset']:[]),...(!fromInputDt(allValues.entry_datetime,timezone)?['entry_datetime']:[]),...(!allValues.side?['side']:[]),...Object.keys(errors).flatMap(key=>key==='custom_fields'?Object.keys(errors.custom_fields??{}).map(id=>`custom-${id}`):key==='asset_id'?['asset']:key==='exit_datetime'?['entry_datetime','exit_datetime']:[key])]} values={allValues} onCustomValue={(id,value)=>setValue(`custom_fields.${id}`,value,{shouldValidate:true,shouldDirty:true})} onCustomize={()=>toggleCustomization(customizingSection !== null ? null : "all")} onPendingChange={setPropertySaving} beforeNotes={<div className="trade-field-slot trade-field-wide flex min-w-0 justify-start"><AddCustomFieldButton flat onCreate={customFields.create} disabled={customFields.loading || !!customFields.error} builtIns={[
                {value:"builtin-screenshots",label:"Trade Screenshots",icon:fieldIcon("screenshots"),removed:!entryFields.visible("screenshots"),onAdd:async name=>{if(name!==t("Trade Screenshots"))entryFields.change("screenshots",{label:name});const ok=await entryFields.restore("screenshots");if(!ok)throw new Error(entryFields.error||"Unable to add this field.");}},
                {value:"builtin-notes",label:"General trade notes",icon:fieldIcon("notes"),removed:!entryFields.visible("notes"),onAdd:async name=>{if(name!==t("General trade notes"))entryFields.change("notes",{label:name});const ok=await entryFields.restore("notes");if(!ok)throw new Error(entryFields.error||"Unable to add this field.");}},
              ]}/></div>}>
                {/* ── Execution ── */}
                <section>
                  {!flatEntry && <EntrySectionHeader section="execution" title={t("Execution")} active={customizingSection !== null} onToggle={toggleCustomization} />}
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-x-4 gap-y-4">
                    <F
                      label={entryFields.label("asset", t("Asset")) + " *"}
                      error={errors.asset?.message}
                      span2
                      action={<EntryFieldActions active={customizingSection !== null} id="asset" label={t("Asset")} settings={entryFields} onEditOptions={() => setManageAssetsOpen(true)} />}
                    >
                      <Controller
                        name="asset"
                        control={control}
                        render={({ field }) => (
                          <AssetCombobox
                            id="trade-asset" ref={field.ref} onBlur={field.onBlur}
                            value={field.value}
                            onChange={field.onChange}
                            options={catalog.assets}
                            onCreateAsset={catalog.addAsset}
                            onUpdateAsset={catalog.updateAsset} onDeleteAsset={catalog.removeAsset}
                          />
                        )}
                      />
                    </F>

                    <F label={entryFields.label("side", t("Side")) + " *"} action={<EntryFieldActions active={customizingSection !== null} id="side" label={t("Side")} settings={entryFields} />} error={errors.side?.message}>
                      <TradeSideField label={entryFields.label("side",t("Side"))} side={watchedSide} journalId={journalId} customFields={customFields} values={allValues.custom_fields}
                        onSideChange={value=>setValue("side",value,{shouldValidate:true,shouldDirty:true})}
                        onCustomChange={(id,value)=>setValue(`custom_fields.${id}`,value,{shouldValidate:true,shouldDirty:true})} onPendingChange={setPropertySaving}/>
                    </F>

                    <F
                      label={entryFields.label("entry_datetime", t("Entry date/time")) + " *"} action={<EntryFieldActions active={customizingSection !== null} id="entry_datetime" label={entryFields.label("entry_datetime", t("Entry date/time"))} settings={entryFields} />}
                      id="trade-entry_datetime"
                      error={errors.entry_datetime?.message || (combinedDates ? errors.exit_datetime?.message : undefined)}
                    >
                      <Controller
                        name="entry_datetime"
                        control={control}
                        render={({ field }) => (
                          <DateTimePicker
                            id="trade-entry_datetime"
                            label={entryFields.label("entry_datetime", t("Entry date/time"))}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            invalid={!!errors.entry_datetime}
                            pair={{label:entryFields.label("exit_datetime", t("Exit date/time")),value:allValues.exit_datetime,invalid:!!errors.exit_datetime,
                              onChange:value=>setValue("exit_datetime",value,{shouldValidate:true,shouldDirty:true})}}
                            combined={combinedDates}
                            onCombinedChange={changeCombinedDates}
                            withTime={tradeTime}
                            includeTime={tradeTimeSwitch}
                          />
                        )}
                      />
                    </F>

                    {!combinedDates && <F
                      label={entryFields.label("exit_datetime", t("Exit date/time"))} action={<EntryFieldActions active={customizingSection !== null} id="exit_datetime" label={entryFields.label("exit_datetime", t("Exit date/time"))} settings={entryFields} />}
                      id="trade-exit_datetime"
                      error={errors.exit_datetime?.message}
                    >
                      <Controller
                        name="exit_datetime"
                        control={control}
                        render={({ field }) => (
                          <DateTimePicker
                            id="trade-exit_datetime"
                            label={entryFields.label("exit_datetime", t("Exit date/time"))}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            invalid={!!errors.exit_datetime}
                            withTime={tradeTime}
                            includeTime={tradeTimeSwitch}
                          />
                        )}
                      />
                    </F>}

                    <F
                      label={entryFields.label("risk_percent", t("Risk"))}
                      id="trade-risk"
                      error={errors.risk_percent?.message}
                      action={
                        <EntryFieldActions active={customizingSection !== null} id="risk_percent" label={t("Risk")} settings={entryFields}><FieldModeToggle
                          label={t("Risk unit")}
                          options={[
                            { value: "PCT", label: "%" },
                            { value: "USD", label: currencyLabel, title: currencyLabel },
                          ]}
                          value={riskUnit}
                          onChange={setRiskUnit}
                        /></EntryFieldActions>
                      }
                    >
                      <Controller
                        name="risk_percent"
                        control={control}
                        render={({ field }) => (
                          <TradeRiskInput percent={field.value} amount={watchedRiskAmount} onChange={setMoney} onBlur={field.onBlur} currencyLabel={currencyLabel} capital={capital} unit={riskUnit} />
                        )}
                      />
                    </F>
                  </div>
                  <TradeCustomFields
                    section="execution"
                    active={customizingSection !== null}
                    onRename={customFields.rename}
                    fields={flatEntry ? [] : extraCustomFields}
                    control={control}
                    errors={errors}
                    onCreate={customFields.create}
                    onRemove={removeCustomField}
                    onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error}
                    showAdd={false}
                  />
                </section>

                {/* ── Performance ── */}
                <section>
                  {!flatEntry && <EntrySectionHeader section="performance" title={t("Performance")} active={customizingSection !== null} onToggle={toggleCustomization} />}
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-x-4 gap-y-4">
                    <F
                      hint={t("Type the PnL in R, in money or in % of capital. It is kept as typed; R is worked out once the risk is known.")}
                      label={entryFields.label("pnl_r", t("PnL"))}
                      error={errors.pnl_r?.message}
                      span2
                      action={
                        <EntryFieldActions active={customizingSection !== null} id="pnl_r" label={t("PnL")} settings={entryFields}><FieldModeToggle
                          label={t("PnL unit")}
                          options={UNIT_OPTIONS.map((option) => ({
                            ...option,
                            label: option.value === "USD" ? currencyLabel : option.label,
                            // % of the starting capital needs the capital; R and money can always be typed.
                            disabled: option.value === "PCT" && !(capital > 0),
                            title: option.value === "PCT" && !(capital > 0)
                              ? t("Set starting capital in journal settings to enter %.")
                              : option.value === "USD" ? currencyLabel : option.label,
                          }))}
                          value={pnlUnit === "PCT" && !(capital > 0) ? "R" : pnlUnit}
                          onChange={setPnlUnit}
                        /></EntryFieldActions>
                      }
                    >
                      <Controller
                        name="pnl_r"
                        control={control}
                        render={({ field }) => (
                          <TradePnlInput
                            currencyCode={currencyCode}
                            r={field.value}
                            amount={watchedPnlAmount}
                            onChange={setMoney}
                            onBlur={field.onBlur}
                            risk={knownRisk}
                            capital={capital}
                            unit={pnlUnit === "PCT" && !(capital > 0) ? "R" : pnlUnit}
                          />
                        )}
                      />
                    </F>

                    {entryFields.visible("trade-exit-reason") && (<F label={exitReasonField?.role ? exitReasonField.label : entryFields.label("trade-exit-reason", t("Exit reason"))} id="trade-exit-reason"
                      action={<EntryFieldActions active={customizingSection !== null} id="trade-exit-reason" label={exitReasonField?.role ? exitReasonField.label : t("Exit reason")} settings={entryFields} maxNameLength={80} onRename={exitReasonField?.role ? name=>customFields.rename(exitReasonField.id,name) : undefined} />}>
                      <TradeExitReason journalId={journalId} customFields={customFields} values={allValues.custom_fields}
                        onChange={(id,value)=>setValue(`custom_fields.${id}`,value,{shouldValidate:true,shouldDirty:true})}
                        onPendingChange={setExitReasonSaving}/>
                    </F>)}

                    {/* Status is not entered: it is worked out from the PnL and shown in the trades list. */}

                    {entryFields.visible("commission") && (<F label={entryFields.label("commission", t("Commission"))} action={<EntryFieldActions active={customizingSection !== null} id="commission" label={t("Commission")} settings={entryFields} />} error={errors.commission?.message}>
                      <DollarInput currency={currencyLabel} placeholder="EMPTY" {...register("commission")} />
                    </F>)}

                    {entryFields.visible("swap") && (<F label={entryFields.label("swap", t("Swap"))} action={<EntryFieldActions active={customizingSection !== null} id="swap" label={t("Swap")} settings={entryFields} />} error={errors.swap?.message}>
                      <DollarInput currency={currencyLabel} placeholder="EMPTY" {...register("swap")} />
                    </F>)}
                  </div>
                  <TradeCustomFields
                    section="performance"
                    active={customizingSection !== null}
                    onRename={customFields.rename}
                    fields={flatEntry ? [] : extraCustomFields}
                    control={control}
                    errors={errors}
                    onCreate={customFields.create}
                    onRemove={removeCustomField}
                    onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error}
                    showAdd={false}
                  />
                {customizingSection !== null && <EntryFieldPreferences section="performance" settings={entryFields} />}
                </section>

                {/* ── Setup ── */}
                <section>
                  {!flatEntry && <EntrySectionHeader section="setup" title={t("Setup")} active={customizingSection !== null} onToggle={toggleCustomization} />}
                  {customizingSection !== null && <p className="mb-3 text-xs text-zinc-500">{t("Edit names and choices, or remove fields from your entry.")}</p>}
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-x-4 gap-y-4">
                    {entryFields.visible("reference_timeframe") && (<F label={entryFields.label("reference_timeframe", t("Reference TF"))} id="trade-reference_timeframe" action={<EntryFieldActions active={customizingSection !== null} id="reference_timeframe" label={t("Reference TF")} settings={entryFields} onEditOptions={() => setManageOptions("timeframes")} />}>
                      <Controller
                        name="reference_timeframe"
                        control={control}
                        render={({ field }) => (
                          <TimeframeField journalId={journalId}
                            id="trade-reference_timeframe"
                            label={entryFields.label("reference_timeframe", t("Reference TF"))}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("trade_score") && (<F
                      label={entryFields.label("trade_score", t("Trade score"))}
                      id="trade-trade_score"
                      error={errors.trade_score?.message}
                      action={
                        <EntryFieldActions active={customizingSection !== null} id="trade_score" label={t("Trade score")} settings={entryFields}><FieldModeToggle
                          label={t("Quality rating style")}
                          options={[
                            {
                              value: "score",
                              label: "Score",
                              title: "Numeric score",
                              icon: <Hash className="size-3" />,
                            },
                            {
                              value: "stars",
                              label: "Stars",
                              title: "Star rating",
                              icon: <Star className="size-3" />,
                            },
                          ]}
                          value={ratingStyle}
                          onChange={setRatingStyle}
                        /></EntryFieldActions>
                      }
                    >
                      <Controller
                        name="trade_score"
                        control={control}
                        render={({ field }) => (
                          <TradeQualityInput
                            id="trade-trade_score"
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            style={ratingStyle}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("opportunity_timeframe") && (<F label={entryFields.label("opportunity_timeframe", t("Opportunity TF"))} id="trade-opportunity_timeframe" action={<EntryFieldActions active={customizingSection !== null} id="opportunity_timeframe" label={t("Opportunity TF")} settings={entryFields} onEditOptions={() => setManageOptions("timeframes")} />}>
                      <Controller
                        name="opportunity_timeframe"
                        control={control}
                        render={({ field }) => (
                          <TimeframeField journalId={journalId}
                            id="trade-opportunity_timeframe"
                            label={entryFields.label("opportunity_timeframe", t("Opportunity TF"))}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("entry_timeframe") && (<F label={entryFields.label("entry_timeframe", t("Entry TF"))} id="trade-entry_timeframe" action={<EntryFieldActions active={customizingSection !== null} id="entry_timeframe" label={t("Entry TF")} settings={entryFields} onEditOptions={() => setManageOptions("timeframes")} />}>
                      <Controller
                        name="entry_timeframe"
                        control={control}
                        render={({ field }) => (
                          <TimeframeField journalId={journalId}
                            id="trade-entry_timeframe"
                            label={entryFields.label("entry_timeframe", t("Entry TF"))}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("trend_direction") && (<F label={entryFields.label("trend_direction", t("Trend"))} id="trade-trend_direction" action={<EntryFieldActions active={customizingSection !== null} id="trend_direction" label={t("Trend")} settings={entryFields} onEditOptions={() => setManageOptions("trends")} />}>
                      <Controller
                        name="trend_direction"
                        control={control}
                        render={({ field }) => (
                          <OptionCombobox translateOptions
                            id="trade-trend_direction"
                            label={entryFields.label("trend_direction", t("Trend"))}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            options={trendOptions}
                            onCreate={label => addTrend({value:label,label})} onUpdate={updateTrend} onDelete={removeTrend} maxLength={20} archived={archivedTrends} onRestore={restoreTrend}
                            placeholder={t("Select trend")}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("session") && (<F label={entryFields.label("session", t("Session"))} id="trade-session" action={<EntryFieldActions active={customizingSection !== null} id="session" label={t("Session")} settings={entryFields} onEditOptions={() => setManageOptions("sessions")} />}>
                      <Controller
                        name="session"
                        control={control}
                        render={({ field }) => (
                          <OptionCombobox translateOptions
                            id="trade-session"
                            label={entryFields.label("session", t("Session"))}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            ref={field.ref}
                            options={sessionOptions}
                            onCreate={label => addSession({value:label,label})} onUpdate={updateSession} onDelete={removeSession} maxLength={50} archived={archivedSessions} onRestore={restoreSession}
                            placeholder={t("Select session")}
                          />
                        )}
                      />
                    </F>)}

                    {entryFields.visible("setup") && (<F
                      label={entryFields.label("setup", t("Setup"))}
                      span2
                      action={<EntryFieldActions active={customizingSection !== null} id="setup" label={t("Setup")} settings={entryFields} onEditOptions={() => setManageSetupsOpen(true)} />}
                    >
                      <Controller
                        name="setup"
                        control={control}
                        render={({ field }) => (
                          <CatalogCombobox
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            options={catalog.setups}
                            label="Setup" onCreateOption={catalog.addSetup}
                            onUpdateOption={catalog.updateSetup} onDeleteOption={catalog.removeSetup}
                            placeholder={t("Select or type a setup…")}
                          />
                        )}
                      />
                    </F>)}
                  </div>
                  <TradeCustomFields
                    section="setup"
                    active={customizingSection !== null}
                    onRename={customFields.rename}
                    fields={flatEntry ? [] : extraCustomFields}
                    control={control}
                    errors={errors}
                    onCreate={customFields.create}
                    onRemove={removeCustomField}
                    onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error}
                    showAdd={false}
                  />
                {customizingSection !== null && <EntryFieldPreferences section="setup" settings={entryFields} />}
                </section>

                {/* ── Psychology ── */}
                <section>
                  {!flatEntry && <EntrySectionHeader section="psychology" title={t("Psychology")} active={customizingSection !== null} onToggle={toggleCustomization} />}
                  {customizingSection !== null && <p className="mb-3 text-xs text-zinc-500">{t("Edit names and choices, or remove fields from your entry.")}</p>}
                  <div className="space-y-3">
                    {entryFields.visible("emotions") && (<F
                      label={entryFields.label("emotions", t("Emotion"))}
                      error={errors.emotions?.message}
                      span2
                      action={<EntryFieldActions active={customizingSection !== null} id="emotions" label={t("Emotion")} settings={entryFields} onEditOptions={() => setManageEmotionsOpen(true)} />}
                    >
                      <TagPicker
                        selected={watchedEmotions}
                        onChange={(v) => setValue("emotions", v, { shouldValidate: true })}
                        options={catalog.emotionTags}
                        maxLength={50} label="Emotion" onCreateTag={catalog.addEmotionTag}
                        onUpdateTag={catalog.updateEmotionTag} onDeleteTag={catalog.removeEmotionTag}
                        placeholder={t("Select emotions…")}
                      />
                    </F>)}

                    {entryFields.visible("mistakes") && (<F
                      label={entryFields.label("mistakes", t("Mistake"))}
                      span2
                      action={<EntryFieldActions active={customizingSection !== null} id="mistakes" label={t("Mistake")} settings={entryFields} onEditOptions={() => setManageMistakesOpen(true)} />}
                    >
                      <TagPicker
                        selected={watchedMistakes}
                        onChange={(v) => setValue("mistakes", v)}
                        options={catalog.mistakeTags}
                        maxLength={50} label="Mistake" onCreateTag={catalog.addMistakeTag}
                        onUpdateTag={catalog.updateMistakeTag} onDeleteTag={catalog.removeMistakeTag}
                        placeholder={t("Select mistakes…")}
                        emptyText="No errors"
                      />
                    </F>)}
                  </div>
                  <TradeCustomFields
                    section="psychology"
                    active={customizingSection !== null}
                    onRename={customFields.rename}
                    fields={flatEntry ? [] : extraCustomFields}
                    control={control}
                    errors={errors}
                    onCreate={customFields.create}
                    onRemove={removeCustomField}
                    onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error}
                    showAdd={false}
                  />
                {customizingSection !== null && <EntryFieldPreferences section="psychology" settings={entryFields} />}
                </section>

                {/* ── Notes ── */}
                {flatEntry && <div className="trade-flat-custom-fields">
                  <TradeCustomFields fields={extraCustomFields} control={control} errors={errors}
                    active={customizingSection !== null} onRename={customFields.rename}
                    onCreate={customFields.create} onRemove={removeCustomField} onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error} showAdd={false} />

                </div>}
                <section>
                  {!flatEntry && <EntrySectionHeader section="notes" title={t("Notes")} active={customizingSection !== null} onToggle={toggleCustomization} />}
                  {entryFields.visible("notes") && <F fullWidth label={entryFields.label("notes", t("General trade notes"))} action={<EntryFieldActions active={customizingSection !== null} id="notes" label={t("General trade notes")} settings={entryFields} />}>
                  <RichNotesEditor stickyToolbar={false} readOnly={isSubmitting || draft.status==="loading"} label={entryFields.label("notes", t("General trade notes"))} value={generalDocument} onChange={(content,text) => {notesDirty.current=true;setDraftContentChanged(true);setGeneralDocument(content);setValue("notes",text,{shouldDirty:true});}} />
                  </F>}
                  <TradeCustomFields
                    section="notes"
                    active={customizingSection !== null}
                    onRename={customFields.rename}
                    fields={flatEntry ? [] : extraCustomFields}
                    control={control}
                    errors={errors}
                    onCreate={customFields.create}
                    onRemove={removeCustomField}
                    onUpdateOptions={customFields.updateOptions} onUpdateConfig={customFields.updateConfig}
                    disabled={customFields.loading || !!customFields.error}
                    showAdd={false}
                  />
                </section>

                {/* Screenshot evidence remains separate from the general Notes field. Deleting it only hides it: its notes and images stay on the trade. */}
                {entryFields.visible("screenshots") && <section>
                  <div className="trade-screenshots-heading">
                    <TradeFieldDragHandle />
                    <h3 className="min-w-0 flex items-center gap-2 text-[13px] font-medium text-zinc-200">
                      <EntryFieldActions id="screenshots" label={t("Trade Screenshots")} settings={entryFields} triggerLabel={<PropertyLabel>{entryFields.label("screenshots", t("Trade Screenshots"))}</PropertyLabel>} />
                      <PropertyComment />
                    </h3>
                    <Button type="button" variant="outline" size="sm" className="hidden h-8 shrink-0 md:flex" aria-pressed={panelWidth>760} onClick={()=>setPanelWidth(width=>width>760?560:Math.min(window.innerWidth,1100))}>{panelWidth>760?t("Standard width"):t("Wide review")}</Button>
                  </div>
                  <TradeNotesEditor
                    uploadStates={uploadStates}
                    onRetryImage={retryImage}
                    readOnly={isSubmitting || draft.status==="loading"}
                    sections={notesSections}
                    onChange={sections=>{notesDirty.current=true;setDraftContentChanged(true);setNotesSections(sections);}}
                    onDeleteImage={handleDeleteBackendImage}
                  />
                </section>}

              </TradeFieldList>
                          </fieldset>
            </form>
            </CustomFieldContext.Provider>
          </SheetBody>

          <SheetFooter className="trade-panel-footer">
            {isEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-3.5" />{t("Delete")}</Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" size="sm" className="h-9 px-4 text-sm text-zinc-300" onClick={()=>requestExit()}>{t("Cancel")}</Button>
              <Button
                type="submit"
                form="trade-form"
                size="sm"
                className="h-9 px-5 text-sm font-medium"
                disabled={!mandatoryFieldsReady || exitReasonSaving || propertySaving || isSubmitting || catalog.loading || draft.status === "loading" || Object.values(uploadStates).some(state=>["uploading","optimizing"].includes(state.phase))}
              >
                {isSubmitting ? t("Saving…") : t("Save Trade")}
              </Button>
            </div>
          </SheetFooter>
          {/* Keep portaled options in the sheet's React tree so touch dismissal stays local. */}
          {manageOptions && <SetupOptionManager key={manageOptions} kind={manageOptions} journalId={journalId} onClose={() => setManageOptions(null)} />}
        </SheetContent>
      </Sheet>

      <Dialog open={draftExitOpen} onOpenChange={value=>{setDraftExitOpen(value);if(!value)pendingDraftExit.current=null;}}><DialogContent>
        <DialogHeader><DialogTitle>{t('Save this draft?')}</DialogTitle><DialogDescription>{t('You have changes. Save the draft to continue later, or discard them and leave.')}</DialogDescription></DialogHeader>
        <DialogFooter><Button type="button" variant="outline" onClick={()=>{pendingDraftExit.current=null;setDraftExitOpen(false);}}>{t('Keep editing')}</Button><Button type="button" variant="destructive" onClick={discardChangesAndExit}>{t('Discard changes')}</Button><Button type="button" onClick={saveDraftAndExit}>{t('Save draft')}</Button></DialogFooter>
      </DialogContent></Dialog>
      <Dialog open={saveConfigurationOpen} onOpenChange={value => {if (!value) dismissConfiguration();}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t(exitPending ? "Unsaved layout changes" : "Save entry configuration")}</DialogTitle>
            <DialogDescription>{t(exitPending ? "Save your layout before leaving, or discard your layout changes. Trade values are kept separate." : entryFields.accountBacked ? "Save your field names and visibility to your account." : "Save your field names and visibility in this browser.")}</DialogDescription>
          </DialogHeader>
          <fieldset disabled={entryFields.saving} className="space-y-3">
            <legend className="sr-only">{t("Apply configuration to")}</legend>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
              <input type="radio" name="configuration-scope" value="journal" checked={configurationScope === "journal"} onChange={() => setConfigurationScope("journal")} className="mt-1 accent-emerald-400" />
              <span><span className="block text-sm font-medium">{t("This journal only")}</span><span className="text-xs text-muted-foreground">{t("Reuse this layout for every trade in this journal.")}</span></span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
              <input type="radio" name="configuration-scope" value="future" checked={configurationScope === "future"} onChange={() => setConfigurationScope("future")} className="mt-1 accent-emerald-400" />
              <span><span className="block text-sm font-medium">{t("This journal and all future journals")}</span><span className="text-xs text-muted-foreground">{t("Use as your default. Other existing journals keep their layouts.")}</span></span>
            </label>
          </fieldset>
          {entryFields.error && <p role="alert" className="text-sm text-red-400">{entryFields.error}</p>}
          <DialogFooter className="sm:flex-wrap">
            <Button type="button" variant="outline" disabled={entryFields.saving} onClick={dismissConfiguration}>{t("Keep editing")}</Button>
            {exitPending && <Button type="button" variant="outline" disabled={entryFields.saving} onClick={discardConfiguration}>{t("Discard layout changes")}</Button>}
            <Button type="button" disabled={entryFields.saving} onClick={saveConfiguration}>{t(entryFields.saving ? "Saving…" : "Save configuration")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!open && configurationNotification}

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("Delete trade?")}</DialogTitle>
            <DialogDescription>{t("This trade will be permanently removed. This action cannot be undone.")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>{t("Cancel")}</Button>
            <Button variant="destructive" onClick={() => {setDeleteOpen(false);requestExit(handleDelete);}} disabled={deleting}>
              {deleting ? t("Deleting…") : t("Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Catalog managers */}
      <TagManager
        open={manageAssetsOpen}
        onClose={() => setManageAssetsOpen(false)}
        title={t("Manage Assets")}
        tags={catalog.assets}
        onAdd={catalog.addAsset}
        onRemove={catalog.removeAsset}
        onUpdate={catalog.updateAsset}
      />
      <TagManager
        open={manageEmotionsOpen}
        onClose={() => setManageEmotionsOpen(false)}
        title={t("Manage Emotion Tags")}
        tags={catalog.emotionTags}
        onAdd={catalog.addEmotionTag}
        onRemove={catalog.removeEmotionTag}
        onUpdate={catalog.updateEmotionTag}
      />
      <TagManager
        open={manageMistakesOpen}
        onClose={() => setManageMistakesOpen(false)}
        title={t("Manage Mistake Tags")}
        tags={catalog.mistakeTags}
        onAdd={catalog.addMistakeTag}
        onRemove={catalog.removeMistakeTag}
        onUpdate={catalog.updateMistakeTag}
      />
      <TagManager
        open={manageSetupsOpen}
        onClose={() => setManageSetupsOpen(false)}
        title={t("Manage Setups")}
        tags={catalog.setups}
        onAdd={catalog.addSetup}
        onRemove={catalog.removeSetup}
        onUpdate={catalog.updateSetup}
      />
    </>
  );
}
