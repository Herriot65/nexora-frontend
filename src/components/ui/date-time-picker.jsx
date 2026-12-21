import { fr, enUS } from "date-fns/locale";
import { getLanguage, translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useEffect, useId, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { Clock3 } from "lucide-react";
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

export default function DateTimePicker({value, onChange, onBlur, label, id, invalid, ref: triggerRef}) {
  useLanguage();
  const timezone = getUserTimezone();
  const [open,setOpen]=useState(false),[mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 639px)').matches);
  const panelRef=useRef(null);
  const timeId=useId();
  const [now,setNow]=useState(()=>new Date().toISOString());
  const today=parseTradeDateTime(toTradeDateTimeInput(now,timezone));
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
      setMonth(parseTradeDateTime(value)||parseTradeDateTime(toTradeDateTimeInput(instant,timezone)));
    }
    setOpen(next);
    if(!next)onBlur?.();
  }
  function selectNow(){
    const instant=new Date().toISOString();
    const current=toTradeDateTimeInput(instant,timezone);
    setNow(instant);
    setMonth(parseTradeDateTime(current));
    onChange(current);
  }
  useEffect(()=>{const media=window.matchMedia('(max-width: 639px)');const update=()=>setMobile(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const Surface=mobile?Dialog:Popover, Trigger=mobile?DialogTrigger:PopoverTrigger, Content=mobile?MobilePickerContent:AnchoredPickerContent;
  function close(){setOpen(false);onBlur?.();}
  const selected=parseTradeDateTime(value);
  const time=value?.split("T")[1] || "00:00:00";
  const [hour,minute]=time.split(":");
  const dateLabel=selected ? new Intl.DateTimeFormat(getLanguage(),{timeZone:"UTC",month:"short",day:"numeric",year:"numeric"}).format(selected) : null;
  return <Surface open={open} onOpenChange={changeOpen}>
    <Trigger asChild>
      <button ref={triggerRef} id={id} type="button" aria-label={label} aria-invalid={invalid || undefined} className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-left text-[13px] outline-none transition-colors hover:border-zinc-600 focus-visible:ring-2 focus-visible:ring-zinc-400/40 aria-[invalid=true]:border-red-400">
        <span className="min-w-0 flex-1 truncate text-zinc-200">{dateLabel || <span data-empty className="text-zinc-500">{"EMPTY"}</span>}</span>
        {selected && <span className="shrink-0 text-xs tabular-nums text-zinc-400">{hour}:{minute}</span>}
      </button>
    </Trigger>
    <Content ref={panelRef} {...(mobile?{title:label,sheetOpen:open,onDismiss:close,role:'dialog','aria-label':`${label} calendar`,onOpenAutoFocus:event=>{event.preventDefault();panelRef.current?.focus({preventScroll:true});},className:'trade-date-popover'}:{title:t(label),role:'dialog','aria-label':`${label} calendar`,className:'trade-date-popover w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-xl p-3'})}>
      <div data-sheet-scroll className={mobile?'min-h-0 overflow-y-auto overscroll-contain':'contents'}>
      <DayPicker locale={getLanguage() === "fr-FR" ? fr : enUS} mode="single" selected={selected || undefined} today={today} month={month} onMonthChange={setMonth} onSelect={date=>{if(date)onChange(changeTradeDate(value,date));}} timeZone="UTC" showOutsideDays weekStartsOn={1} captionLayout="dropdown" navLayout="after" startMonth={new Date(Date.UTC(1970,0,1))} endMonth={new Date(Date.UTC(2100,11,31))} components={{Dropdown:CalendarDropdown}} />
      <div className="mt-2 border-t border-zinc-800 pt-2">
        <label htmlFor={timeId} className="mb-2 flex items-center gap-1.5 text-xs text-zinc-400"><Clock3 className="size-3.5"/>{t("Time")}</label>
        <input id={timeId} aria-label={`${label} – ${t("Time")}`} type="time" step="60" value={`${hour}:${minute}`}
          onChange={event=>{
            if(!event.target.value)return;
            const next=changeTradeClock(value,event.target.value,timezone);
            if(!selected)setMonth(parseTradeDateTime(next));
            onChange(next);
          }}
          className="trade-time-input h-11 w-full min-w-0 rounded-lg border border-zinc-800 bg-transparent px-3 text-base tabular-nums outline-none focus:border-primary"/>
      </div>
      </div>
      <div className="shrink-0 flex items-center justify-between border-t border-zinc-800 pt-2">
        <button type="button" className="rounded px-2 py-1 text-xs text-zinc-400 hover:text-zinc-100" onClick={selectNow}>{t("Now")}</button>
        <div className="flex items-center gap-2"><button type="button" className="rounded px-2 py-1 text-xs text-zinc-500 hover:text-zinc-100" onClick={()=>{onChange("");setOpen(false);onBlur?.();}}>{t("Clear")}</button><Button type="button" size="sm" onClick={()=>{setOpen(false);onBlur?.();}}>{t("Done")}</Button></div>
      </div>
    </Content>
  </Surface>;
}
