import {useLayoutEffect, useRef, useState} from 'react';
import OptionCombobox from './OptionCombobox';
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {ROLE_FIELDS, archivedChoices, findRoleField, optionId, optionLabel, sideRole} from '@/lib/tradeCustomFields';

const DIRECTIONS=['BUY','SELL'];
// Journal dropdown definitions retain each label's direction; trade values store the label's choice ID.
export default function TradeSideField({label,side,journalId,customFields,values,onSideChange,onCustomChange,onPendingChange}){
 const [local,setLocal]=useState({}),[creation,setCreation]=useState(null),[direction,setDirection]=useState('BUY'),[error,setError]=useState('');
 const resolveCreation=useRef(null),definitionsRef=useRef({});
 const definitions=Object.fromEntries(DIRECTIONS.map(direction=>[direction,local[`${journalId}:${direction}`]??findRoleField(customFields.fields,sideRole(direction))]));
 useLayoutEffect(()=>{definitionsRef.current=definitions;});
 function optionsFor(direction){return definitionsRef.current[direction]?.options??[direction];}
 function remember(direction,field){definitionsRef.current={...definitionsRef.current,[direction]:field};setLocal(current=>({...current,[`${journalId}:${direction}`]:field}));return field;}
 async function ensure(direction){const field=definitionsRef.current[direction];return field??remember(direction,await customFields.create({...ROLE_FIELDS[sideRole(direction)],field_type:'select',options:[direction],role:sideRole(direction)}));}
 async function changeOptions(direction,transform){const field=await ensure(direction),next=transform(field.options);if(!next.length)throw new Error(`Keep at least one ${direction} option.`);return remember(direction,await customFields.updateOptions(field.id,next,field));}
 async function transact(action){setError('');onPendingChange(true);try{return await action();}finally{onPendingChange(false);}}
 const group=definitions[side],stored=group?values?.[String(group.id)]:null,saved=optionLabel(group,stored);
 const selected=saved || (group?.options.includes(side)?side:group?.options[0]) || side;
 const options=DIRECTIONS.flatMap(direction=>(definitions[direction]?.options??[direction]).map(value=>({value,label:value,tone:direction==='BUY'?'bg-emerald-500/20 text-emerald-300':'bg-red-500/20 text-red-300'})));
 function select(value){if(!value)return;const direction=DIRECTIONS.find(direction=>optionsFor(direction).includes(value));if(!direction)return;
  onSideChange(direction);for(const current of DIRECTIONS){const field=definitionsRef.current[current];if(field)onCustomChange(String(field.id),current===direction?optionId(field,value):'');}
 }
 // A name that says buy/long or sell/short sets the direction silently; any other name asks once. The label's settings can switch it later.
 function guessDirection(value){const sell=/\b(sell|short)\b/i.test(value),buy=/\b(buy|long)\b/i.test(value);return sell===buy?null:sell?'SELL':'BUY';}
 async function create(value){
  let target=guessDirection(value);
  if(!target){setDirection('BUY');setCreation(value);target=await new Promise(resolve=>{resolveCreation.current=resolve;});if(!target)return false;}
  await transact(()=>changeOptions(target,current=>[...current,value]));
 }
 function finish(direction){setCreation(null);resolveCreation.current?.(direction);resolveCreation.current=null;}
 async function move(value,target){const from=DIRECTIONS.find(direction=>optionsFor(direction).includes(value));if(!from||from===target)return;
  if(optionsFor(from).length===1)throw new Error(`Keep at least one ${from==='BUY'?'Buy':'Sell'} label.`);
  await transact(async()=>{await changeOptions(target,current=>[...current,value]);await changeOptions(from,current=>current.filter(item=>item!==value));});
  if(selected===value)select(value);
 }
 async function update(old,value){const direction=DIRECTIONS.find(direction=>optionsFor(direction).includes(old));if(!direction)return;
  await transact(async()=>{const field=await changeOptions(direction,current=>current.map(item=>item===old?value:item));if(stored===old)onCustomChange(String(field.id),optionId(field,value));});
 }
 async function remove(value){const direction=DIRECTIONS.find(direction=>optionsFor(direction).includes(value));if(!direction)return;
  if(optionsFor(direction).length===1)return false;
  await transact(async()=>{const field=await changeOptions(direction,current=>current.filter(item=>item!==value));if(selected===value)onCustomChange(String(field.id),optionId(field,field.options[0]));});
 }
 const archived=DIRECTIONS.flatMap(direction=>archivedChoices(definitions[direction]));
 async function restore(value){const direction=DIRECTIONS.find(direction=>archivedChoices(definitionsRef.current[direction]).some(item=>item.value===value));if(!direction)return;
  await transact(()=>changeOptions(direction,current=>[...current,value]));
 }
 return <>
  <OptionCombobox id="trade-side" label={label} value={selected} options={options} onChange={select} onCreate={create} onUpdate={update} onDelete={remove} uppercase maxLength={60} allowClear={false} placeholder="Empty" disabled={customFields.loading||!!customFields.error} archived={archived} onRestore={restore} editExtra={(value,{busy,run})=>{const current=DIRECTIONS.find(direction=>optionsFor(direction).includes(value));return current&&<div className="space-y-1"><p className="text-xs text-zinc-400">Counts as</p><div role="group" aria-label="Side direction" className="flex gap-1">{DIRECTIONS.map(direction=><button key={direction} type="button" aria-pressed={current===direction} disabled={busy} onClick={()=>run(()=>move(value,direction))} className={`h-8 flex-1 rounded-md text-xs ${current===direction?(direction==='BUY'?'bg-emerald-500/20 text-emerald-300':'bg-red-500/20 text-red-300'):'border border-zinc-700 text-zinc-400 hover:bg-zinc-800'}`}>{direction==='BUY'?'Buy':'Sell'}</button>)}</div></div>;}}/>
  {error&&<p role="alert" className="text-xs text-red-400">{error}</p>}
  <Dialog open={creation!==null} onOpenChange={open=>{if(!open)finish(null);}}><DialogContent data-option-child-dialog className="z-[120] sm:max-w-xs" overlayClassName="z-[110]" onOpenAutoFocus={event=>event.preventDefault()} onCloseAutoFocus={event=>{event.preventDefault();document.querySelector('[data-option-panel]')?.focus({preventScroll:true});}}>
   <DialogHeader><DialogTitle>Create {creation}</DialogTitle><DialogDescription>The name doesn't say, so does it count as a Buy or a Sell?</DialogDescription></DialogHeader>
   <div role="group" aria-label="Side direction" className="flex gap-2">{DIRECTIONS.map(value=><Button key={value} type="button" variant={direction===value?'default':'outline'} aria-pressed={direction===value} onClick={()=>setDirection(value)} className="flex-1">{value==='BUY'?'Buy':'Sell'}</Button>)}</div>
   <DialogFooter><Button type="button" size="sm" variant="outline" onClick={()=>finish(null)}>Cancel</Button><Button type="button" size="sm" onClick={()=>finish(direction)}>Create label</Button></DialogFooter>
  </DialogContent></Dialog>
 </>;
}
