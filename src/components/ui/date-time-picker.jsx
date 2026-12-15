import { fr, enUS } from "date-fns/locale";
import { getLanguage, translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useEffect, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { Clock3 } from "lucide-react";
import { Popover, PopoverTrigger } from "./popover";
import AnchoredPickerContent from "./anchored-picker-content";
import { Dialog, DialogTrigger } from "./dialog";
import MobilePickerContent from "./mobile-picker-content";
import SelectField from "./select-field";
import { Button } from "./button";
import { parseTradeDateTime, toTradeDateTimeInput, changeTradeDate, changeTradeTime } from "@/lib/tradeDateTime";
import "react-day-picker/style.css";
import "./date-time-picker.css";
import { getUserTimezone } from "@/lib/timezone";



function TimeInput({ value, max, label, onCommit }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      aria-label={label}
      type="text"
      inputMode="numeric"
      maxLength={2}
      value={draft ?? value}
      onFocus={event => { setDraft(value); event.target.select(); }}
      onChange={event => {
        const next = event.target.value;
        if (!/^\d{0,2}$/.test(next) || Number(next) > max) return;
        setDraft(next);
        // A sheet can unmount on Escape or swipe without firing blur.
        // Keep the form current while preserving the user's unpadded input.
        if (next !== "") onCommit(next.padStart(2, "0"));
      }}
      onBlur={() => {
        if (draft === "") onCommit("00");
        setDraft(null);
      }}
      onKeyDown={event => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      className="h-9 w-full min-w-0 rounded-lg border border-zinc-800 bg-transparent text-center text-sm tabular-nums outline-none focus:border-primary"
    />
  );
}

export function CalendarDropdown({ options, value, onChange, "aria-label": label, disabled }) {
  useLanguage();
  return <SelectField value={value} onValueChange={next=>onChange?.({target:{value:next}})} options={options} label={label} disabled={disabled} showChevron={false} allowClear={false} className="h-8 w-auto shrink-0 border-transparent bg-transparent px-2" />;
}

export default function DateTimePicker({value, onChange, onBlur, label, id, invalid, ref: triggerRef}) {
  useLanguage();
  const timezone = getUserTimezone();
  const [open,setOpen]=useState(false),[mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 639px)').matches);
  const panelRef=useRef(null);
  useEffect(()=>{const media=window.matchMedia('(max-width: 639px)');const update=()=>setMobile(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const Surface=mobile?Dialog:Popover, Trigger=mobile?DialogTrigger:PopoverTrigger, Content=mobile?MobilePickerContent:AnchoredPickerContent;
  function close(){setOpen(false);onBlur?.();}
  const selected=parseTradeDateTime(value);
  const time=value?.split("T")[1] || "00:00:00";
  const [hour,minute]=time.split(":");
  const dateLabel=selected ? new Intl.DateTimeFormat(getLanguage(),{timeZone:"UTC",month:"short",day:"numeric",year:"numeric"}).format(selected) : null;
  return <Surface open={open} onOpenChange={next=>{setOpen(next);if(!next)onBlur?.();}}>
    <Trigger asChild>
      <button ref={triggerRef} id={id} type="button" aria-label={label} aria-invalid={invalid || undefined} className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-left text-[13px] outline-none transition-colors hover:border-zinc-600 focus-visible:ring-2 focus-visible:ring-zinc-400/40 aria-[invalid=true]:border-red-400">
        <span className="min-w-0 flex-1 truncate text-zinc-200">{dateLabel || <span data-empty className="text-zinc-500">{"EMPTY"}</span>}</span>
        {selected && <span className="shrink-0 text-xs tabular-nums text-zinc-400">{hour}:{minute}</span>}
      </button>
    </Trigger>
    <Content ref={panelRef} {...(mobile?{title:label,sheetOpen:open,onDismiss:close,role:'dialog','aria-label':`${label} calendar`,onOpenAutoFocus:event=>{event.preventDefault();panelRef.current?.focus({preventScroll:true});},className:'trade-date-popover'}:{title:t(label),role:'dialog','aria-label':`${label} calendar`,className:'trade-date-popover w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-xl p-3'})}>
      <div data-sheet-scroll className={mobile?'min-h-0 overflow-y-auto overscroll-contain':'contents'}>
      <DayPicker locale={getLanguage() === "fr-FR" ? fr : enUS} mode="single" selected={selected || undefined} defaultMonth={selected || new Date()} onSelect={date=>{if(date)onChange(changeTradeDate(value,date));}} timeZone="UTC" showOutsideDays weekStartsOn={1} captionLayout="dropdown" navLayout="after" startMonth={new Date(1970,0,1)} endMonth={new Date(2100,11,31)} components={{Dropdown:CalendarDropdown}} />
      <div className="mt-2 border-t border-zinc-800 pt-2">
        <div className="mb-2 flex items-center gap-1.5 text-xs text-zinc-400"><Clock3 className="size-3.5"/>{t("Time (24-hour)")}</div>
        <div className="flex items-center gap-2">
          <TimeInput value={hour} max={23} label={`${label} ${t("hour")}`} onCommit={next=>onChange(changeTradeTime(value,"hour",next))}/>
          <span className="text-zinc-500">:</span>
          <TimeInput value={minute} max={59} label={`${label} ${t("minute")}`} onCommit={next=>onChange(changeTradeTime(value,"minute",next))}/>
        </div>
      </div>
      </div>
      <div className="shrink-0 flex items-center justify-between border-t border-zinc-800 pt-2">
        <button type="button" className="rounded px-2 py-1 text-xs text-zinc-400 hover:text-zinc-100" onClick={()=>onChange(toTradeDateTimeInput(new Date().toISOString(),timezone))}>{t("Now")}</button>
        <div className="flex items-center gap-2"><button type="button" className="rounded px-2 py-1 text-xs text-zinc-500 hover:text-zinc-100" onClick={()=>{onChange("");setOpen(false);onBlur?.();}}>{t("Clear")}</button><Button type="button" size="sm" onClick={()=>{setOpen(false);onBlur?.();}}>{t("Done")}</Button></div>
      </div>
    </Content>
  </Surface>;
}
