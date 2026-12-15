import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '@/auth/useAuth';
import { JournalContext } from '@/journals/JournalContext';

export const OPTION_COLORS = [
  ['default','Default','#363636'],['gray','Gray','#5c5c5c'],['brown','Brown','#745640'],
  ['orange','Orange','#8b512d'],['yellow','Yellow','#786120'],['green','Green','#32634c'],
  ['blue','Blue','#345f87'],['purple','Purple','#675080'],['pink','Pink','#80465f'],['red','Red','#8c4540'],
];
const listeners=new Set(),memory=new Map();
const notify=()=>listeners.forEach(listener=>listener());
const subscribe=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
const read=key=>{if(memory.has(key))return memory.get(key);try{return localStorage.getItem(key);}catch{return null;}};
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
  if(event.key===null||event.key.startsWith('nexora_option_appearance:')){if(event.key===null)memory.clear();else memory.delete(event.key);notify();}
});
export function useOptionAppearance(field){
 const auth=useAuth(),journal=useContext(JournalContext);
 const key=`nexora_option_appearance:${auth?.user?.id??auth?.user?.email??'browser'}:${journal?.activeJournal?.id??'global'}:${field}`;
 const raw=useSyncExternalStore(subscribe,()=>read(key),()=>null);
 const metadata=useMemo(()=>{try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}},[raw]);
 const update=useCallback(transform=>{
  let current={};try{const value=JSON.parse(read(key));if(value&&typeof value==='object'&&!Array.isArray(value))current=value;}catch{/* No saved appearance. */}
  const next=JSON.stringify(transform(current));memory.set(key,next);try{localStorage.setItem(key,next);}catch{/* Keep session preferences. */}notify();
 },[key]);
 const copyAppearance=(from,to)=>{
  const prefix=key.slice(0,-String(field).length),source=read(`${prefix}${from}`);
  if(!source)return;
  const destination=`${prefix}${to}`;memory.set(destination,source);try{localStorage.setItem(destination,source);}catch{/* Session copy remains available. */}notify();
 };
 return {metadata,copyAppearance,setOption:(value,patch)=>update(current=>({...current,[value]:{...current[value],...patch}})),
  renameOption:(old,value)=>update(current=>{const next={...current};if(Object.hasOwn(next,old)){next[value]=next[old];delete next[old];}return next;}),
  removeOption:value=>update(current=>Object.fromEntries(Object.entries(current).filter(([key])=>key!==String(value))))};
}
export function optionColorStyle(color){const item=OPTION_COLORS.find(item=>item[0]===color);return item?{backgroundColor:item[2],color:'#fff'}:undefined;}
