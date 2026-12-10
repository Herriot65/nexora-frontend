import {useContext,useEffect,useState} from 'react';
import {useEditor,EditorContent,useEditorState} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {TextStyle,Color} from '@tiptap/extension-text-style';
import {MoreHorizontal,Bold,Italic,Underline,Strikethrough,List,ListOrdered,Quote,Undo2,Redo2,RemoveFormatting,Palette} from 'lucide-react';
import {createPortal} from 'react-dom';
import {documentFromText,documentText} from '@/lib/noteDocument';
import {translate as t} from '@/i18n/language';
import {useLanguage} from '@/i18n/useLanguage';
import SelectField from '@/components/ui/select-field';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import './rich-notes.css';
import {RichNotesScope} from './richNotesScope';

const TEXT_COLORS=['#f4f4f5','#a1a1aa','#71717a','#ef4444','#f97316','#f59e0b','#eab308','#84cc16','#22c55e','#14b8a6','#06b6d4','#3b82f6','#6366f1','#8b5cf6','#d946ef','#ec4899'];

function TextColorPicker({color,onChange,label}) {
  const [open,setOpen]=useState(false);
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><button type="button" title={label} aria-label={label} aria-expanded={open} onMouseDown={event=>event.preventDefault()} className="relative flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"><Palette className="size-4"/><span aria-hidden="true" className="absolute bottom-1.5 left-2 right-2 h-0.5 rounded-full" style={{backgroundColor:color}}/></button></PopoverTrigger>
    <PopoverContent align="start" sideOffset={6} className="z-[110] w-52 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl">
      <p className="mb-3 text-xs font-medium">{label}</p>
      <div className="grid grid-cols-8 gap-2">
        {TEXT_COLORS.map(value=><button key={value} type="button" aria-label={`${label} ${value}`} aria-pressed={color.toLowerCase()===value} onMouseDown={event=>event.preventDefault()} onClick={()=>{onChange(value);setOpen(false);}} className={`size-5 rounded-full border border-white/15 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary ${color.toLowerCase()===value?'ring-2 ring-primary ring-offset-2 ring-offset-popover':''}`} style={{backgroundColor:value}}/>)}
      </div>
      <label className="mt-3 flex min-h-9 cursor-pointer items-center justify-between rounded-lg border border-border px-2.5 text-xs text-muted-foreground hover:bg-muted">
        <span>{label}…</span>
        <input type="color" aria-label={`${label} custom`} value={color} onChange={event=>onChange(event.target.value)} className="size-6 cursor-pointer rounded border-0 bg-transparent p-0" />
      </label>
    </PopoverContent>
  </Popover>;
}

export default function RichNotesEditor({value,onChange,label,embedded=false,hasImages=false,focusRequest,onFocusRequestHandled,continuation=false,readOnly=false,stickyToolbar=true}) {
  useLanguage();
  const scope=useContext(RichNotesScope);
  const [expanded,setExpanded]=useState(false);
  const setActiveEditor=scope?.setActiveEditor;
  const editable=!(readOnly||scope?.readOnly);
  const editor=useEditor({extensions:[StarterKit.configure({heading:{levels:[1,2,3]},link:false,codeBlock:false,horizontalRule:false}),TextStyle,Color],
    content:value ?? documentFromText(),
    onFocus:({editor})=>scope?.setActiveEditor(editor),
    onUpdate:({editor})=>onChange(editor.getJSON(),documentText(editor.getJSON())),
    editorProps:{attributes:{role:'textbox','aria-label':label,'aria-multiline':'true',class:'rich-notes-content outline-none'}},
  });
  useEffect(()=>{if(editor&&editor.isEditable!==editable)editor.setEditable(editable,false);},[editor,editable]);
  useEffect(()=>{if(editor&&JSON.stringify(editor.getJSON())!==JSON.stringify(value??documentFromText()))editor.commands.setContent(value??documentFromText(),{emitUpdate:false});},[editor,value]);
  useEffect(()=>{if(editor&&focusRequest){editor.commands.focus('end');onFocusRequestHandled?.();}},[editor,focusRequest,onFocusRequestHandled]);
  useEffect(()=>()=>setActiveEditor?.(current=>current===editor?null:current),[editor,setActiveEditor]);
  const toolbarEditor=scope?.activeEditor && !scope.activeEditor.isDestroyed ? scope.activeEditor : editor;
  const empty=useEditorState({editor,selector:({editor})=>editor?.isEmpty ?? true});
  const state=useEditorState({editor:toolbarEditor,selector:({editor})=>editor?{bold:editor.isActive('bold'),italic:editor.isActive('italic'),underline:editor.isActive('underline'),strike:editor.isActive('strike'),bulletList:editor.isActive('bulletList'),orderedList:editor.isActive('orderedList'),blockquote:editor.isActive('blockquote'),heading:editor.isActive('heading')?String(editor.getAttributes('heading').level):'paragraph',color:editor.getAttributes('textStyle').color??'#f4f4f5'}:{}});
  if(!editor)return null;
  const actions=[['Bold',Bold,'toggleBold','bold'],['Italic',Italic,'toggleItalic','italic'],['Underline',Underline,'toggleUnderline','underline'],['Strikethrough',Strikethrough,'toggleStrike','strike'],['Bulleted list',List,'toggleBulletList','bulletList'],['Numbered list',ListOrdered,'toggleOrderedList','orderedList'],['Quote',Quote,'toggleBlockquote','blockquote']];
  const toolbar=<div role="group" aria-label={t('{field} formatting',{field:label})} className={`rich-notes-toolbar border-b border-border bg-card p-1.5 ${!embedded&&stickyToolbar?'sticky top-0 z-30':''}`}>
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      <SelectField aria-label={t('Text style')} label={t('Text style')} value={state.heading} onValueChange={value=>value==='paragraph'?toolbarEditor.chain().focus().setParagraph().run():toolbarEditor.chain().focus().setHeading({level:Number(value)}).run()} allowClear={false} options={[{value:'paragraph',label:t('Paragraph')},...[1,2,3].map(number=>({value:String(number),label:t('Heading {number}',{number})}))]} className="h-9 w-auto min-w-[130px] shrink-0 rounded-md border-border bg-background px-2 text-xs" />
      <button type="button" title={t('Bold')} aria-label={t('Bold')} aria-pressed={!!state.bold} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus().toggleBold().run()} className={`flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-secondary ${state.bold?'bg-primary/10 text-primary':'text-muted-foreground'}`}><Bold className="size-4"/></button>
      <button type="button" title={t('Undo')} aria-label={t('Undo')} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus().undo().run()} className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"><Undo2 className="size-4"/></button>
      <button type="button" title={t('Redo')} aria-label={t('Redo')} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus().redo().run()} className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"><Redo2 className="size-4"/></button>
      <button type="button" title={t('More formatting')} aria-label={t('More formatting')} aria-expanded={expanded} onMouseDown={e=>e.preventDefault()} onClick={()=>setExpanded(value=>!value)} className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary md:hidden"><MoreHorizontal className="size-4"/></button>
    </div>
    <div className="hidden flex-wrap items-center gap-1 md:flex">
      {actions.filter(([, , ,active])=>active!=='bold').map(([name,Icon,command,active])=><button key={name} type="button" title={t(name)} aria-label={t(name)} aria-pressed={!!state[active]} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus()[command]().run()} className={`flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-secondary ${state[active]?'bg-primary/10 text-primary':'text-muted-foreground'}`}><Icon className="size-4"/></button>)}
      <TextColorPicker color={state.color} label={t('Text color')} onChange={color=>toolbarEditor.chain().focus().setColor(color).run()} />
      <button type="button" title={t('Clear formatting')} aria-label={t('Clear formatting')} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus().unsetAllMarks().clearNodes().run()} className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"><RemoveFormatting className="size-4"/></button>
    </div>
    {expanded&&<div className="mt-1 flex flex-wrap items-center gap-1 border-t border-border pt-1 md:hidden">
      {actions.filter(([, , ,active])=>active!=='bold').map(([name,Icon,command,active])=><button key={name} type="button" title={t(name)} aria-label={t(name)} aria-pressed={!!state[active]} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus()[command]().run()} className={`flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-secondary ${state[active]?'bg-primary/10 text-primary':'text-muted-foreground'}`}><Icon className="size-4"/></button>)}
      <TextColorPicker color={state.color} label={t('Text color')} onChange={color=>toolbarEditor.chain().focus().setColor(color).run()} />
      <button type="button" title={t('Clear formatting')} aria-label={t('Clear formatting')} onMouseDown={e=>e.preventDefault()} onClick={()=>toolbarEditor.chain().focus().unsetAllMarks().clearNodes().run()} className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"><RemoveFormatting className="size-4"/></button>
    </div>}
  </div>;
  return <div data-embedded={embedded || undefined} data-has-images={hasImages || undefined} data-empty={empty || undefined} className={`rich-notes-editor min-w-0 ${continuation ? 'rich-notes-continuation' : ''} ${embedded ? '' : 'rounded-md border border-border bg-card'}`}>
    {!continuation&&(scope?.toolbarHost?createPortal(toolbar,scope.toolbarHost):toolbar)}
    <EditorContent editor={editor}/>
  </div>;
}
