import { useContext, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, GripVertical, Info, MoreHorizontal, Plus, Star, Trash2, X } from 'lucide-react';
import MobilePickerContent from '@/components/ui/mobile-picker-content';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { useOptionAppearance, OPTION_COLORS, optionColorStyle } from '@/hooks/useOptionAppearance';
import { FieldReorderContext } from './fieldReorderContext';
import { useDropdownOrder } from '@/hooks/useDropdownOrder';
import { translate as t } from '@/i18n/language';
import { useLanguage } from '@/i18n/useLanguage';

export default function OptionCombobox({ value, onChange, options = [], onCreate, onUpdate, onDelete,
  label = 'Options', placeholder = 'Select or type…', multiple = false, uppercase = false,
  favorites, onToggleFavorite, maxLength = 100, id, onBlur, ref, buttonRole = 'combobox', translateOptions = false, allowClear = true, onReorder, disabled = false, propertyEditor = false, preferenceKey }) {
  useLanguage();
  const property=useContext(FieldReorderContext);
  const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 639px)').matches);
  useEffect(()=>{const media=window.matchMedia('(max-width: 639px)');const update=()=>setMobile(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const Surface=mobile?Dialog:Popover, SurfaceTrigger=mobile?DialogTrigger:PopoverTrigger, SurfaceContent=mobile?MobilePickerContent:PopoverContent;
  const { order: localOrder, saveOrder } = useDropdownOrder(preferenceKey ?? id ?? label);
  const order = onReorder ? [] : localOrder;
  const { metadata, setOption, renameOption, removeOption } = useOptionAppearance(preferenceKey ?? id ?? label);
  const [descriptionDraft,setDescriptionDraft]=useState(''),[descriptionOpen,setDescriptionOpen]=useState(false),[expandedDescription,setExpandedDescription]=useState(null);
  const appearance=item=>optionColorStyle(metadata[String(item.value)]?.color);
  const tone=item=>appearance(item)?'':item.tone??'bg-zinc-700/60';
  const [showHidden,setShowHidden]=useState(false);
  const [dragging, setDragging] = useState(null);
  const [panelHeight,setPanelHeight]=useState(360);
  const dragRef = useRef(null);
  const [announcement, setAnnouncement] = useState('');
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null), [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [active, setActive] = useState(-1);
  const searchRef = useRef(null), triggerRef = useRef(null), containerRef = useRef(null), panelRef = useRef(null), listId = useId();
  useEffect(() => {
    if (!open || mobile) return;
    searchRef.current?.focus({preventScroll:true});

  }, [open,mobile]);
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if(event.target.closest?.('[data-option-child-dialog]'))return;
      if (!busy && !event.composedPath().includes(containerRef.current) && !event.composedPath().includes(panelRef.current)) {
        setOpen(false);setQuery('');setEditing(null);setError('');setActive(-1);onBlur?.();
      }
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();event.stopPropagation();
      if (!busy) {setOpen(false);setQuery('');setEditing(null);setError('');setActive(-1);onBlur?.();triggerRef.current?.focus({preventScroll:true});}
    }
    document.addEventListener('keydown',escape);
    document.addEventListener('click',outside);
    return () => {document.removeEventListener('click',outside);document.removeEventListener('keydown',escape);};
  }, [open,busy,onBlur]);
  useEffect(()=>{
    if(!open||mobile)return;
    const viewport=window.visualViewport;
    const bottom=()=>viewport?viewport.offsetTop+viewport.height:window.innerHeight;
    function update(){const rect=triggerRef.current?.getBoundingClientRect();if(rect)setPanelHeight(Math.max(48,Math.min(360,bottom()-rect.bottom-12)));}
    function resize(){
      const rect=triggerRef.current?.getBoundingClientRect();
      if(rect){const needed=Math.min(360,(viewport?.height??window.innerHeight)*0.5)-(bottom()-rect.bottom-12);
        if(needed>0){let parent=triggerRef.current.parentElement;while(parent&&!(/auto|scroll/.test(getComputedStyle(parent).overflowY)&&parent.scrollHeight>parent.clientHeight))parent=parent.parentElement;if(parent)parent.scrollBy({top:needed,behavior:'instant'});}
      }
      update();
    }
    resize();window.addEventListener('resize',resize);document.addEventListener('scroll',update,true);viewport?.addEventListener('resize',resize);viewport?.addEventListener('scroll',update);
    return()=>{window.removeEventListener('resize',resize);document.removeEventListener('scroll',update,true);viewport?.removeEventListener('resize',resize);viewport?.removeEventListener('scroll',update);};
  },[open,mobile]);
  useEffect(()=>{
    if(propertyEditor || !property?.registerOptions)return;
    property.registerOptions({id,preferenceKey,label,value,onChange,options,onCreate,onUpdate,onDelete,onReorder,multiple,uppercase,favorites,onToggleFavorite,maxLength,translateOptions,allowClear});
  },[propertyEditor,property,id,preferenceKey,label,value,onChange,options,onCreate,onUpdate,onDelete,onReorder,multiple,uppercase,favorites,onToggleFavorite,maxLength,translateOptions,allowClear]);
  const allItems = options.map(option => {const item=typeof option==='string'?{value:option,label:option}:option;const alias=metadata[String(item.value)]?.label;return typeof alias==='string'&&alias.trim()?{...item,label:alias}:item;});
  const items = allItems.filter(item=>showHidden||!metadata[String(item.value)]?.hidden).sort((a,b) => {
    const ai=order.indexOf(String(a.value)), bi=order.indexOf(String(b.value));
    return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);
  });
  const display = item => translateOptions ? t(item.label) : item.label;
  const selected = multiple ? (value ?? []) : [value];
  const trimmed = (uppercase ? query.toUpperCase() : query).trim();
  const matches = items.filter(item => display(item).toLowerCase().includes(trimmed.toLowerCase()));
  const exact = items.find(item => [item.value, display(item)].some(text => String(text).toLowerCase() === trimmed.toLowerCase()));
  const canCreate = !!onCreate && !!trimmed && !exact;
  const validDraft = draft.trim() && !allItems.some(item => item.value !== editing?.value && [item.value,item.label].some(text => String(text).toLowerCase() === draft.trim().toLowerCase()));
  function changeOpen(next) { if (busy || disabled) return;
    if(next && !mobile && triggerRef.current) {
      const rect=triggerRef.current.getBoundingClientRect();
      const needed=Math.min(360, window.innerHeight * 0.5)-(window.innerHeight-rect.bottom-12);
      if(needed>0) {
        let parent=triggerRef.current.parentElement;
        while(parent && !(/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight>parent.clientHeight))parent=parent.parentElement;
        if(parent)parent.scrollBy({top:needed,behavior:"instant"});
      }
    } setOpen(next); setQuery(''); setEditing(null); setError(''); setActive(-1); if (!next) onBlur?.(); }
  function select(next,keepOpen=false) {
    onChange(multiple ? (selected.includes(next) ? selected.filter(item => item !== next) : [...selected,next]) : next);
    setQuery(''); setActive(-1);
    if (!multiple&&!keepOpen) {setOpen(false);onBlur?.();} else if(!mobile) searchRef.current?.focus({preventScroll:true});
  }
  async function run(action) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); } catch (err) { setError(err?.response?.data?.detail || err?.message || t('Unable to save option. Please try again.')); }
    finally { setBusy(false); }
  }
  function create() { if (canCreate) return run(async () => { const created=await onCreate(trimmed);if(created===false)return; select(trimmed,true);if(!multiple)setQuery(trimmed); }); }
  function edit(item) {setEditing(item);setDraft(item.label);setDescriptionDraft(metadata[String(item.value)]?.description??'');setDescriptionOpen(false);setError('');}
  function save() {
    if(!editing || !validDraft)return;
    return run(async()=>{
      let next=editing.value;
      if(onUpdate && draft.trim()!==editing.label){await onUpdate(editing.value,draft.trim());next=draft.trim();renameOption(String(editing.value),String(next));if(selected.includes(editing.value))onChange(multiple?selected.map(item=>item===editing.value?next:item):next);}
      setOption(String(next),{description:descriptionDraft.trim(),...(!onUpdate?{label:draft.trim()}:{label:null})});
      setEditing(null);setQuery('');
    });
  }
  function remove() { return run(async()=>{
    if(onDelete){const removed=await onDelete(editing.value);if(removed===false)setOption(String(editing.value),{hidden:true});else removeOption(String(editing.value));if(selected.includes(editing.value))onChange(multiple?selected.filter(item=>item!==editing.value):'');}
    else setOption(String(editing.value),{hidden:true});
    setEditing(null);setQuery('');
  }); }
  function reorder(from,to) {
    if(from===to || busy)return;
    const values=items.map(item=>item.value), start=values.indexOf(from), end=values.indexOf(to);
    if(start<0 || end<0)return;
    values.splice(start,1);values.splice(end,0,from);
    return run(async()=>{if(onReorder)await onReorder(values);else saveOrder(values.map(String));setAnnouncement(`${display(items.find(item=>item.value===from))} moved to position ${end+1}`);});
  }
  function startDrag(event,item) {
    if(busy || event.button!==0)return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current={value:item.value,target:item.value,y:event.clientY};
  }
  function moveDrag(event) {
    const drag=dragRef.current;if(!drag)return;
    if(Math.abs(event.clientY-drag.y)<5 && !dragging)return;
    setDragging(drag.value);
    const row=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-option-row]');
    if(row && panelRef.current?.contains(row)) {
      const item=items.find(item=>String(item.value)===row.dataset.optionRow);
      if(item)drag.target=item.value;
    }
    const list=panelRef.current?.querySelector('[role="listbox"]');
    if(list){const bounds=list.getBoundingClientRect();if(event.clientY>bounds.bottom-24)list.scrollTop+=12;else if(event.clientY<bounds.top+24)list.scrollTop-=12;}
  }
  function endDrag() {
    const drag=dragRef.current;dragRef.current=null;setDragging(null);
    if(drag)reorder(drag.value,drag.target);
  }
  const choices = [...matches.map(item => () => select(item.value)), ...(canCreate ? [create] : [])];
  function keyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && choices.length) {
      event.preventDefault(); const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
      setActive(next); document.getElementById(`${listId}-${next}`)?.scrollIntoView({block:'nearest'});
    } else if (event.key === 'Enter') {
      event.preventDefault(); event.stopPropagation();
      if (busy) return;
      if (active >= 0 && choices[active]) choices[active]();
      else if (exact) select(exact.value);
      else if (canCreate) create();
      else if (matches[0]) select(matches[0].value);
    }
  }
  const buttonClass='min-h-11 rounded-md px-2 text-sm hover:bg-zinc-800 disabled:opacity-40';
  return <div ref={containerRef} data-option-picker={label} data-multiple={multiple||undefined} className={`min-w-0 ${multiple?'flex flex-wrap items-center gap-1':'space-y-2'}`} onKeyDown={event => {
    if(event.key==='Tab' && open) {
      requestAnimationFrame(()=>{if(!containerRef.current?.contains(document.activeElement) && !panelRef.current?.contains(document.activeElement))changeOpen(false);});
    }
    if(event.key==='Escape' && open) {
      event.preventDefault();event.stopPropagation();changeOpen(false);triggerRef.current?.focus({preventScroll:true});
    }
  }}>
    {multiple && selected.length > 0 && <div className="contents" data-selected-tags>{selected.map(item => <span key={item} style={appearance({value:item})} title={metadata[String(item)]?.description} className={`inline-flex max-w-full items-center gap-1 rounded-md px-1.5 text-xs text-zinc-200 ${tone(items.find(next=>next.value===item)??{value:item})}`}><button type="button" aria-label={`Edit ${label}: ${item}`} onClick={()=>changeOpen(true)} className="min-w-0 break-words py-1 text-left [overflow-wrap:anywhere]">{item}</button><button type="button" aria-label={`Deselect ${item}`} onClick={() => onChange(selected.filter(next => next !== item))} className="flex size-7 shrink-0 items-center justify-center"><X className="size-3"/></button></span>)}</div>}
    <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    <Surface open={open} onOpenChange={changeOpen}><SurfaceTrigger asChild><button ref={element=>{triggerRef.current=element;if(typeof ref==='function')ref(element);else if(ref)ref.current=element;}} id={id} type="button" disabled={disabled} role={buttonRole} aria-label={label} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?`${listId}-panel`:undefined} onBlur={onBlur}
        className={`flex min-h-10 min-w-0 items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-background/50 py-2 text-left text-[13px] text-zinc-100 outline-none hover:border-zinc-600 focus-visible:ring-2 focus-visible:ring-primary/30 ${multiple&&selected.length?'w-8 shrink-0 justify-center px-1':'w-full px-3'}`}>
        <span data-empty={(!value||value==="__auto__"||multiple)&&property&&!propertyEditor||undefined} data-selected-option={value || undefined} style={!multiple && value && value!=="__auto__" ? appearance({value}) : undefined} title={!multiple && value && value!=="__auto__" ? metadata[String(value)]?.description : undefined} className={`${multiple&&selected.length?'sr-only':'min-w-0 truncate'} ${!value || value==="__auto__" || multiple ? 'text-zinc-500' : `rounded px-1.5 py-0.5 ${tone(items.find(item=>item.value===value)??{value})}`}`}>{!multiple && value && value!=="__auto__" ? display(allItems.find(item => item.value === value) ?? {label:value}) : property&&!propertyEditor?"EMPTY":t(placeholder)}</span><ChevronDown className="size-3.5 shrink-0 text-zinc-500"/>
      </button></SurfaceTrigger>
      {open && <SurfaceContent ref={panelRef} {...(mobile?{title:label,sheetOpen:open,onDismiss:()=>changeOpen(false),dismissDisabled:busy}:{side:"bottom",align:"end",avoidCollisions:false})} tabIndex={-1} onOpenAutoFocus={event=>{event.preventDefault();(mobile?panelRef:searchRef).current?.focus({preventScroll:true});}} onCloseAutoFocus={event=>{event.preventDefault();triggerRef.current?.focus({preventScroll:true});}} id={`${listId}-panel`} role="dialog" aria-label={`${label} options`} data-option-panel style={mobile?undefined:{maxHeight:panelHeight}} onWheel={event=>event.stopPropagation()} onTouchMove={event=>event.stopPropagation()}
        className={mobile?"option-mobile-sheet":"z-[90] flex max-h-[min(360px,50dvh)] w-[min(360px,calc(100vw-48px))] min-w-0 flex-col overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-100 shadow-xl"}>
        {editing ? <div data-option-scroll="settings" className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain touch-pan-y p-1 [scrollbar-width:thin]">
          <label className="block text-xs text-zinc-400" htmlFor={`${listId}-edit`}>{t('Edit option')}</label>
          <div className="flex items-center gap-1"><input id={`${listId}-edit`} autoFocus={!mobile} aria-label={t("Option name")} maxLength={maxLength} value={draft} disabled={busy} onChange={event => setDraft(uppercase ? event.target.value.toUpperCase() : event.target.value)} onKeyDown={event => {if(event.key==='Enter'){event.preventDefault();event.stopPropagation();save();}}} className="h-10 w-full min-w-0 rounded-md border border-zinc-700 bg-zinc-900 px-2 text-sm outline-none focus:ring-1 focus:ring-primary"/><button type="button" aria-label="Edit option description" aria-expanded={descriptionOpen} onClick={()=>setDescriptionOpen(value=>!value)} className="flex size-9 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800"><Info className="size-4"/></button></div>
          {descriptionOpen&&<div className="space-y-1"><label htmlFor={`${listId}-description`} className="text-xs text-zinc-400">{t("Description")}</label><textarea id={`${listId}-description`} aria-label="Option description" maxLength={500} rows={3} value={descriptionDraft} onChange={event=>setDescriptionDraft(event.target.value)} placeholder={t("Add a short description…")} className="w-full resize-y rounded-md border border-zinc-700 bg-zinc-950 p-2 text-sm"/></div>}
          <div className="flex gap-2"><button type="button" disabled={busy||!validDraft} onClick={save} className="h-8 flex-1 rounded-md bg-primary/15 px-2 text-xs text-primary disabled:opacity-40">{t('Save')}</button><button type="button" disabled={busy} onClick={()=>{setEditing(null);setError('');}} className="h-8 flex-1 rounded-md px-2 text-xs hover:bg-zinc-800 disabled:opacity-40">{t('Cancel')}</button></div>
          {!metadata[String(editing.value)]?.hidden ? <button type="button" disabled={busy||(!onDelete&&allItems.filter(item=>!metadata[String(item.value)]?.hidden).length<=1)} title={!onDelete?'Hide this built-in option in this browser. Existing trade values and calculations are preserved.':undefined} onClick={remove} className={`${buttonClass} flex w-full items-center gap-2 text-red-400`}><Trash2 className="size-4"/>{t('Delete')}</button>:<button type="button" className={buttonClass} onClick={()=>{setOption(String(editing.value),{hidden:false});setEditing(null);}}>Restore option</button>}
          <div role="radiogroup" aria-label="Option color" className="border-t border-zinc-700 pt-2"><p className="px-2 pb-1 text-xs text-zinc-400">{t('Colors')}</p>{OPTION_COLORS.map(([color,name,background])=><button key={color} type="button" role="radio" aria-label={name} aria-checked={(metadata[String(editing.value)]?.color??'default')===color} disabled={busy} onClick={()=>setOption(String(editing.value),{color})} className="flex min-h-9 w-full items-center gap-2 rounded px-2 text-left text-xs hover:bg-zinc-800"><span style={{backgroundColor:background}} className="size-4 rounded border border-white/15"/>{t(name)}{(metadata[String(editing.value)]?.color??'default')===color&&<Check className="ml-auto size-3.5"/>}</button>)}</div>
        </div> : <>
          <input ref={searchRef} role="combobox" aria-label={`Search ${label}`} aria-controls={listId} aria-expanded="true" aria-activedescendant={active>=0?`${listId}-${active}`:undefined} autoComplete="off" placeholder={t(onCreate ? 'Search or create…' : 'Search for an option…')} value={query} maxLength={maxLength} onChange={event=>{setQuery(uppercase?event.target.value.toUpperCase():event.target.value);setActive(-1);setError('');}} onKeyDown={keyDown} className="mb-1 h-11 w-full shrink-0 rounded-md border border-zinc-800 bg-zinc-900 px-3 text-sm outline-none focus:ring-1 focus:ring-primary/50"/>
          <p className="px-2 py-1 text-[11px] text-zinc-400">{t(onCreate ? "Select an option or create one" : "Select an option")}</p>
          {propertyEditor&&allItems.some(item=>metadata[String(item.value)]?.hidden)&&<label className="flex items-center gap-2 px-2 py-1 text-xs text-zinc-400"><input type="checkbox" checked={showHidden} onChange={event=>setShowHidden(event.target.checked)}/>Show deleted built-in options</label>}
          <div id={listId} role="listbox" aria-label={label} aria-multiselectable={multiple||undefined} data-option-scroll="options" className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y [scrollbar-width:thin]">
            {!multiple && allowClear && <button type="button" disabled={busy} onClick={()=>select('')} className={`${buttonClass} w-full text-left text-zinc-500`}>{t('Not set')}</button>}
            {matches.map((item,index)=><div key={item.value} data-option-row={item.value} data-dragging={dragging===item.value || undefined} className={`flex min-w-0 flex-wrap items-center rounded-md ${active===index?'bg-zinc-800':''} ${dragging===item.value?'opacity-50 ring-1 ring-zinc-500':''}`}>
              <button type="button" style={{touchAction:"none"}} aria-label={`Reorder ${display(item)}`} title="Drag to reorder. Use arrow keys to move." disabled={busy} className="flex h-11 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded text-zinc-500 active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-primary" onPointerDown={event=>startDrag(event,item)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={()=>{dragRef.current=null;setDragging(null);}} onKeyDown={event=>{if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();event.stopPropagation();const position=items.findIndex(next=>next.value===item.value), target=items[position+(event.key==='ArrowDown'?1:-1)];if(target)reorder(item.value,target.value);}}}><GripVertical className="size-3.5"/></button>
              <button id={`${listId}-${index}`} type="button" role={favorites ? undefined : "option"} aria-selected={favorites ? undefined : selected.includes(item.value)} aria-label={favorites?`Select ${item.value}`:undefined} disabled={busy} onClick={()=>select(item.value)} className={`${buttonClass} flex min-w-0 flex-1 items-center gap-2 py-2 text-left`}><Check className={`size-3.5 shrink-0 ${selected.includes(item.value)?'text-primary':'invisible'}`}/><span style={appearance(item)} title={metadata[String(item.value)]?.description} data-option-tag={item.value} className={`min-w-0 break-words rounded px-1.5 py-0.5 [overflow-wrap:anywhere] ${tone(item)}`}>{display(item)}</span></button>
              {favorites && <button type="button" aria-label={`Favorite ${item.value}`} aria-pressed={favorites.includes(item.value)} onClick={()=>onToggleFavorite(item.value)} className={`flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-zinc-800 ${favorites.includes(item.value)?'text-[#facc15]':'text-zinc-500'}`}><Star className="size-4" fill={favorites.includes(item.value)?'currentColor':'none'}/></button>}
              <button type="button" aria-label={`Actions for ${item.label}`} disabled={busy} onClick={()=>edit(item)} className="flex size-11 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100"><MoreHorizontal className="size-4"/></button>
              {metadata[String(item.value)]?.description&&<button type="button" aria-label={`Description for ${display(item)}`} aria-expanded={expandedDescription===item.value} title={metadata[String(item.value)].description} onClick={()=>setExpandedDescription(value=>value===item.value?null:item.value)} className="flex size-8 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800"><Info className="size-3.5"/></button>}
              {expandedDescription===item.value&&metadata[String(item.value)]?.description&&<p className="w-full break-words px-3 pb-2 text-xs text-zinc-400">{metadata[String(item.value)].description}</p>}
            </div>)}
            {canCreate && <button id={`${listId}-${matches.length}`} type="button" disabled={busy} onClick={create} className={`${buttonClass} flex w-full items-center gap-2 border-t border-zinc-800 py-2 text-left text-primary ${active===matches.length?'bg-zinc-800':''}`}><Plus className="size-4 shrink-0"/><span className="min-w-0 break-words [overflow-wrap:anywhere]">{busy?t('Creating…'):`${t('Create')} “${trimmed}”`}</span></button>}
            {!matches.length&&!canCreate&&<p className="p-3 text-xs text-zinc-500">{t('No options found')}</p>}
          </div>
        </>}
        {error && <p role="alert" className="shrink-0 break-words p-2 text-xs text-red-400">{error}</p>}
      </SurfaceContent>}</Surface>
  </div>;
}
