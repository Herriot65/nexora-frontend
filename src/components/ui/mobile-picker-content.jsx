import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DialogContent, DialogTitle } from './dialog';

// Shared mobile surface: the grab area always drags; lists drag down only at the top.
export default function MobilePickerContent({ref, title, titleClassName='uppercase', sheetOpen, onDismiss, dismissDisabled=false, allowDrag=true, desktop=false, children, className='', ...props}) {
 const [panelNode,setPanelNode]=useState(null),panelRef=useRef(null),dismissRef=useRef(onDismiss);
 const attach=useCallback(element=>{panelRef.current=element;setPanelNode(element);if(typeof ref==='function')ref(element);else if(ref)ref.current=element;},[ref]);
 useLayoutEffect(()=>{dismissRef.current=onDismiss;});
 useEffect(()=>{
  const panel=panelRef.current;if(!sheetOpen||!panel||!allowDrag)return;
  const viewport=window.visualViewport;let gesture=null;
  function fit(){panel.style.maxHeight=`${Math.min(window.innerHeight*.75,(viewport?.height??window.innerHeight)-12)}px`;panel.style.bottom=`${Math.max(0,window.innerHeight-(viewport?.height??window.innerHeight)-(viewport?.offsetTop??0))}px`;}
  function reset(){gesture=null;panel.style.transition='transform 180ms ease-out';panel.style.transform='';}
  function start(event){
   if(dismissDisabled||event.touches.length!==1)return;
   const target=event.target;
   if(target.closest('input,textarea,select,[data-sheet-no-drag]')||(target.closest('[style*="touch-action: none"]')&&!target.closest('[data-sheet-grabber]')))return;
   const scroll=target.closest('[data-sheet-scroll],[data-option-scroll]');
   if(scroll&&scroll.scrollTop>0)return;
   const touch=event.touches[0];gesture={x:touch.clientX,y:touch.clientY,dy:0,start:performance.now(),active:false};
  }
  function move(event){
   if(!gesture)return;const touch=event.touches[0];if(!touch){reset();return;}
   const dy=touch.clientY-gesture.y,dx=touch.clientX-gesture.x;
   if(!gesture.active&&(Math.abs(dx)>10||dy < -8)){gesture=null;return;}
   if(dy>8){gesture.active=true;gesture.dy=dy;event.preventDefault();panel.style.transition='none';panel.style.transform=`translateY(${dy}px)`;}
  }
  function end(event){if(!gesture)return;const {dy,start,active}=gesture;if(active)event.preventDefault();const dismiss=active&&(dy>=80||(dy>=28&&dy/(performance.now()-start)>.5));reset();if(dismiss)dismissRef.current?.();}
  fit();viewport?.addEventListener('resize',fit);viewport?.addEventListener('scroll',fit);window.addEventListener('resize',fit);
  panel.addEventListener('touchstart',start,{passive:true});panel.addEventListener('touchmove',move,{passive:false});panel.addEventListener('touchend',end,{passive:false});panel.addEventListener('touchcancel',reset);
  return()=>{viewport?.removeEventListener('resize',fit);viewport?.removeEventListener('scroll',fit);window.removeEventListener('resize',fit);panel.removeEventListener('touchstart',start);panel.removeEventListener('touchmove',move);panel.removeEventListener('touchend',end);panel.removeEventListener('touchcancel',reset);};
 },[sheetOpen,dismissDisabled,panelNode,allowDrag]);
 const surfaceClass=desktop
  ? 'mobile-picker-sheet fixed left-1/2 top-1/2 z-[90] flex max-h-[min(75dvh,640px)] w-[min(600px,calc(100vw-48px))] max-w-none -translate-x-1/2 -translate-y-1/2 flex-col gap-2 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 px-4 pt-3 pb-4 text-zinc-100 shadow-2xl ring-0'
  : 'mobile-picker-sheet fixed inset-x-0 bottom-0 top-auto z-[90] flex max-h-[75dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-2 overflow-hidden rounded-none rounded-t-2xl border border-zinc-700 bg-zinc-900 px-4 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] text-zinc-100 shadow-xl ring-0';
 return <DialogContent ref={attach} showCloseButton={false} overlayClassName="z-[80] bg-black/35 backdrop-blur-none" aria-describedby={undefined} aria-labelledby={undefined} tabIndex={-1}
  className={`${surfaceClass} ${className}`} {...props}>
  <div data-sheet-grabber className="shrink-0 touch-none select-none pt-1" style={{touchAction:'none'}}>
   <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-full bg-zinc-600"/>
   <DialogTitle className={`py-4 text-center text-sm ${titleClassName}`}>{title}</DialogTitle>
  </div>
  {children}
 </DialogContent>;
}
