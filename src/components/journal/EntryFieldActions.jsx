import { useLanguage } from "@/i18n/useLanguage";
import { translate as t } from "@/i18n/language";
import { removableFields } from '@/hooks/useEntryFieldPreferences';
import { createElement, useContext, useState } from 'react';
import { Copy, EyeOff, Pencil, Trash2, Shapes } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldReorderContext } from './fieldReorderContext';
import PropertyOptionsEditor from './PropertyOptionsEditor';
import FieldTypeEditor from './FieldTypeEditor';
import { CustomFieldContext } from './customFieldContext';
import { CONVERTIBLE_BUILT_INS, fieldIcon } from './fieldTypeIcons';
import { OPTION_FIELD_TYPES, customFieldOptions, fieldConfig, formulaProblem } from '@/lib/tradeCustomFields';

export default function EntryFieldActions({id,label,settings,onEditOptions,children,onRename,onRequestRemove,disabled=false,maxNameLength=60,triggerLabel,definition=null}){
 useLanguage();
 const property=useContext(FieldReorderContext),[mode,setMode]=useState(null),[name,setName]=useState(''),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const {fields:customFields,updateField,convertBuiltIn}=useContext(CustomFieldContext);
 // The trader's own fields change type in place. Non-core built-in fields change type by moving their
 // values into a new custom field; core ones (asset, side, dates, risk, PnL, status) keep theirs.
 const editable=!!definition&&!definition.role&&!!updateField;
 const builtInType=!definition&&convertBuiltIn?CONVERTIBLE_BUILT_INS[id]:undefined;
 const convertible=!!builtInType;
 const source=editable?definition:convertible?{field_type:builtInType,config:{},options:[]}:null;
 const icon=fieldIcon(id,definition);
 const [kind,setKind]=useState({type:'text',config:{},options:''}),[lost,setLost]=useState(0);
 const typeChanged=!!source&&mode==='property'&&kind.type!==source.field_type;
 const [menuOpen,setMenuOpen]=useState(false);
 const isMobile=()=>window.matchMedia('(max-width: 639px)').matches;
 const current=settings?.label(id,label)??property?.displayLabel??label;
 const canRename=!!(onRename||settings||property?.setLocalLabel),canRemove=!!onRequestRemove||removableFields.has(id),config=property?.getOptions?.();
 const close=()=>{if(!busy){setMode(null);setError('');}};
 function open(next){setName(String(current));setComment(property?.comment??'');setError('');setLost(0);if(source)setKind({type:source.field_type,config:source.config??{},options:''});setMode(next);}
 async function saveDefinition(){
  const changes={},config=fieldConfig({field_type:kind.type,config:kind.config});
  if(name.trim()!==String(definition.label).trim())changes.label=name.trim();
  if(kind.type==='formula'){const problem=formulaProblem(config.expression,customFields,definition);if(problem)throw new Error(problem);}
  if(typeChanged){
   Object.assign(changes,{field_type:kind.type,config});
   if(OPTION_FIELD_TYPES.has(kind.type)&&!OPTION_FIELD_TYPES.has(definition.field_type))changes.options=customFieldOptions(kind.options);
   if(lost)changes.clear_values=true;
  }else if(JSON.stringify(config)!==JSON.stringify(fieldConfig(definition)))changes.config=config;
  if(Object.keys(changes).length)await updateField(definition.id,changes);
 }
 async function convertDefinition(){
  const config=fieldConfig({field_type:kind.type,config:kind.config});
  const field=await convertBuiltIn(id,{field_type:kind.type,label:name.trim(),config,options:OPTION_FIELD_TYPES.has(kind.type)?customFieldOptions(kind.options):[],clear_values:!!lost});
  // The new field takes the built-in field's place in the form.
  property?.placeAfter?.(`custom-${field.id}`);
 }
 async function save(){
  if(busy||!name.trim())return;setBusy(true);setError('');
  try{
   if(mode==='comment')property?.setComment(comment.trim());
   else if(mode==='property'&&editable)await saveDefinition();
   else if(mode==='property'&&convertible&&typeChanged)await convertDefinition();
   else if(name.trim()!==String(current).trim()) {if(onRename)await onRename(name.trim());else if(settings)settings.change(id,{label:name.trim()});else property?.setLocalLabel(name.trim());}
   setMode(null);
  }catch(err){const data=err?.response?.data;if(err?.response?.status===409&&data?.lost)setLost(data.lost);else setError(data?Object.values(data).flat().join(' '):err.message||'Unable to save property.');}
  finally{setBusy(false);}
 }
 async function duplicate(){setBusy(true);setError('');try{await property.duplicate();}catch(err){setError(err?.response?.data?.detail||err.message||'Unable to duplicate property.');setMode('error');}finally{setBusy(false);}}
 return <div className="trade-property-label-actions flex min-w-0 flex-wrap items-center gap-1">
  <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}><DropdownMenuTrigger asChild><button type="button" data-property-long-press={property?.id} onPointerDown={event=>{if(isMobile())event.preventDefault();}} onClick={event=>{if(isMobile()){event.preventDefault();if(!property?.suppressClick?.())setMenuOpen(value=>!value);}}} onContextMenu={event=>{if(isMobile())event.preventDefault();}} aria-label={`Property settings for ${String(current).replace(/\s*\*$/,'')}`} title={t("Property settings")} disabled={disabled||busy} className="trade-property-trigger flex min-h-8 max-w-full min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-left text-[13px] text-zinc-400 transition-colors hover:bg-zinc-800/70 hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-primary">{icon&&createElement(icon,{'aria-hidden':true,className:'size-4 shrink-0 text-zinc-500'})}<span className="min-w-0 truncate">{triggerLabel??current}</span></button></DropdownMenuTrigger>
   <DropdownMenuContent align="start" className="z-[100] max-h-[min(420px,70dvh)] max-w-[calc(100vw-24px)] overflow-y-auto w-56">
    <DropdownMenuLabel className="break-words">{current}</DropdownMenuLabel><DropdownMenuSeparator/>
    <DropdownMenuItem disabled={!canRename} onSelect={()=>open('rename')}><Pencil/>{t('Rename')}</DropdownMenuItem>
    {/* Your own fields can still change type; built-in fields have none to change. */}
    {(editable||convertible)&&<DropdownMenuItem onSelect={()=>open('property')}><Shapes/>{t('Change type')}</DropdownMenuItem>}
    {children&&<div className="flex items-center justify-between gap-3 px-2 py-1.5"><p className="text-[13px] text-zinc-300">{t('Display')}</p>{children}</div>}
    <DropdownMenuSeparator/>
    <DropdownMenuItem disabled={!property?.canHide} title={!property?.canHide?'Required for trade records or calculations.':undefined} onSelect={()=>property.setHidden(!property.hidden)}><EyeOff/>Property visibility: {property?.hidden?'Show':'Hide'}</DropdownMenuItem>
    <DropdownMenuItem disabled={!property?.canDuplicate} onSelect={duplicate}><Copy/>{t('Duplicate property')}</DropdownMenuItem>
    <DropdownMenuItem disabled={!canRemove} variant="destructive" onSelect={()=>onRequestRemove?onRequestRemove():open('remove')}><Trash2/>{t('Delete property')}</DropdownMenuItem>
   </DropdownMenuContent>
  </DropdownMenu>
  <Dialog open={mode!==null} onOpenChange={value=>!value&&close()}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-sm" onOpenAutoFocus={event=>{if(mode==='property'){event.preventDefault();event.currentTarget.focus({preventScroll:true});}}}>
   <DialogHeader><DialogTitle>{mode==='remove'?`Remove ${current}?`:mode==='comment'?`Comment on ${current}`:mode==='property'?t('Change type'):mode==='error'?'Property settings':'Rename property'}</DialogTitle>
    <DialogDescription>{mode==='remove'?'Remove this field from the trade form? Everything already saved in it stays on your trades. Bring it back from the hidden fields button or Add custom field.':mode==='comment'?'Add a personal note about this property. It is saved in this browser.':mode==='property'?t(editable?'Change the name, type and settings of this property.':convertible?'Its saved values move into a new field of the type you pick. This built-in field is then hidden, with its values kept.':'Manage this property and its dropdown options. Saved trade values are kept.'):'Update this property without changing its saved trade values.'}</DialogDescription></DialogHeader>
   {['rename','property'].includes(mode)&&<div className="space-y-3"><label htmlFor={`field-name-${id}`} className="text-xs text-muted-foreground">{t('Field name')}</label><Input id={`field-name-${id}`} value={name} readOnly={!canRename} maxLength={maxNameLength} onChange={event=>setName(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();save();}}}/>
    {mode==='property'&&<>{(editable||convertible)&&<FieldTypeEditor definition={source} builtIn={convertible} value={kind} lost={lost} onChange={next=>{setKind(next);setLost(0);setError('');}}/>}{children&&<div className="space-y-2"><p className="text-xs font-medium text-zinc-400">Display / Units</p>{children}</div>}{config&&!typeChanged&&(!editable||OPTION_FIELD_TYPES.has(definition.field_type))?<PropertyOptionsEditor config={config}/>:editable||convertible?null:onEditOptions?<Button type="button" variant="outline" onClick={()=>{close();onEditOptions();}}>Manage options</Button>:<p className="text-xs text-muted-foreground">{t("This is a built-in property, so its type can't be changed.")}</p>}</>}
   </div>}
   {mode==='comment'&&<div className="space-y-2"><label htmlFor={`field-comment-${id}`} className="text-xs text-muted-foreground">Property comment</label><textarea id={`field-comment-${id}`} maxLength={500} rows={4} value={comment} onChange={event=>setComment(event.target.value)} className="w-full rounded-md border border-border bg-background p-2 text-sm"/></div>}
   {error&&<p role="alert" className="text-xs text-red-400">{t(error)}</p>}
   <DialogFooter><Button type="button" size="sm" variant="outline" disabled={busy} onClick={close}>{t('Cancel')}</Button>{mode==='remove'?<Button type="button" size="sm" variant="destructive" onClick={()=>{settings.change(id,{visible:false});close();}}>{t('Remove field')}</Button>:mode!=='error'&&<Button type="button" size="sm" variant={lost?'destructive':'default'} disabled={busy||(['rename','property'].includes(mode)&&!name.trim())} onClick={save}>{t(lost?(convertible?'Change type anyway':'Change type and clear'):'Save')}</Button>}</DialogFooter>
  </DialogContent></Dialog>
 </div>;
}
