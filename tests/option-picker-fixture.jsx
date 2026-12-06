import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import OptionCombobox from '@/components/journal/OptionCombobox';
import '@/index.css';
function Fixture(){
 const [value,setValue]=useState(''),[options,setOptions]=useState(['BUY','SELL','BUY LIMIT','SELL LIMIT','ANY']);
 return <form onSubmit={event=>{event.preventDefault();window.__submitted=true;}} style={{maxWidth:560,height:'75vh',overflowY:'auto',padding:24,margin:'0 auto'}}>
  <div style={{height:'40vh'}}>Dropdown fixture</div>
  <OptionCombobox label="Side" value={value} onChange={setValue} options={options} onCreate={next=>setOptions(current=>[...current,next])} onUpdate={(old,value)=>setOptions(current=>current.map(item=>item===old?value:item))} onDelete={value=>setOptions(current=>current.filter(item=>item!==value))}/>
  <p aria-label="Selected value">{value}</p><div style={{height:'65vh'}}/>
 </form>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
