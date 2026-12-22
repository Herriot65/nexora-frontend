import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useContext, useState } from "react";
import { Controller } from "react-hook-form";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import EntryFieldActions from "./EntryFieldActions";
import TradeFieldDragHandle from "./TradeFieldDragHandle";
import PropertyComment from "./PropertyComment";
import SelectField from "@/components/ui/select-field";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { TRADE_SECTIONS, CUSTOM_FIELD_TYPES, NUMBER_FORMATS, RATING_STYLES, OPTION_FIELD_TYPES, WIDE_FIELD_TYPES, customFieldOptions, fieldConfig, formulaNameList, formulaProblem } from "@/lib/tradeCustomFields";
import CustomFieldInput from "./CustomFieldInput";
import { CustomFieldContext } from "./customFieldContext";

function FormulaSettings({config,onChange}) {
  useLanguage();
  const {fields}=useContext(CustomFieldContext);
  const problem=config.expression?formulaProblem(config.expression,fields):"";
  return <div className="space-y-3">
    <div className="space-y-1.5"><label htmlFor="custom-field-formula" className="text-xs text-zinc-400">{t("Formula")}</label>
      <textarea id="custom-field-formula" rows={2} maxLength={500} value={config.expression} onChange={event=>onChange({expression:event.target.value})} placeholder="{PnL $} / {Risk $}" spellCheck={false}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 font-mono text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40"/>
      {problem?<p role="alert" className="text-[11px] text-red-400">{t(problem)}</p>:<p className="text-[11px] text-zinc-500">{t("Tap a name to add it. Use + - * / and round, min, max, abs, if.")}</p>}
      <div className="flex flex-wrap gap-1">{formulaNameList(fields).map(name=><button key={name} type="button" onClick={()=>onChange({expression:`${config.expression}${config.expression&&!/\s$/.test(config.expression)?" ":""}{${name}}`})} className="rounded-md bg-zinc-800/70 px-1.5 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-700">{name}</button>)}</div>
    </div>
    <FieldTypeSettings type="number" config={config} onChange={onChange}/>
  </div>;
}

// Type settings shown when a field is added: a number's format and decimals, a rating's style, a date's time.
export function FieldTypeSettings({type,config,onChange}) {
  useLanguage();
  const row="space-y-1.5";
  if(type==="number") return <div className="grid grid-cols-2 gap-3">
    <div className={row}><label htmlFor="custom-field-format" className="text-xs text-zinc-400">{t("Number format")}</label><SelectField translateOptions id="custom-field-format" label={t("Number format")} value={config.format} onValueChange={format=>onChange({format})} options={NUMBER_FORMATS} allowClear={false}/></div>
    <div className={row}><label htmlFor="custom-field-decimals" className="text-xs text-zinc-400">{t("Decimals")}</label><SelectField id="custom-field-decimals" label={t("Decimals")} value={String(config.decimals)} onValueChange={decimals=>onChange({decimals:Number(decimals)})} options={[0,1,2,3,4].map(value=>({value:String(value),label:String(value)}))} allowClear={false}/></div>
  </div>;
  if(type==="formula") return <FormulaSettings config={config} onChange={onChange}/>;
  if(type==="rating") return <div className={row}><label htmlFor="custom-field-rating" className="text-xs text-zinc-400">{t("Rating style")}</label><SelectField translateOptions id="custom-field-rating" label={t("Rating style")} value={config.style} onValueChange={style=>onChange({style})} options={RATING_STYLES} allowClear={false}/></div>;
  if(type==="date") return <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-zinc-800 px-3 py-2.5 text-[13px] text-zinc-200">
    <span>{t("Include time")}</span>
    <input type="checkbox" role="switch" checked={!!config.time} onChange={event=>onChange({time:event.target.checked})} className="size-4 accent-[hsl(var(--primary))]"/>
  </label>;
  return null;
}

function AddField({section,onCreate,onClose,allowSection=false,flat=false}) {
  useLanguage();
  const [label,setLabel]=useState("");
  const [type,setType]=useState("text");
  const [options,setOptions]=useState("");
  const [config,setConfig]=useState({});
  const {fields:contextFields}=useContext(CustomFieldContext);
  const [selectedSection,setSelectedSection]=useState(section ?? TRADE_SECTIONS[0].value);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const targetSection=section ?? selectedSection;
  const sectionLabel=TRADE_SECTIONS.find(item=>item.value===targetSection)?.label;
  async function submit(event) {
    event.preventDefault();event.stopPropagation();
    if(!label.trim()) {setError("Enter a field name.");return;}
    const choices=OPTION_FIELD_TYPES.has(type)?customFieldOptions(options):[];
    if(type==="select"&&!choices.length) {setError("Add at least one dropdown option.");return;}
    setBusy(true);setError("");
    const settings=fieldConfig({field_type:type,config});
    if(type==="formula"){const problem=formulaProblem(settings.expression,contextFields);if(problem){setError(problem);return;}}
    try {await onCreate({section:targetSection,label:label.trim(),field_type:type,options:choices,...(Object.keys(settings).length?{config:settings}:{})});onClose();}
    catch(error) { const data=error?.response?.data;setError(data ? Object.values(data).flat().join(" ") : error.message); }
    finally {setBusy(false);}
  }
  return <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-24px)] overflow-y-auto border-zinc-800 bg-zinc-950 sm:max-w-sm">
    <DialogHeader><DialogTitle>{flat ? t("Add custom field") : <>{t("Add field to") + " "}{t(sectionLabel)}</>}</DialogTitle><DialogDescription>{t("Available on all trades in this journal. Its value is saved separately for each trade.")}</DialogDescription></DialogHeader>
    <form onSubmit={submit} className="space-y-4">
      {allowSection&&<div className="space-y-1.5"><label htmlFor="custom-field-section" className="text-xs text-zinc-400">{t("Section")}</label><SelectField translateOptions id="custom-field-section" label={t("Section")} value={selectedSection} onValueChange={setSelectedSection} options={TRADE_SECTIONS.map(item=>({value:item.value,label:item.label}))} allowClear={false}/></div>}
      <div className="space-y-1.5"><label htmlFor="custom-field-label" className="text-xs text-zinc-400">{t("Field name")}</label><Input id="custom-field-label" autoFocus maxLength={80} value={label} onChange={event=>setLabel(event.target.value)} placeholder={t("e.g. Market condition")} className="h-10 border-zinc-800 bg-zinc-900/60"/></div>
      <div className="space-y-1.5"><label htmlFor="custom-field-type" className="text-xs text-zinc-400">{t("Field type")}</label><SelectField translateOptions id="custom-field-type" label={t("Field type")} value={type} onValueChange={next=>{setType(next);setConfig({});}} options={CUSTOM_FIELD_TYPES} allowClear={false}/></div>
      <FieldTypeSettings type={type} config={fieldConfig({field_type:type,config})} onChange={next=>setConfig(current=>({...current,...next}))}/>
      {OPTION_FIELD_TYPES.has(type)&&<div className="space-y-1.5"><label htmlFor="custom-field-options" className="text-xs text-zinc-400">{t("Options")}</label><textarea id="custom-field-options" rows={4} value={options} onChange={event=>setOptions(event.target.value)} placeholder={"Trending\nRanging\nVolatile"} className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40"/><p className="text-[11px] text-zinc-500">{t("One option per line, or separate with commas.")}</p></div>}
      {error&&<p role="alert" className="text-xs text-red-400">{t(error)}</p>}
      <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button type="submit" disabled={busy}>{busy?t("Adding..."):t("Add field")}</Button></DialogFooter>
    </form>
  </DialogContent>;
}

export function AddCustomFieldButton({onCreate,disabled,flat=false}) {
  useLanguage();
  const [adding,setAdding]=useState(false);
  return <>
    <button type="button" disabled={disabled} onClick={()=>setAdding(true)} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-dashed border-zinc-800 px-3 text-xs text-zinc-500 transition-colors hover:border-zinc-600 hover:text-zinc-200 disabled:opacity-40"><Plus className="size-3.5"/>{t("Add custom field")}</button>
    <Dialog open={adding} onOpenChange={setAdding}>{adding&&<AddField allowSection={!flat} flat={flat} onCreate={onCreate} onClose={()=>setAdding(false)}/>}</Dialog>
  </>;
}

export default function TradeCustomFields({section,fields,control,errors,onCreate,onRemove,onUpdateOptions,onUpdateConfig,onRename,active=false,disabled,showAdd=true}) {
  useLanguage();
  const [adding,setAdding]=useState(false);
  const [removing,setRemoving]=useState(null);
  const [deleteTarget,setDeleteTarget]=useState(null);
  const [removeError,setRemoveError]=useState("");
  async function remove(definition) {
    setRemoving(definition.id);setRemoveError("");
    try {await onRemove(definition.id);setDeleteTarget(null);} catch(error) {setRemoveError(error.message || "Failed to delete field.");}
    finally {setRemoving(null);}
  }
  const definitions=fields.filter(field=>section == null || field.section===section);
  const label=TRADE_SECTIONS.find(item=>item.value===section)?.label;
  return <div className="trade-custom-fields mt-4 space-y-3">
    {definitions.length>0&&<div className="trade-custom-fields-grid grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
      {definitions.map(definition=><div key={definition.id} className={`trade-property min-w-0 space-y-1.5${WIDE_FIELD_TYPES.has(definition.field_type)?" col-span-full":""}`}>
        <div className="trade-property-heading flex items-center justify-between gap-2"><TradeFieldDragHandle/>
          <label htmlFor={`custom-${definition.id}`} className="sr-only">{definition.label}</label>
          <EntryFieldActions id={`custom-${definition.id}`} label={definition.label} triggerLabel={definition.label} active={active} disabled={disabled||removing!==null} maxNameLength={80}
            onRename={name=>onRename(definition.id,name)} onRequestRemove={onRemove?()=>{setRemoveError("");setDeleteTarget(definition);}:undefined}/><PropertyComment/>

        </div>
        <div className="trade-property-value min-w-0"><Controller name={`custom_fields.${definition.id}`} control={control} defaultValue="" render={({field})=>{
          const props={id:`custom-${definition.id}`,"aria-label":definition.label,onBlur:field.onBlur,ref:field.ref};
          return <CustomFieldInput definition={definition} field={field} props={props} control={control} onUpdateOptions={onUpdateOptions} onUpdateConfig={onUpdateConfig}/>;
        }}/></div>
        {errors?.custom_fields?.[definition.id]?.message&&<p className="trade-property-error text-xs text-red-400">{errors.custom_fields[definition.id].message}</p>}
      </div>)}
    </div>}
    <Dialog open={deleteTarget!==null} onOpenChange={open=>{if(!open&&removing===null)setDeleteTarget(null);}}>
      <DialogContent showCloseButton={removing===null} className="border border-zinc-800 bg-zinc-950 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Delete custom field?")}</DialogTitle>
          <DialogDescription>{t("Delete “")}{deleteTarget?.label}{t("” and its saved values from all trades in this journal? This cannot be undone.")}</DialogDescription>
        </DialogHeader>
        {removeError&&<p role="alert" className="text-xs text-red-400">{removeError}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={removing!==null} onClick={()=>setDeleteTarget(null)}>{t("Cancel")}</Button>
          <Button type="button" variant="destructive" disabled={removing!==null} onClick={()=>deleteTarget&&remove(deleteTarget)}>{removing!==null?t("Deleting..."):t("Delete field")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {showAdd&&<>
      <button type="button" disabled={disabled} aria-label={`Add custom field to ${label}`} onClick={()=>setAdding(true)} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-dashed border-zinc-800 px-3 text-xs text-zinc-500 transition-colors hover:border-zinc-600 hover:text-zinc-200 disabled:opacity-40"><Plus className="size-3.5"/>{t("Add custom field")}</button>
      <Dialog open={adding} onOpenChange={setAdding}>{adding&&<AddField section={section} onCreate={onCreate} onClose={()=>setAdding(false)}/>}</Dialog>
    </>}
  </div>;
}
