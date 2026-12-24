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
import { withTypeIcons } from "./fieldTypeIcons";
import { TRADE_SECTIONS, CUSTOM_FIELD_TYPES, OPTION_FIELD_TYPES, WIDE_FIELD_TYPES, customFieldOptions, fieldConfig, formulaProblem } from "@/lib/tradeCustomFields";
import CustomFieldInput from "./CustomFieldInput";
import FieldTypeSettings from "./FieldTypeSettings";
import { isTouchLayout } from "@/lib/touchLayout";
import { CustomFieldContext } from "./customFieldContext";

function AddField({section,onCreate,onClose,allowSection=false,flat=false,builtIns=[]}) {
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
    const builtIn=builtIns.find(item=>item.value===type);
    if(builtIn){
      if(!builtIn.removed){setError("Your trades already have this field.");return;}
      setBusy(true);setError("");
      try{await builtIn.onAdd(label.trim());onClose();}catch(error){setError(error.message||"Unable to add this field.");}finally{setBusy(false);}
      return;
    }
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
      <div className="space-y-1.5"><label htmlFor="custom-field-label" className="text-xs text-zinc-400">{t("Field name")}</label><Input id="custom-field-label" autoFocus={!isTouchLayout()} maxLength={80} value={label} onChange={event=>setLabel(event.target.value)} placeholder={t("e.g. Market condition")} className="h-10 border-zinc-800 bg-zinc-900/60"/></div>
      <div className="space-y-1.5"><label htmlFor="custom-field-type" className="text-xs text-zinc-400">{t("Field type")}</label><SelectField translateOptions id="custom-field-type" label={t("Field type")} value={type} onValueChange={next=>{setType(next);setConfig({});const builtIn=builtIns.find(item=>item.value===next);if(builtIn&&!label.trim())setLabel(t(builtIn.label));}} options={[...withTypeIcons(CUSTOM_FIELD_TYPES),...builtIns.map(item=>({value:item.value,label:item.label,icon:item.icon}))]} allowClear={false}/></div>
      {builtIns.some(item=>item.value===type)&&<p className="text-[11px] text-zinc-500">{t(builtIns.find(item=>item.value===type).removed?"Brings back this field with everything already saved on your trades.":"Your trades already have this field.")}</p>}
      <FieldTypeSettings type={type} config={fieldConfig({field_type:type,config})} onChange={next=>setConfig(current=>({...current,...next}))}/>
      {OPTION_FIELD_TYPES.has(type)&&<div className="space-y-1.5"><label htmlFor="custom-field-options" className="text-xs text-zinc-400">{t("Options")}</label><textarea id="custom-field-options" rows={4} value={options} onChange={event=>setOptions(event.target.value)} placeholder={"Trending\nRanging\nVolatile"} className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40"/><p className="text-[11px] text-zinc-500">{t("One option per line, or separate with commas.")}</p></div>}
      {error&&<p role="alert" className="text-xs text-red-400">{t(error)}</p>}
      <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button type="submit" disabled={busy}>{busy?t("Adding..."):t("Add field")}</Button></DialogFooter>
    </form>
  </DialogContent>;
}

export function AddCustomFieldButton({onCreate,disabled,flat=false,builtIns=[]}) {
  useLanguage();
  const [adding,setAdding]=useState(false);
  return <>
    <button type="button" disabled={disabled} onClick={()=>setAdding(true)} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-dashed border-zinc-800 px-3 text-xs text-zinc-500 transition-colors hover:border-zinc-600 hover:text-zinc-200 disabled:opacity-40"><Plus className="size-3.5"/>{t("Add custom field")}</button>
    <Dialog open={adding} onOpenChange={setAdding}>{adding&&<AddField allowSection={!flat} flat={flat} onCreate={onCreate} builtIns={builtIns} onClose={()=>setAdding(false)}/>}</Dialog>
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
      {definitions.map(definition=><div key={definition.id} className={`trade-property min-w-0 space-y-1.5${WIDE_FIELD_TYPES.has(definition.field_type)?" col-span-full":""}${definition.field_type==="longtext"?" trade-property-document":""}`}>
        <div className="trade-property-heading flex items-center justify-between gap-2"><TradeFieldDragHandle/>
          <label htmlFor={`custom-${definition.id}`} className="sr-only">{definition.label}</label>
          <EntryFieldActions id={`custom-${definition.id}`} label={definition.label} triggerLabel={definition.label} active={active} disabled={disabled||removing!==null} maxNameLength={80}
            definition={definition} onRename={name=>onRename(definition.id,name)} onRequestRemove={onRemove?()=>{setRemoveError("");setDeleteTarget(definition);}:undefined}/><PropertyComment/>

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
