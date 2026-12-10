import { Info } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
export default function FieldInfo({label,children}){
 return <Popover><PopoverTrigger asChild><button type="button" aria-label={label} title={typeof children==='string'?children:undefined} className="inline-flex size-7 shrink-0 items-center justify-center rounded text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-primary"><Info className="size-3.5"/></button></PopoverTrigger><PopoverContent role="dialog" aria-label={label} className="z-[100] max-w-[calc(100vw-32px)] w-64 text-xs leading-relaxed" side="bottom" align="start">{children}</PopoverContent></Popover>;
}
