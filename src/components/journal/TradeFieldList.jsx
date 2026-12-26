import { translate as t } from "@/i18n/language";
import { fields as ENTRY_FIELDS } from "@/hooks/useEntryFieldPreferences";
import { Children, Fragment, isValidElement, useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useEntryFieldOrder } from '@/hooks/useEntryFieldOrder';
import { FieldReorderContext } from './fieldReorderContext';
import TradeCustomFields from './TradeCustomFields';
import TradeNotesEditor from './TradeNotesEditor';
import EntryFieldPreferences from './EntryFieldPreferences';
import { useOptionAppearance } from '@/hooks/useOptionAppearance';
import { createPortal } from 'react-dom';
import { EyeOff, Trash2 } from 'lucide-react';
import DeleteHiddenFieldsDialog from './DeleteHiddenFieldsDialog';
import { removableFields } from '@/hooks/useEntryFieldPreferences';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { WIDE_FIELD_TYPES, findRoleField, optionId, optionLabel } from '@/lib/tradeCustomFields';

// Flatten the old form groups into stable, independently reorderable React slots.
export default function TradeFieldList({children,propertyType,active,customFields,values,onCustomValue,onCustomize,onPendingChange,beforeNotes,errorFields=[],entryFields,hiddenFieldsSlot}){
 const {order,saveOrder}=useEntryFieldOrder();
 const {metadata,setOption,copyAppearance}=useOptionAppearance('__properties__');
 const optionRegistry=useRef(new Map());
 const [deleting,setDeleting]=useState(false);
 const [,setOptionVersion]=useState(0);
 // Any field can be hidden. A hidden field that blocks saving (an empty Asset, say) shows again with its error.
 const drag=useRef(null),[dragging,setDragging]=useState(null),[target,setTarget]=useState(null),[announcement,setAnnouncement]=useState('');
 const listRef=useRef(null),moveRef=useRef(null),suppressUntil=useRef(0);
 useEffect(()=>{
  const list=listRef.current;let hold=null,timer=null,frame=null;
  function clear(){clearTimeout(timer);cancelAnimationFrame(frame);hold=null;setDragging(null);setTarget(null);}
  function locate(){if(!hold?.active)return;
   const slot=document.elementFromPoint(hold.x,hold.y)?.closest('[data-trade-field]');
   if(slot&&list.contains(slot)){hold.target=slot.dataset.tradeField;setTarget(hold.target);}
   const body=list.closest('.trade-panel-body');if(body){const bounds=body.getBoundingClientRect();const delta=hold.y>bounds.bottom-48?12:hold.y<bounds.top+48?-12:0;if(delta)body.scrollBy({top:delta});}
   frame=requestAnimationFrame(locate);
  }
  function start(event){
   if(!window.matchMedia('(max-width: 639px)').matches||event.touches.length!==1)return;
   const trigger=event.target.closest('[data-property-long-press]');if(!trigger||!list.contains(trigger)||trigger.disabled)return;
   const touch=event.touches[0];hold={id:trigger.dataset.propertyLongPress,target:trigger.dataset.propertyLongPress,x:touch.clientX,y:touch.clientY,startX:touch.clientX,startY:touch.clientY,active:false};
   timer=setTimeout(()=>{if(!hold)return;hold.active=true;suppressUntil.current=Date.now()+1500;setDragging(hold.id);setTarget(hold.id);setAnnouncement('Reordering field. Move to another row and release.');frame=requestAnimationFrame(locate);},450);
  }
  function moving(event){if(!hold)return;const touch=event.touches[0];if(!touch){clear();return;}hold.x=touch.clientX;hold.y=touch.clientY;
   if(hold.active){event.preventDefault();suppressUntil.current=Date.now()+1500;}
   else if(Math.hypot(hold.x-hold.startX,hold.y-hold.startY)>8)clear();
  }
  function end(event){if(!hold)return;if(hold.active){event.preventDefault();suppressUntil.current=Date.now()+700;moveRef.current?.(hold.id,hold.target);}clear();}
  list.addEventListener('touchstart',start,{passive:true});document.addEventListener('touchmove',moving,{passive:false});document.addEventListener('touchend',end,{passive:false});document.addEventListener('touchcancel',clear);
  return()=>{clearTimeout(timer);cancelAnimationFrame(frame);list.removeEventListener('touchstart',start);document.removeEventListener('touchmove',moving);document.removeEventListener('touchend',end);document.removeEventListener('touchcancel',clear);};
 },[]);
 const fields=[],restore=[];
 function walk(nodes){Children.forEach(nodes,node=>{
  if(!isValidElement(node))return;
  if(node.type===propertyType){const id=node.props.action?.props?.id??node.props.id;
   fields.push({id:String(id),label:String(node.props.label).replace(/\s*\*$/,''),node,wide:node.props.span2||node.props.fullWidth});return;}
  if(node.type===TradeCustomFields){
   for(const field of node.props.fields.filter(field=>!node.props.section||field.section===node.props.section))fields.push({id:`custom-${field.id}`,label:field.label,node:<TradeCustomFields {...node.props} section={undefined} fields={[field]} showAdd={false}/>,wide:WIDE_FIELD_TYPES.has(field.field_type)});return;
  }
  if(node.type===EntryFieldPreferences){restore.push(node);return;}
  if(node.type==='section'&&Children.toArray(node.props.children).some(child=>isValidElement(child)&&child.type===TradeNotesEditor)){
   fields.push({id:'screenshots',label:'Trade Screenshots',node,wide:true});return;
  }
  if(typeof node.type==='string')walk(node.props.children);
 });}
 walk(children);
 // A custom field that isn't in the saved order yet (just added) goes right above the
 // Add custom field button, which sits just before the notes; anything else unknown goes last.
 const notesAt=order.indexOf('notes');
 const rank=id=>{const at=order.indexOf(id);if(at>=0)return at;return id.startsWith('custom-')&&notesAt>=0?notesAt-0.5:Infinity;};
 fields.sort((a,b)=>rank(a.id)-rank(b.id));
 function move(from,to){if(from===to)return;const ids=fields.map(field=>field.id),a=ids.indexOf(from),b=ids.indexOf(to);if(a<0||b<0)return;ids.splice(a,1);ids.splice(b,0,from);saveOrder([...ids,...order.filter(id=>!ids.includes(id))]);setAnnouncement(`${fields.find(field=>field.id===from).label} moved to position ${b+1}`);}
 useLayoutEffect(()=>{moveRef.current=move;});
 async function duplicate(field){
  const definition=customFields.fields.find(item=>`custom-${item.id}`===field.id)||(field.id==='trade-exit-reason'?findRoleField(customFields.fields,'exit_reason'):null);
  let value=definition?optionLabel(definition,values.custom_fields?.[String(definition.id)]):values[field.id];
  const registered=optionRegistry.current.get(field.id)?.config;
  let field_type=definition?.field_type??(['risk_percent','pnl_r','commission','swap','trade_score'].includes(field.id)?'number':'text');
  let options=definition?.options??[];
  if(!definition&&registered&&!registered.multiple){field_type='select';options=registered.options.map(option=>typeof option==='string'?option:option.label).filter(value=>typeof value==='string'&&value.length>0);const selected=registered.options.find(option=>typeof option==='string'?option===registered.value:option.value===registered.value);value=selected?(typeof selected==='string'?selected:selected.label):registered.value??'';}
  if(Array.isArray(value))value=value.join(', ');
  if(value!=null&&typeof value==='object')value=JSON.stringify(value);
  if(field_type==='text'&&value!=null)value=String(value);
  if(field_type==='text'&&value?.length>2000)throw new Error('This value is too long to duplicate as a custom text property.');
  if(field_type==='select'&&typeof value==='string'&&value&&!options.includes(value))options=[...options,value];
  if(field_type==='select'&&options.length===0){field_type='text';options=[];}
  const base=(metadata[field.id]?.label??field.label).slice(0,65),names=new Set(customFields.fields.map(item=>item.label.toLowerCase()));let label=`${base} copy`,index=2;
  while(names.has(label.toLowerCase()))label=`${base} copy ${index++}`;
  onPendingChange?.(true);
  try{const created=await customFields.create({section:definition?.section??'performance',label,field_type,options});if(registered)copyAppearance(registered.preferenceKey??registered.id??registered.label,`custom-${created.id}`);if(metadata[field.id]?.description)setOption(`custom-${created.id}`,{description:metadata[field.id].description});onCustomValue(String(created.id),field_type==='select'?optionId(created,value??''):value??'');}
  finally{onPendingChange?.(false);}
 }
 function property(field){return {
  id:field.id,active,label:field.label,displayLabel:metadata[field.id]?.label,comment:metadata[field.id]?.description??'',hidden:!!metadata[field.id]?.hidden,
  canHide:true,canDuplicate:field.id!=='screenshots',
  setComment:description=>setOption(field.id,{description}),setLocalLabel:label=>setOption(field.id,{label}),
  setHidden:hidden=>setOption(field.id,{hidden}),duplicate:()=>duplicate(field),customize:onCustomize,
  placeAfter:newId=>{const ids=fields.map(item=>item.id).filter(item=>item!==newId);ids.splice(ids.indexOf(field.id)+1,0,newId);saveOrder([...ids,...order.filter(item=>!ids.includes(item))]);},
  getOptions:()=>optionRegistry.current.get(field.id)?.config,
  registerOptions:config=>{const signature=JSON.stringify({options:config.options,label:config.label,id:config.id,preferenceKey:config.preferenceKey,value:config.value,favorites:config.favorites,archived:config.archived});const old=optionRegistry.current.get(field.id);optionRegistry.current.set(field.id,{signature,config});if(old?.signature!==signature)setOptionVersion(value=>value+1);},
  suppressClick:()=>Date.now()<suppressUntil.current,
  handlers:handlers(field),
 };}
 function handlers(field){return {
  onPointerDown:event=>{if(event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);drag.current={id:field.id,target:field.id,y:event.clientY};},
  onPointerMove:event=>{const current=drag.current;if(!current)return;if(Math.abs(event.clientY-current.y)<5&&!dragging)return;setDragging(current.id);
   const slot=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-trade-field]');if(slot){current.target=slot.dataset.tradeField;setTarget(current.target);}
   const body=event.currentTarget.closest('.trade-panel-body');if(body){const bounds=body.getBoundingClientRect();if(event.clientY>bounds.bottom-40)body.scrollBy({top:20});else if(event.clientY<bounds.top+40)body.scrollBy({top:-20});}
  },
  onPointerUp:()=>{const current=drag.current;drag.current=null;setDragging(null);setTarget(null);if(current)move(current.id,current.target);},
  onPointerCancel:()=>{drag.current=null;setDragging(null);setTarget(null);},
  onKeyDown:event=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();event.stopPropagation();const index=fields.findIndex(item=>item.id===field.id),next=fields[index+(['ArrowDown','ArrowRight'].includes(event.key)?1:-1)];if(next)move(field.id,next.id);}},
 };}
 return <><span className="sr-only" role="status" aria-live="polite">{announcement}</span><div ref={listRef} className="trade-field-list">
  {(()=>{const shown=fields.filter(field=>active||!metadata[field.id]?.hidden||errorFields.includes(field.id));
   // The Add custom field button sits before the notes, or the screenshots when notes are deleted, or last.
   const anchor=['notes','screenshots'].find(id=>shown.some(field=>field.id===id));
   return <>{shown.map(field=><Fragment key={field.id}>{field.id===anchor&&beforeNotes}<FieldReorderContext.Provider value={property(field)}><div data-trade-field={field.id} data-field-drop-target={target===field.id||undefined} className={`trade-field-slot min-w-0${field.wide?' trade-field-wide':''}${dragging===field.id||metadata[field.id]?.hidden?' opacity-50':''}`}>{field.node}</div></FieldReorderContext.Provider></Fragment>)}{!anchor&&beforeNotes}</>;})()}
 </div>{active&&restore.length>0&&<div className="mt-4 space-y-2">{restore.map((node,index)=><div key={node.props.section??index}>{node}</div>)}</div>}
  {/* Hidden and removed fields come back from a small button in the form header, always in reach. */}
  {(()=>{
   const hidden=fields.filter(field=>metadata[field.id]?.hidden);
   const removed=entryFields?Object.values(ENTRY_FIELDS).flat().filter(([id])=>!entryFields.visible(id)&&!entryFields.deleted?.(id)):[];
   const count=hidden.length+removed.length;
   if(!count||active)return null;
   // Built-in optional fields and the trader's own fields can be deleted; hidden core fields only hide.
   const deletable={
    builtIns:entryFields?.deleteFields?removed.filter(([id])=>removableFields.has(id)).map(([id,label])=>({id,label:entryFields.label(id,t(label))})):[],
    custom:hidden.map(field=>({field,definition:customFields?.fields?.find(item=>`custom-${item.id}`===field.id)})).filter(({definition})=>definition&&!definition.role)
     .map(({field,definition})=>({id:field.id,definitionId:definition.id,label:metadata[field.id]?.label??definition.label})),
   };
   const canDelete=deletable.builtIns.length+deletable.custom.length>0;
   const menu=<DropdownMenu>
    <DropdownMenuTrigger asChild>
     <button type="button" aria-label={count===1?t('1 hidden field'):t('{count} hidden fields',{count})} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-800 px-2 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200">
      <EyeOff className="size-3.5" aria-hidden="true" /><span>{count}</span><span className="hidden sm:inline">{t('hidden')}</span>
     </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-60">
     <DropdownMenuLabel>{t('Hidden fields')}</DropdownMenuLabel>
     <DropdownMenuSeparator />
     {hidden.map(field=><DropdownMenuItem key={field.id} onSelect={event=>{event.preventDefault();setOption(field.id,{hidden:false});}} className="justify-between gap-3">
      <span className="min-w-0 truncate">{metadata[field.id]?.label??field.label}</span><span className="text-xs font-medium text-primary">{t('Show')}</span>
     </DropdownMenuItem>)}
     {removed.map(([id,label])=><DropdownMenuItem key={id} disabled={entryFields.saving} onSelect={event=>{event.preventDefault();entryFields.restore(id);}} className="justify-between gap-3">
      <span className="min-w-0 truncate">{entryFields.label(id,t(label))}</span><span className="text-xs font-medium text-primary">{t('Show')}</span>
     </DropdownMenuItem>)}
     {canDelete&&<><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={()=>setDeleting(true)}><Trash2 />{t('Delete hidden fields…')}</DropdownMenuItem></>}
    </DropdownMenuContent>
   </DropdownMenu>;
   const content=<>{menu}{deleting&&<DeleteHiddenFieldsDialog open onOpenChange={setDeleting} builtIns={deletable.builtIns} custom={deletable.custom} entryFields={entryFields} customFields={customFields} />}</>;
   return hiddenFieldsSlot?createPortal(content,hiddenFieldsSlot):<div className="mt-4">{content}</div>;
  })()}</>;
}
