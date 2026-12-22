import {useId} from 'react';
import OptionCombobox from './OptionCombobox';
import ArchivedChoices from './ArchivedChoices';
export default function PropertyOptionsEditor({config}){
 const editorId=useId();
 function replace(old,value){if(config.multiple){if((config.value??[]).includes(old))config.onChange(config.value.map(item=>item===old?value:item));}else if(config.value===old)config.onChange(value);}
 return <div className="space-y-2"><p className="text-xs font-medium text-zinc-400">Dropdown options</p>{config.favorites?.length>0&&<div role="group" aria-label="Favorite options" className="flex flex-wrap gap-1">{config.favorites.map(value=><button key={value} type="button" aria-pressed={config.value===value} className="min-h-8 rounded border border-border px-2 text-xs" onClick={()=>config.onChange(value)}>{value}</button>)}</div>}<OptionCombobox {...config} id={editorId} preferenceKey={config.preferenceKey??config.id??config.label} propertyEditor label="Dropdown options" value="" multiple={false} onChange={()=>{}}
  onUpdate={config.onUpdate?async(old,value)=>{await config.onUpdate(old,value);replace(old,value);}:undefined}
  onDelete={config.onDelete?async value=>{const result=await config.onDelete(value);if(config.multiple)config.onChange((config.value??[]).filter(item=>item!==value));else if(config.value===value)config.onChange('');return result;}:undefined}
  placeholder="Manage options"/><ArchivedChoices items={config.archived} onRestore={config.onRestore} translateOptions={config.translateOptions}/></div>;
}
