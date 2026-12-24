import { fr, enUS } from "date-fns/locale";
import { getLanguage, translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useEffect, useId, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Popover, PopoverTrigger } from "./popover";
import AnchoredPickerContent from "./anchored-picker-content";
import { Dialog, DialogTrigger } from "./dialog";
import MobilePickerContent from "./mobile-picker-content";
import SelectField from "./select-field";
import { Button } from "./button";
import { parseTradeDateTime, toTradeDateTimeInput, changeTradeDate, changeTradeClock } from "@/lib/tradeDateTime";
import "react-day-picker/style.css";
import "./date-time-picker.css";
import { getUserTimezone } from "@/lib/timezone";
import { DATE_FORMATS, TIME_FORMATS, formatClock, formatDay, parseClock, setDateDisplay, useDateDisplay } from "@/lib/dateDisplay";
import { useAuth } from "@/auth/useAuth";

// Every time zone with its current offset, worked out once on first use.
let zoneOptions = null;
function timeZoneOptions() {
  if (zoneOptions) return zoneOptions;
  const offset = zone => { try { return new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date()).find(part => part.type === "timeZoneName")?.value ?? ""; } catch { return ""; } };
  const zones = [...new Set(["UTC", ...(Intl.supportedValuesOf?.("timeZone") || [])])];
  zoneOptions = zones.map(zone => ({ value: zone, label: `${zone.replaceAll("_", " ")} (${offset(zone)})`, offset: offset(zone) }));
  return zoneOptions;
}

// A settings row whose value opens a list, like Notion's "Date format  Full date >".
function SettingSelect({ label, value, options, onChange, display, translateOptions = true }) {
  return <div className="trade-date-setting flex items-center justify-between gap-3 pl-3 pr-1 text-zinc-200">
    <span className="shrink-0">{label}</span>
    <SelectField label={label} value={value} onValueChange={onChange} options={options} allowClear={false} translateOptions={translateOptions}
      valueDisplay={display}
      className="h-10 w-auto min-w-0 max-w-[60%] justify-end gap-1 border-0 bg-transparent px-1.5 text-[14px] text-zinc-400 hover:border-0 hover:text-zinc-100 focus-visible:ring-0" />
  </div>;
}

export function CalendarDropdown({ options, value, onChange, "aria-label": label, disabled }) {
  useLanguage();
  return <SelectField value={value} onValueChange={next=>onChange?.({target:{value:next}})} options={options} label={label} disabled={disabled} showChevron={false} allowClear={false} className="h-8 w-auto shrink-0 border-transparent bg-transparent px-2" />;
}

const dayStart = date => date ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) : null;
const formatDate = (date, options) => date ? new Intl.DateTimeFormat(getLanguage(), {timeZone:"UTC", ...options}).format(date) : null;
const FULL = {month:"short", day:"numeric", year:"numeric"}, SHORT = {month:"short", day:"numeric"};
function clockOf(value) {
  const [hour="00", minute="00"] = (value?.split("T")[1] || "00:00:00").split(":");
  return `${hour}:${minute}`;
}

function ClockInput({ value, onCommit, onFocus, label, placeholder, className = "w-11 shrink-0 text-right" }) {
  const [draft, setDraft] = useState(null);
  function commit() {
    if (draft === null) return;
    const clock = parseClock(draft);
    setDraft(null);
    if (clock && clock !== value) onCommit(clock);
  }
  return <input type="text" name="clock" aria-label={label} inputMode="numeric" placeholder={placeholder} value={draft ?? value}
    onFocus={event => { event.target.select(); onFocus?.(); }} onChange={event => setDraft(event.target.value)} onBlur={commit}
    onKeyDown={event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      commit();
      // Focus stays in the picker, so Escape closes the picker and not the trade around it.
      event.currentTarget.closest('[role="dialog"]')?.focus({ preventScroll: true });
    }}
    className={`trade-date-clock-input h-full bg-transparent tabular-nums outline-none placeholder:text-zinc-500 ${className}`} />;
}

const pad = number => String(number).padStart(2, "0");
// Moves "HH:MM" by whole hours, or by 5 minutes snapping to the next multiple of 5; wraps around midnight.
function stepClock(clock, unit, direction) {
  const [hour, minute] = clock.split(":").map(Number);
  if (unit === "hour") return `${pad((hour + direction + 24) % 24)}:${pad(minute)}`;
  const snapped = direction > 0 ? Math.floor(minute / 5) * 5 + 5 : Math.ceil(minute / 5) * 5 - 5;
  const total = (hour * 60 + snapped + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

// A − / + button that keeps stepping while held, for quick changes with a finger or the mouse.
function StepButton({ label, icon: Icon, onStep }) {
  const timer = useRef(null);
  const stop = () => { clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  function start(event) {
    if (event.button > 0) return;
    event.preventDefault();
    onStep();
    const repeat = delay => { timer.current = setTimeout(() => { onStep(); repeat(70); }, delay); };
    repeat(380);
  }
  return <button type="button" aria-label={label} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
    onClick={event => { if (event.detail === 0) onStep(); }} onContextMenu={event => event.preventDefault()}
    className="trade-time-step flex shrink-0 touch-none select-none items-center justify-center rounded-md text-zinc-300 transition-colors hover:bg-zinc-700/60 active:bg-zinc-700 size-9 sm:size-7">
    <Icon className="size-3.5" aria-hidden="true" />
  </button>;
}

function TimeStepper({ value, onChange, label }) {
  const [hour, minute] = value.split(":");
  const part = (unit, text, name) => <div className="flex items-center gap-0.5" role="group" aria-label={`${label} – ${name}`}>
    <StepButton label={`${name} −`} icon={Minus} onStep={() => onChange(current => stepClock(current, unit, -1))} />
    <span className="w-7 text-center text-[15px] sm:w-6 sm:text-[13px] font-semibold tabular-nums text-zinc-100">{text}</span>
    <StepButton label={`${name} +`} icon={Plus} onStep={() => onChange(current => stepClock(current, unit, 1))} />
  </div>;
  return <div className="trade-time-stepper mt-1 flex h-11 items-center justify-between rounded-lg px-1.5 sm:h-9">
    <span className="pl-1 text-[12px] text-zinc-400">{t("Time")}</span>
    <div className="flex items-center gap-1">
      {part("hour", hour, t("Hour"))}
      <span aria-hidden="true" className="text-[13px] font-semibold text-zinc-500">:</span>
      {part("minute", minute, t("Minute"))}
    </div>
  </div>;
}

/**
 * Date picker laid out like Notion's: date rows on top (day on the left, time on the right), a
 * compact month calendar, then settings. With `pair` (the trade's exit), the End date switch adds a
 * second row so one picker sets both the entry and the exit. `withTime` false hides the clock.
 */
export default function DateTimePicker({value, onChange, onBlur, label, id, invalid, ref: triggerRef, pair, combined = false, onCombinedChange, withTime = true, includeTime}) {
  useLanguage();
  const display = useDateDisplay();
  const auth = useAuth();
  const timezone = getUserTimezone();
  const [open,setOpen]=useState(false),[mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 639px)').matches);
  const [active,setActive]=useState('start');
  const panelRef=useRef(null);
  const switchId=useId(), timeSwitchId=useId();
  const [now,setNow]=useState(()=>new Date().toISOString());
  const today=parseTradeDateTime(toTradeDateTimeInput(now,timezone));
  const both = !!pair && combined;
  const rows = [{key:'start', value, onChange, label}, ...(both ? [{key:'end', ...pair}] : [])];
  const editing = rows.find(row => row.key === active) ?? rows[0];
  const [month,setMonth]=useState(()=>parseTradeDateTime(value)||today);
  useEffect(()=>{
    if(!open)return;
    const update=()=>setNow(new Date().toISOString());
    const timer=setInterval(update,30000);
    document.addEventListener('visibilitychange',update);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};
  },[open]);
  function changeOpen(next){
    lastClock.current=null;
    if(next){
      const instant=new Date().toISOString();
      setNow(instant);
      setActive('start');
      setMonth(parseTradeDateTime(value)||parseTradeDateTime(toTradeDateTimeInput(instant,timezone)));
    }
    setOpen(next);
    if(!next)onBlur?.();
  }
  function focusRow(row){
    lastClock.current=null;
    setActive(row.key);
    const shown = parseTradeDateTime(row.value) || parseTradeDateTime(value);
    if(shown)setMonth(shown);
  }
  // A new exit starts from the entry, so setting only a day or a time keeps the other part sensible.
  const baseOf = row => row.value || (row.key === 'end' ? value : "");
  function setClock(row, clock){
    const next=changeTradeClock(baseOf(row),clock,timezone);
    if(!parseTradeDateTime(row.value))setMonth(parseTradeDateTime(next));
    row.onChange(next);
  }
  // Held step buttons fire faster than React re-renders, so each step builds on the last clock sent.
  const lastClock=useRef(null);
  function stepEditing(update){
    const base=lastClock.current?.key===editing.key?lastClock.current.clock:clockOf(baseOf(editing)||toTradeDateTimeInput(now,timezone));
    const clock=update(base);
    lastClock.current={key:editing.key,clock};
    setClock(editing,clock);
  }
  function setDay(date){
    if(!date)return;
    const next=changeTradeDate(baseOf(editing),date);
    editing.onChange(withTime ? next : `${next.split("T")[0]}T00:00:00`);
  }
  function selectNow(){
    const instant=new Date().toISOString();
    const current=toTradeDateTimeInput(instant,timezone);
    setNow(instant);
    setMonth(parseTradeDateTime(current));
    editing.onChange(current);
  }
  function toggleEnd(next){
    onCombinedChange?.(next);
    if(next){setActive('end');const shown=parseTradeDateTime(pair?.value)||parseTradeDateTime(value);if(shown)setMonth(shown);}
    else setActive('start');
  }
  useEffect(()=>{const media=window.matchMedia('(max-width: 639px)');const update=()=>setMobile(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const Surface=mobile?Dialog:Popover, Trigger=mobile?DialogTrigger:PopoverTrigger, Content=mobile?MobilePickerContent:AnchoredPickerContent;
  function close(){setOpen(false);onBlur?.();}

  const start=parseTradeDateTime(value), end=both?parseTradeDateTime(pair.value):null;
  const selected=parseTradeDateTime(editing.value);
  const [startDay,endDay]=[dayStart(start),dayStart(end)];
  const ranged = both && startDay!==null && endDay!==null && endDay>startDay;
  const modifiers = both ? {
    rangeStart: date => ranged && dayStart(date)===startDay,
    rangeEnd: date => ranged && dayStart(date)===endDay,
    rangeMiddle: date => ranged && dayStart(date)>startDay && dayStart(date)<endDay,
    otherEnd: date => {const other=active==='end'?startDay:endDay;return other!==null && dayStart(date)===other;},
  } : undefined;
  const triggerLabel = both ? `${label} → ${pair.label}` : label;
  const day = (date, options = FULL) => formatDay(date, display.date, options, getLanguage());
  const clock = raw => formatClock(clockOf(raw), display.time);
  const shown = (date, raw) => date ? <>{day(date, both ? SHORT : FULL)}{withTime && <span className="ml-1.5 text-xs tabular-nums text-zinc-400">{clock(raw)}</span>}</> : null;
  const zoneValue = auth?.user?.timezone || "browser";
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const formatControls = compact => {
    const zoneDisplay = timeZoneOptions().find(zone => zone.value === (zoneValue === "browser" ? browserZone : zoneValue))?.offset || zoneValue;
    const zoneOptionsList = [{ value: "browser", label: `${t("Browser")} (${browserZone.replaceAll("_", " ")})` }, ...timeZoneOptions()];
    const changeZone = zone => auth.updatePreferences({ timezone: zone === "browser" ? "" : zone }).catch(() => {});
    if (compact) {
      // Desktop keeps its height: the three formats share one quiet row.
      const pill = "h-7 w-auto min-w-0 gap-1 border-0 bg-transparent px-1.5 text-[12px] text-zinc-400 hover:border-0 hover:text-zinc-100 focus-visible:ring-0";
      return <div className="flex items-center justify-between gap-1 px-1 py-0.5">
        <SelectField label={t("Date format")} value={display.date} options={DATE_FORMATS} onValueChange={date => setDateDisplay({ date })} allowClear={false} translateOptions className={pill} />
        {withTime && <SelectField label={t("Time format")} value={display.time} options={TIME_FORMATS} onValueChange={time => setDateDisplay({ time })} allowClear={false} translateOptions className={pill} />}
        {withTime && auth?.updatePreferences && <SelectField label={t("Time zone")} value={zoneValue} valueDisplay={zoneDisplay} options={zoneOptionsList} onValueChange={changeZone} allowClear={false} className={pill} />}
      </div>;
    }
    return <>
      <SettingSelect label={t("Date format")} value={display.date} options={DATE_FORMATS} onChange={date => setDateDisplay({ date })} />
      {withTime && <SettingSelect label={t("Time format")} value={display.time} options={TIME_FORMATS} onChange={time => setDateDisplay({ time })} />}
      {withTime && auth?.updatePreferences && <SettingSelect translateOptions={false} label={t("Time zone")} value={zoneValue} display={zoneDisplay} options={zoneOptionsList} onChange={changeZone} />}
    </>;
  };

  return <Surface open={open} onOpenChange={changeOpen}>
    <Trigger asChild>
      <button ref={triggerRef} id={id} type="button" aria-label={triggerLabel} aria-invalid={invalid || (both && pair.invalid) || undefined} className="flex min-h-9 w-full min-w-0 items-center gap-2 rounded-md border border-transparent px-2 py-1.5 text-left text-[13px] outline-none transition-colors hover:bg-zinc-800/50 focus-visible:ring-2 focus-visible:ring-zinc-400/40 aria-[invalid=true]:border-red-400">
        <span className="min-w-0 truncate text-zinc-200">{shown(start, value) || <span data-empty className="text-zinc-500">{"EMPTY"}</span>}</span>
        {both && <><ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-zinc-500"/><span className="min-w-0 truncate text-zinc-200">{shown(end, pair.value) || <span className="text-zinc-500">{t("Add end")}</span>}</span></>}
      </button>
    </Trigger>
    <Content ref={panelRef} {...(mobile?{title:t(label),sheetOpen:open,onDismiss:close,role:'dialog','aria-label':`${label} calendar`,onOpenAutoFocus:event=>{event.preventDefault();panelRef.current?.focus({preventScroll:true});},className:'trade-date-popover'}:{title:t(triggerLabel),hideTitle:true,role:'dialog','aria-label':`${label} calendar`,className:'trade-date-popover w-[min(256px,calc(100vw-24px))] overflow-y-auto rounded-xl p-2'})}>
      {mobile ? <>
      <div data-sheet-scroll className='min-h-0 space-y-2 overflow-y-auto overscroll-contain'>
      <div className="trade-date-group space-y-1 rounded-xl p-1.5">
        {rows.map(row => {const date=parseTradeDateTime(row.value);return <div key={row.key} data-active={row.key===editing.key||undefined} className="trade-date-row flex h-9 items-center rounded-lg border px-2.5 text-[13px] sm:h-8 sm:text-[12.5px]">
          <button type="button" aria-label={`${row.label}: ${t("choose day")}`} aria-pressed={row.key===editing.key} onClick={()=>focusRow(row)} className="min-w-0 flex-1 truncate text-left tabular-nums">
            {date ? day(date) : <span className="text-zinc-500">{day(today)}</span>}
          </button>
          {withTime && <><span aria-hidden="true" className="trade-date-divider h-4 w-px shrink-0"/>
            <ClockInput className="min-w-0 flex-1 pl-3" label={`${row.label} – ${t("Time")}`} value={row.value ? clock(row.value) : ""} placeholder={clock(toTradeDateTimeInput(now,timezone))} onFocus={()=>focusRow(row)} onCommit={clock=>{lastClock.current=null;setClock(row,clock);}}/></>}
        </div>;})}
      </div>
      <div className="trade-date-group rounded-xl px-1.5 pb-1 pt-0.5">
      <DayPicker locale={getLanguage() === "fr-FR" ? fr : enUS} mode="single" selected={selected || undefined} today={today} month={month} onMonthChange={setMonth} onSelect={setDay} modifiers={modifiers} modifiersClassNames={both?{rangeStart:'trade-range-start',rangeEnd:'trade-range-end',rangeMiddle:'trade-range-middle',otherEnd:'trade-other-end'}:undefined}
        formatters={{formatCaption:date=>formatDate(date,{month:"short",year:"numeric"}),formatWeekdayName:date=>formatDate(date,{weekday:"short"}).slice(0,2)}}
        timeZone="UTC" showOutsideDays weekStartsOn={1} navLayout="after" startMonth={new Date(Date.UTC(1970,0,1))} endMonth={new Date(Date.UTC(2100,11,31))} />
      </div>
      <div className="trade-date-group divide-y divide-white/5 overflow-hidden rounded-xl">
        {pair && <label htmlFor={switchId} className="trade-date-setting relative flex cursor-pointer items-center justify-between gap-3 px-3 text-zinc-200">
          <span>{t("End date")}</span>
          <input id={switchId} type="checkbox" role="switch" aria-checked={both} checked={both} onChange={event=>toggleEnd(event.target.checked)} className="peer sr-only"/>
          <span aria-hidden="true" className="trade-switch relative shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"/>
        </label>}
        {includeTime && <label htmlFor={timeSwitchId} className="trade-date-setting relative flex cursor-pointer items-center justify-between gap-3 px-3 text-zinc-200">
          <span>{t("Include time")}</span>
          <input id={timeSwitchId} type="checkbox" role="switch" aria-checked={!!includeTime.value} checked={!!includeTime.value} onChange={event=>includeTime.onChange(event.target.checked)} className="peer sr-only"/>
          <span aria-hidden="true" className="trade-switch relative shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"/>
        </label>}
        {formatControls(false)}
        <button type="button" className="trade-date-setting flex w-full items-center px-3 text-left text-zinc-400 hover:text-zinc-100" onClick={()=>{editing.onChange("");if(!both){setOpen(false);onBlur?.();}}}>{t("Clear")}</button>
      </div>
      </div>
      </> : <>
      <div data-sheet-scroll className={mobile?'min-h-0 overflow-y-auto overscroll-contain':'contents'}>
      <div className="trade-date-card space-y-1">
        {rows.map(row => {const date=parseTradeDateTime(row.value);return <div key={row.key} data-active={row.key===editing.key||undefined} className="trade-date-row flex h-8 items-center rounded-md border px-2 text-[12.5px]">
          <button type="button" aria-label={`${row.label}: ${t("choose day")}`} aria-pressed={row.key===editing.key} onClick={()=>focusRow(row)} className="min-w-0 flex-1 truncate text-left">
            {date ? day(date) : <span className="text-zinc-500">{row.key==='end'?t("End"):t("Date")}</span>}
          </button>
          {withTime && <><span aria-hidden="true" className="trade-date-divider mx-1.5 h-3.5 w-px shrink-0"/>
            <ClockInput className={display.time==="12"?"w-16 shrink-0 text-right":undefined} label={`${row.label} – ${t("Time")}`} value={clock(row.value)} onFocus={()=>focusRow(row)} onCommit={clock=>{lastClock.current=null;setClock(row,clock);}}/></>}
        </div>;})}
      </div>
      <DayPicker locale={getLanguage() === "fr-FR" ? fr : enUS} mode="single" selected={selected || undefined} today={today} month={month} onMonthChange={setMonth} onSelect={setDay} modifiers={modifiers} modifiersClassNames={both?{rangeStart:'trade-range-start',rangeEnd:'trade-range-end',rangeMiddle:'trade-range-middle',otherEnd:'trade-other-end'}:undefined}
        formatters={{formatCaption:date=>formatDate(date,{month:"short",year:"numeric"}),formatWeekdayName:date=>formatDate(date,{weekday:"short"}).slice(0,2)}}
        timeZone="UTC" showOutsideDays weekStartsOn={1} navLayout="after" startMonth={new Date(Date.UTC(1970,0,1))} endMonth={new Date(Date.UTC(2100,11,31))} className="mt-0.5" />
      {withTime && <TimeStepper label={editing.label} value={clockOf(baseOf(editing)||toTradeDateTimeInput(now,timezone))} onChange={stepEditing} />}
      <div className="trade-date-settings mt-1 divide-y divide-white/5 overflow-hidden rounded-lg">
        {pair && <label htmlFor={switchId} className="relative flex cursor-pointer items-center justify-between gap-3 px-2.5 py-1.5 text-[12px] text-zinc-300">
          <span>{t("End date")}</span>
          <input id={switchId} type="checkbox" role="switch" aria-checked={both} checked={both} onChange={event=>toggleEnd(event.target.checked)} className="peer sr-only"/>
          <span aria-hidden="true" className="trade-switch relative h-4 w-7 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"/>
        </label>}
        {includeTime && <label htmlFor={timeSwitchId} className="relative flex cursor-pointer items-center justify-between gap-3 px-2.5 py-1.5 text-[12px] text-zinc-300">
          <span>{t("Include time")}</span>
          <input id={timeSwitchId} type="checkbox" role="switch" aria-checked={!!includeTime.value} checked={!!includeTime.value} onChange={event=>includeTime.onChange(event.target.checked)} className="peer sr-only"/>
          <span aria-hidden="true" className="trade-switch relative h-4 w-7 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"/>
        </label>}
        {formatControls(true)}
      </div>
      </div>
      <div className="mt-1.5 flex shrink-0 items-center justify-between border-t border-zinc-800/80 pt-1.5">
        <button type="button" className="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10" onClick={selectNow}>{t("Now")}</button>
        <div className="flex items-center gap-2"><button type="button" className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:text-zinc-100" onClick={()=>{editing.onChange("");if(!both){setOpen(false);onBlur?.();}}}>{t("Clear")}</button><Button type="button" size="sm" className="h-7 rounded-md px-3 text-xs" onClick={()=>{setOpen(false);onBlur?.();}}>{t("Done")}</Button></div>
      </div>
      </>}
    </Content>
  </Surface>;
}
