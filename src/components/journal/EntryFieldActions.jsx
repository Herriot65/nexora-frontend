import { useLanguage } from "@/i18n/useLanguage";
import { translate as t } from "@/i18n/language";
import { removableFields } from '@/hooks/useEntryFieldPreferences';
import { useContext, useState } from 'react';
import { Copy, EyeOff, LayoutGrid, MessageSquare, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldReorderContext } from './fieldReorderContext';
import PropertyOptionsEditor from './PropertyOptionsEditor';

export default function EntryFieldActions({id,label,settings,onEditOptions,children,onRename,onRequestRemove,disabled=false,maxNameLength=60,triggerLabel}){
 useLanguage();
 const property=useContext(FieldReorderContext),[mode,setMode]=useState(null),[name,setName]=useState(''),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [menuOpen,setMenuOpen]=useState(false);
 const isMobile=()=>window.matchMedia('(max-width: 639px)').matches;
 const current=settings?.label(id,label)??property?.displayLabel??label;
 const canRename=!!(onRename||settings||property?.setLocalLabel),canRemove=!!onRequestRemove||removableFields.has(id),config=property?.getOptions?.();
 const close=()=>{if(!busy){setMode(null);setError('');}};
 function open(next){setName(String(current));setComment(property?.comment??'');setError('');setMode(next);}
 async function save(){
  if(busy||!name.trim())return;setBusy(true);setError('');
  try{
   if(mode==='comment')property?.setComment(comment.trim());
   else if(name.trim()!==String(current).trim()) {if(onRename)await onRename(name.trim());else if(settings)settings.change(id,{label:name.trim()});else property?.setLocalLabel(name.trim());}
   setMode(null);
  }catch(err){const data=err?.response?.data;setError(data?Object.values(data).flat().join(' '):err.message||'Unable to save property.');}
  finally{setBusy(false);}
 }
 async function duplicate(){setBusy(true);setError('');try{await property.duplicate();}catch(err){setError(err?.response?.data?.detail||err.message||'Unable to duplicate property.');setMode('error');}finally{setBusy(false);}}
 return <div className="trade-property-label-actions flex min-w-0 flex-wrap items-center gap-1">
  <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}><DropdownMenuTrigger asChild><button type="button" data-property-long-press={property?.id} onPointerDown={event=>{if(isMobile())event.preventDefault();}} onClick={event=>{if(isMobile()){event.preventDefault();if(!property?.suppressClick?.())setMenuOpen(value=>!value);}}} onContextMenu={event=>{if(isMobile())event.preventDefault();}} aria-label={`Property settings for ${String(current).replace(/\s*\*$/,'')}`} title={t("Property settings")} disabled={disabled||busy} className="trade-property-trigger flex min-h-8 max-w-full min-w-0 items-center rounded py-1 text-left text-xs font-medium uppercase text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-primary"><span className="min-w-0 truncate">{triggerLabel??current}</span></button></DropdownMenuTrigger>
   <DropdownMenuContent align="start" className="z-[100] max-h-[min(420px,70dvh)] max-w-[calc(100vw-24px)] overflow-y-auto w-56">
    <DropdownMenuLabel className="break-words">{current}</DropdownMenuLabel><DropdownMenuSeparator/>
    <DropdownMenuItem disabled={!canRename} onSelect={()=>open('rename')}><Pencil/>{t('Rename')}</DropdownMenuItem>
    <DropdownMenuItem onSelect={()=>open('property')}><SlidersHorizontal/>{t('Edit property')}</DropdownMenuItem>
    <DropdownMenuItem disabled={!property} onSelect={()=>open('comment')}><MessageSquare/>{t('Comment')}</DropdownMenuItem>
    <DropdownMenuSeparator/>
    <DropdownMenuItem disabled={!property?.canHide} title={!property?.canHide?'Required for trade records or calculations.':undefined} onSelect={()=>property.setHidden(!property.hidden)}><EyeOff/>Property visibility: {property?.hidden?'Show':'Hide'}</DropdownMenuItem>
    <DropdownMenuItem disabled={!property?.canDuplicate} onSelect={duplicate}><Copy/>{t('Duplicate property')}</DropdownMenuItem>
    <DropdownMenuItem disabled={!canRemove} variant="destructive" onSelect={()=>onRequestRemove?onRequestRemove():open('remove')}><Trash2/>{t('Delete property')}</DropdownMenuItem>
    <DropdownMenuSeparator/>
    <DropdownMenuItem disabled={!property} onSelect={()=>property.customize()}><LayoutGrid/>{t(property?.active?'Finish customizing layout':'Customize layout')}</DropdownMenuItem>
   </DropdownMenuContent>
  </DropdownMenu>
  <Dialog open={mode!==null} onOpenChange={value=>!value&&close()}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-sm">
   <DialogHeader><DialogTitle>{mode==='remove'?`Remove ${current}?`:mode==='comment'?`Comment on ${current}`:mode==='property'?'Edit property':mode==='error'?'Property settings':'Rename property'}</DialogTitle>
    <DialogDescription>{mode==='remove'?'Remove this field from entry? Saved trade values are kept. Restore it from Customize fields.':mode==='comment'?'Add a personal note about this property. It is saved in this browser.':mode==='property'?'Manage this property and its dropdown options. Saved trade values are kept.':'Update this property without changing its saved trade values.'}</DialogDescription></DialogHeader>
   {['rename','property'].includes(mode)&&<div className="space-y-3"><label htmlFor={`field-name-${id}`} className="text-xs text-muted-foreground">{t('Field name')}</label><Input id={`field-name-${id}`} autoFocus value={name} readOnly={!canRename} maxLength={maxNameLength} onChange={event=>setName(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();save();}}}/>
    {mode==='property'&&<>{children&&<div className="space-y-2"><p className="text-xs font-medium text-zinc-400">Display / Units</p>{children}</div>}{config?<PropertyOptionsEditor config={config}/>:onEditOptions?<Button type="button" variant="outline" onClick={()=>{close();onEditOptions();}}>Manage options</Button>:<p className="text-xs text-muted-foreground">This property keeps its existing value type.</p>}</>}
   </div>}
   {mode==='comment'&&<div className="space-y-2"><label htmlFor={`field-comment-${id}`} className="text-xs text-muted-foreground">Property comment</label><textarea id={`field-comment-${id}`} autoFocus maxLength={500} rows={4} value={comment} onChange={event=>setComment(event.target.value)} className="w-full rounded-md border border-border bg-background p-2 text-sm"/></div>}
   {error&&<p role="alert" className="text-xs text-red-400">{error}</p>}
   <DialogFooter><Button type="button" size="sm" variant="outline" disabled={busy} onClick={close}>{t('Cancel')}</Button>{mode==='remove'?<Button type="button" size="sm" variant="destructive" onClick={()=>{settings.change(id,{visible:false});close();}}>{t('Remove field')}</Button>:mode!=='error'&&<Button type="button" size="sm" disabled={busy||(['rename','property'].includes(mode)&&!name.trim())} onClick={save}>{t('Save')}</Button>}</DialogFooter>
  </DialogContent></Dialog>
 </div>;
}
