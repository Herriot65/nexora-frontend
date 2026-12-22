import { fr, enUS } from "date-fns/locale";
import { getLanguage, translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useEffect, useId, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ArrowRight, Clock3 } from "lucide-react";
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

export function CalendarDropdown({ options, value, onChange, "aria-label": label, disabled }) {
  useLanguage();
  return <SelectField value={value} onValueChange={next=>onChange?.({target:{value:next}})} options={options} label={label} disabled={disabled} showChevron={false} allowClear={false} className="h-8 w-auto shrink-0 border-transparent bg-transparent px-2" />;
}

const dayStart = date => date ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) : null;
function formatDate(date, options) {
  return date ? new Intl.DateTimeFormat(getLanguage(), {timeZone:"UTC", ...options}).format(date) : null;
}
function clockOf(value) {
  const [hour="00", minute="00"] = (value?.split("T")[1] || "00:00:00").split(":");
  return `${hour}:${minute}`;
}

/**
 * Trade date and time picker. With `pair` (the exit field) and `combined` on, one picker sets
 * both the entry and the exit: Entry/Exit tabs switch which value the calendar and clock edit.
 */
export default function DateTimePicker({value, onChange, onBlur, label, id, invalid, ref: triggerRef, pair, combined = false, onCombinedChange}) {
  useLanguage();
  const timezone = getUserTimezone();
  const [open,setOpen]=useState(false),[mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 639px)').matches);
  const [active,setActive]=useState('start');
  const panelRef=useRef(null);
  const timeId=useId(), switchId=useId();
  const [now,setNow]=useState(()=>new Date().toISOString());
  const today=parseTradeDateTime(toTradeDateTimeInput(now,timezone));
  const both = !!pair && combined;
  const editing = both && active === 'end' ? pair : {value, onChange, label};
  const [month,setMonth]=useState(()=>parseTradeDateTime(value)||today);
  useEffect(()=>{
    if(!open)return;
    const update=()=>setNow(new Date().toISOString());
    const timer=setInterval(update,30000);
    document.addEventListener('visibilitychange',update);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};
  },[open]);
  function changeOpen(next){
    if(next){
      const instant=new Date().toISOString();
      setNow(instant);
      setActive('start');
      setMonth(parseTradeDateTime(value)||parseTradeDateTime(toTradeDateTimeInput(instant,timezone)));
    }
    setOpen(next);
    if(!next)onBlur?.();
  }
  function switchTo(next){
    setActive(next);
    const target = next === 'end' ? pair?.value : value;
    const shown = parseTradeDateTime(target) || parseTradeDateTime(value);
    if(shown)setMonth(shown);
  }
  function selectNow(){
    const instant=new Date().toISOString();
    const current=toTradeDateTimeInput(instant,timezone);
    setNow(instant);
    setMonth(parseTradeDateTime(current));
    editing.onChange(current);
  }
  // A new exit starts on the entry's day, so picking only a time keeps both on the same date.
  function changeClock(clock){
    const base = editing.value || (editing === pair ? value : "");
    const next=changeTradeClock(base,clock,timezone);
    if(!parseTradeDateTime(editing.value))setMonth(parseTradeDateTime(next));
    editing.onChange(next);
  }
  function changeDay(date){
    if(!date)return;
    const base = editing.value || (editing === pair && value ? `${value.split("T")[0]}T${value.split("T")[1]}` : "");
    editing.onChange(changeTradeDate(base,date));
  }
  function toggleCombined(next){
    onCombinedChange?.(next);
    setActive(next && value && !pair?.value ? 'end' : 'start');
    if(next && value && !pair?.value){const shown=parseTradeDateTime(value);if(shown)setMonth(shown);}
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
  const short = {month:"short",day:"numeric"};
  const triggerLabel = both ? `${label} → ${pair.label}` : label;
  const heading = selected ? formatDate(selected,{weekday:"long",month:"long",day:"numeric",year:"numeric"}) : t("Pick a day");
  const tab = (key, title, current) => <button key={key} type="button" role="tab" aria-selected={active===key} onClick={()=>switchTo(key)}
    className="trade-date-tab flex min-w-0 flex-1 flex-col items-start rounded-lg px-2.5 py-1.5 text-left">
    <span className="text-[10px] font-medium uppercase tracking-[0.12em] opacity-70">{title}</span>
    <span className="w-full truncate text-[13px] tabular-nums">{parseTradeDateTime(current) ? `${formatDate(parseTradeDateTime(current),short)} · ${clockOf(current)}` : t("Not set")}</span>
  </button>;

  return <Surface open={open} onOpenChange={changeOpen}>
    <Trigger asChild>
      <button ref={triggerRef} id={id} type="button" aria-label={triggerLabel} aria-invalid={invalid || (both && pair.invalid) || undefined} className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-left text-[13px] outline-none transition-colors hover:border-zinc-600 focus-visible:ring-2 focus-visible:ring-zinc-400/40 aria-[invalid=true]:border-red-400">
        {both ? <span className="flex min-w-0 flex-1 items-center gap-2">
          {start ? <span className="truncate text-zinc-200">{formatDate(start,short)} <span className="text-xs tabular-nums text-zinc-400">{clockOf(value)}</span></span> : <span data-empty className="text-zinc-500">{"EMPTY"}</span>}
          <ArrowRight className="size-3.5 shrink-0 text-zinc-500"/>
          {end ? <span className="truncate text-zinc-200">{formatDate(end,short)} <span className="text-xs tabular-nums text-zinc-400">{clockOf(pair.value)}</span></span> : <span className="truncate text-zinc-500">{t("Add exit")}</span>}
        </span> : <>
          <span className="min-w-0 flex-1 truncate text-zinc-200">{start ? formatDate(start,{month:"short",day:"numeric",year:"numeric"}) : <span data-empty className="text-zinc-500">{"EMPTY"}</span>}</span>
          {start && <span className="shrink-0 text-xs tabular-nums text-zinc-400">{clockOf(value)}</span>}
        </>}
      </button>
    </Trigger>
    <Content ref={panelRef} {...(mobile?{title:triggerLabel,sheetOpen:open,onDismiss:close,role:'dialog','aria-label':`${label} calendar`,onOpenAutoFocus:event=>{event.preventDefault();panelRef.current?.focus({preventScroll:true});},className:'trade-date-popover'}:{title:t(triggerLabel),role:'dialog','aria-label':`${label} calendar`,className:'trade-date-popover w-[min(320px,calc(100vw-24px))] overflow-y-auto rounded-2xl p-3'})}>
      <div data-sheet-scroll className={mobile?'min-h-0 overflow-y-auto overscroll-contain':'contents'}>
      {both ? <div role="tablist" aria-label={t("Which date to set")} className="trade-date-tabs mb-2 flex gap-1 rounded-xl p-1">
        {tab('start', label, value)}{tab('end', pair.label, pair.value)}
      </div> : <p className="trade-date-heading mb-1 px-1 text-[15px] font-medium">{heading}</p>}
      <DayPicker locale={getLanguage() === "fr-FR" ? fr : enUS} mode="single" selected={selected || undefined} today={today} month={month} onMonthChange={setMonth} onSelect={changeDay} modifiers={modifiers} modifiersClassNames={both?{rangeStart:'trade-range-start',rangeEnd:'trade-range-end',rangeMiddle:'trade-range-middle',otherEnd:'trade-other-end'}:undefined} timeZone="UTC" showOutsideDays weekStartsOn={1} captionLayout="dropdown" navLayout="after" startMonth={new Date(Date.UTC(1970,0,1))} endMonth={new Date(Date.UTC(2100,11,31))} components={{Dropdown:CalendarDropdown}} />
      <div className="trade-date-clock mt-2 flex items-center gap-2 rounded-xl px-3 py-2">
        <Clock3 aria-hidden="true" className="size-4 shrink-0 text-zinc-400"/>
        <label htmlFor={timeId} className="text-xs text-zinc-400">{t("Time")}</label>
        <input id={timeId} aria-label={`${editing.label} – ${t("Time")}`} type="time" step="60" value={clockOf(editing.value)}
          onChange={event=>{if(event.target.value)changeClock(event.target.value);}}
          className="trade-time-input ml-auto h-9 w-[7.5rem] min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-right text-base font-medium tabular-nums outline-none focus:border-primary"/>
      </div>
      {pair && <label htmlFor={switchId} className="trade-date-switch mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] text-zinc-300">
        <span>{t("Set exit here too")}</span>
        <input id={switchId} type="checkbox" role="switch" aria-checked={both} checked={both} onChange={event=>toggleCombined(event.target.checked)} className="peer sr-only"/>
        <span aria-hidden="true" className="trade-switch relative h-5 w-9 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"/>
      </label>}
      </div>
      <div className="shrink-0 mt-2 flex items-center justify-between border-t border-zinc-800 pt-2">
        <button type="button" className="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10" onClick={selectNow}>{t("Now")}</button>
        <div className="flex items-center gap-2"><button type="button" className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:text-zinc-100" onClick={()=>{editing.onChange("");if(!both){setOpen(false);onBlur?.();}}}>{t("Clear")}</button><Button type="button" size="sm" onClick={()=>{setOpen(false);onBlur?.();}}>{t("Done")}</Button></div>
      </div>
    </Content>
  </Surface>;
}
