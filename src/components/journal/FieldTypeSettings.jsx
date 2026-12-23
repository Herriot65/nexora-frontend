import { useContext } from "react";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import SelectField from "@/components/ui/select-field";
import { NUMBER_FORMATS, RATING_STYLES, formulaNameList, formulaProblem } from "@/lib/tradeCustomFields";
import { CustomFieldContext } from "./customFieldContext";

function FormulaSettings({config,onChange,self}) {
  useLanguage();
  const {fields}=useContext(CustomFieldContext);
  const problem=config.expression?formulaProblem(config.expression,fields,self):"";
  return <div className="space-y-3">
    <div className="space-y-1.5"><label htmlFor="custom-field-formula" className="text-xs text-zinc-400">{t("Formula")}</label>
      <textarea id="custom-field-formula" rows={2} maxLength={500} value={config.expression} onChange={event=>onChange({expression:event.target.value})} placeholder="{PnL $} / {Risk $}" spellCheck={false}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 font-mono text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40"/>
      {problem?<p role="alert" className="text-[11px] text-red-400">{t(problem)}</p>:<p className="text-[11px] text-zinc-500">{t("Tap a name to add it. Use + - * / and round, min, max, abs, if.")}</p>}
      <div className="flex flex-wrap gap-1">{formulaNameList(fields,self).map(name=><button key={name} type="button" onClick={()=>onChange({expression:`${config.expression}${config.expression&&!/\s$/.test(config.expression)?" ":""}{${name}}`})} className="rounded-md bg-zinc-800/70 px-1.5 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-700">{name}</button>)}</div>
    </div>
    <FieldTypeSettings type="number" config={config} onChange={onChange}/>
  </div>;
}

// Type settings shown when a field is added or edited: a number's format and decimals, a rating's style, a date's time and end.
export default function FieldTypeSettings({type,config,onChange,self=null}) {
  useLanguage();
  const row="space-y-1.5";
  if(type==="number") return <div className="grid grid-cols-2 gap-3">
    <div className={row}><label htmlFor="custom-field-format" className="text-xs text-zinc-400">{t("Number format")}</label><SelectField translateOptions id="custom-field-format" label={t("Number format")} value={config.format} onValueChange={format=>onChange({format})} options={NUMBER_FORMATS} allowClear={false}/></div>
    <div className={row}><label htmlFor="custom-field-decimals" className="text-xs text-zinc-400">{t("Decimals")}</label><SelectField id="custom-field-decimals" label={t("Decimals")} value={String(config.decimals)} onValueChange={decimals=>onChange({decimals:Number(decimals)})} options={[0,1,2,3,4].map(value=>({value:String(value),label:String(value)}))} allowClear={false}/></div>
  </div>;
  if(type==="formula") return <FormulaSettings config={config} onChange={onChange} self={self}/>;
  if(type==="rating") return <div className={row}><label htmlFor="custom-field-rating" className="text-xs text-zinc-400">{t("Rating style")}</label><SelectField translateOptions id="custom-field-rating" label={t("Rating style")} value={config.style} onValueChange={style=>onChange({style})} options={RATING_STYLES} allowClear={false}/></div>;
  if(type==="date") return <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">{[["end","End date"],["time","Include time"]].map(([key,label])=>
    <label key={key} className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-[13px] text-zinc-200">
      <span>{t(label)}</span>
      <input type="checkbox" role="switch" checked={!!config[key]} onChange={event=>onChange({[key]:event.target.checked})} className="size-4 accent-[hsl(var(--primary))]"/>
    </label>)}</div>;
  return null;
}
