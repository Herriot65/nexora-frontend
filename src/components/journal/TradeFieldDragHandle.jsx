import { useContext } from 'react';
import { GripVertical } from 'lucide-react';
import { FieldReorderContext } from './fieldReorderContext';
export default function TradeFieldDragHandle(){
 const field=useContext(FieldReorderContext);
 if(!field)return null;
 return <button type="button" style={{touchAction:"none"}} aria-label={`Reorder field ${field.label}`} title="Drag to reorder field. Arrow keys move it one position." className="trade-field-drag-handle flex h-8 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-zinc-500 focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing" {...field.handlers}><GripVertical className="size-3.5"/></button>;
}
