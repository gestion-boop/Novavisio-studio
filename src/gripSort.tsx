import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {flushSync} from 'react-dom';
import {GripVertical} from 'lucide-react';

export function reorderItems<T>(items:T[],from:string,to:string,id:(item:T)=>string):T[]{
  const source=items.findIndex(item=>id(item)===from),target=items.findIndex(item=>id(item)===to);
  if(source<0||target<0||source===target)return items;
  const result=[...items],item=result.splice(source,1)[0];result.splice(target,0,item);return result;
}
/** Ranges intercalaires animés sans réécrire le projet à chaque franchissement. */
function startDeferredGripDrag(
  event:ReactPointerEvent<HTMLButtonElement>,row:HTMLElement,container:HTMLElement,id:string,
  onDrag:(id:string|null)=>void,onDrop:(target:string)=>void,onCleanup:()=>void
){
  const pointer=event.pointerId,initial=row.getBoundingClientRect();
  const startX=event.clientX,startY=event.clientY,grabY=startY-initial.top;
  let x=startX,y=startY,raf=0,ended=false,ghost:HTMLElement|null=null,source=-1,position=-1,travel=0;
  let rows:{element:HTMLElement;id:string;top:number;bottom:number;middle:number}[]=[];
  let scroll:HTMLElement|null=container;
  while(scroll&&!(scroll.scrollHeight>scroll.clientHeight&&/(auto|scroll)/.test(getComputedStyle(scroll).overflowY)))scroll=scroll.parentElement;

  const start=()=>{
    const bounds=container.getBoundingClientRect();
    rows=[...container.querySelectorAll<HTMLElement>(':scope > [data-sort-id]')].map(element=>{
      const r=element.getBoundingClientRect(),top=r.top-bounds.top+container.scrollTop;
      return {element,id:element.dataset.sortId!,top,bottom:top+r.height,middle:top+r.height/2};
    });
    source=rows.findIndex(entry=>entry.id===id);position=source;
    if(source<0)return false;
    const a=rows[source],after=rows[source+1],before=rows[source-1];
    travel=initial.height+Math.max(0,after?after.top-a.bottom:before?a.top-before.bottom:0);
    ghost=row.cloneNode(true) as HTMLElement;
    ghost.className='nv-sortable-item nv-sort-ghost nv-bar-gallery-ghost';
    ghost.removeAttribute('data-sort-id');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('inert','');
    ghost.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
    Object.assign(ghost.style,{position:'fixed',left:'0',top:'0',width:initial.width+'px',height:initial.height+'px',
      zIndex:'100005',margin:'0',pointerEvents:'none',transform:`translate3d(${initial.left}px,${y-grabY}px,0)`});
    document.body.append(ghost);document.body.classList.add('nv-is-sorting');container.classList.add('nv-gallery-preview-sorting');
    onDrag(id);
    return true;
  };

  const update=()=>{
    if(!ghost)return;
    const bounds=container.getBoundingClientRect();
    ghost.style.transform=`translate3d(${bounds.left+initial.left-originLeft}px,${y-grabY}px,0)`;
    if(x<bounds.left-45||x>bounds.right+45)return;
    const draggedMiddle=y-grabY+initial.height/2-bounds.top+container.scrollTop;
    const next=rows.reduce((n,entry,index)=>n+Number(index!==source&&draggedMiddle>entry.middle),0);
    if(position===next)return;
    position=next;
    rows.forEach(({element},index)=>{
      const shift=index===source
        ?next>source?rows[next].bottom-initial.height-rows[source].top:rows[next].top-rows[source].top
        :next>source&&index>source&&index<=next?-travel
        :next<source&&index>=next&&index<source?travel:0;
      element.style.setProperty('--nv-gallery-sort-y',shift+'px');
    });
  };
  const originLeft=container.getBoundingClientRect().left;
  const tick=()=>{
    if(ended||!ghost)return;
    if(scroll){
      const rect=scroll.getBoundingClientRect(),edge=48;
      if(x>=rect.left&&x<=rect.right&&y>=rect.top-24&&y<=rect.bottom+24){
        const speed=y<rect.top+edge?-Math.min(16,(rect.top+edge-y)*.34):y>rect.bottom-edge?Math.min(16,(y-rect.bottom+edge)*.34):0;
        if(speed)scroll.scrollTop+=speed;
      }
    }
    update();raf=requestAnimationFrame(tick);
  };
  const move=(e:PointerEvent)=>{
    if(e.pointerId!==pointer)return;
    e.preventDefault();e.stopPropagation();x=e.clientX;y=e.clientY;
    if(!ghost&&Math.hypot(x-startX,y-startY)>=4&&start())raf=requestAnimationFrame(tick);
  };
  const cleanup=()=>{
    if(ended)return;
    ended=true;cancelAnimationFrame(raf);ghost?.remove();
    if(ghost)document.body.classList.remove('nv-is-sorting');
    container.classList.remove('nv-gallery-preview-sorting');
    rows.forEach(({element})=>element.style.removeProperty('--nv-gallery-sort-y'));
    window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);
    window.removeEventListener('pointercancel',cancel,true);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',blur);
    onCleanup();
  };
  const finish=(commit:boolean)=>{
    if(ended)return;
    const target=commit&&position!==source?rows[position]?.id:undefined;
    cleanup();
    flushSync(()=>{onDrag(null);if(target)onDrop(target);});
    requestAnimationFrame(()=>[...container.querySelectorAll<HTMLElement>(':scope > [data-sort-id]')]
      .find(element=>element.dataset.sortId===id)?.querySelector<HTMLButtonElement>('.nv-sort-grip')?.focus({preventScroll:true}));
  };
  const up=(e:PointerEvent)=>{
    if(e.pointerId!==pointer)return;e.preventDefault();e.stopPropagation();x=e.clientX;y=e.clientY;update();finish(true);
  };
  const cancel=(e:PointerEvent)=>{if(e.pointerId===pointer)finish(false);};
  const blur=()=>finish(false);
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false);}};
  window.addEventListener('pointermove',move,{capture:true,passive:false});window.addEventListener('pointerup',up,true);
  window.addEventListener('pointercancel',cancel,true);window.addEventListener('keydown',key,true);window.addEventListener('blur',blur);
  return cleanup;
}

export function useGripSort(scope:string,order:string[],onMove:(from:string,to:string)=>void,mode?:'deferred'){
  const latest=useRef({order,onMove});latest.current={order,onMove};
  const dispose=useRef<(()=>void)|null>(null);
  const [drag,setDrag]=useState<string|null>(null);
  useEffect(()=>()=>dispose.current?.(),[]);
  function grip(id:string,label:string){
    return <button type="button" className="nv-sort-grip" aria-label={'Déplacer '+label} aria-pressed={drag===id}
      title="Glisser pour réordonner · Flèches du clavier pour déplacer · Échap pour annuler"
      onClick={e=>{e.preventDefault();e.stopPropagation();}}
      onKeyDown={e=>{
        const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:e.key==='ArrowRight'||e.key==='ArrowDown'?1:0;
        if(!delta)return;e.preventDefault();e.stopPropagation();const target=order[order.indexOf(id)+delta];
        if(target){const container=e.currentTarget.closest('[data-sort-scope]');onMove(id,target);
          requestAnimationFrame(()=>[...(container?.querySelectorAll<HTMLElement>('[data-sort-id]')??[])].find(item=>item.dataset.sortId===id)?.querySelector<HTMLButtonElement>('.nv-sort-grip')?.focus());
        }
      }}
      onPointerDown={event=>{
        if(event.button!==0||dispose.current)return;
        const handle=event.currentTarget,row=handle.closest<HTMLElement>('[data-sort-id]'),container=handle.closest<HTMLElement>('[data-sort-scope]');
        if(!row||!container||container.dataset.sortScope!==scope)return;
        event.preventDefault();event.stopPropagation();handle.focus();
        if(mode==='deferred'){
          dispose.current=startDeferredGripDrag(event,row,container,id,setDrag,target=>latest.current.onMove(id,target),()=>{dispose.current=null;});
          return;
        }
        const start={x:event.clientX,y:event.clientY},original=[...latest.current.order];
        let liveOrder=[...original],x=start.x,y=start.y,moved=false,ghost:HTMLElement|null=null,raf=0,disposed=false;
        const initial=row.getBoundingClientRect(),offset={x:start.x-initial.left,y:start.y-initial.top};
        const rows=()=>[...container.querySelectorAll<HTMLElement>(':scope>[data-sort-id]')];
        let scroll:HTMLElement|null=container;
        while(scroll&&!(scroll.scrollHeight>scroll.clientHeight&&/(auto|scroll)/.test(getComputedStyle(scroll).overflowY)))scroll=scroll.parentElement;
        const moveRows=(target:string)=>{
          const before=new Map(rows().map(item=>[item.dataset.sortId!,item.getBoundingClientRect().top]));
          liveOrder=reorderItems(liveOrder,id,target,value=>value);
          try{
            flushSync(()=>latest.current.onMove(id,target));
          }catch{
            latest.current.onMove(id,target);
          }
          if(disposed||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
          for(const item of rows()){
            item.getAnimations().forEach(animation=>animation.cancel());
            const old=before.get(item.dataset.sortId!),delta=old===undefined?0:old-item.getBoundingClientRect().top;
            if(Math.abs(delta)>1){
              item.animate(
                [{transform:`translateY(${delta}px)`},{transform:'translateY(0)'}],
                {duration:220,easing:'cubic-bezier(0.22, 1, 0.36, 1)'}
              );
            }
          }
        };
        const update=()=>{
          if(!moved)return;
          if(ghost)ghost.style.transform=`translate3d(${x-offset.x}px,${y-offset.y}px,0) scale(1.03)`;
          const bounds=container.getBoundingClientRect();if(x<bounds.left-45||x>bounds.right+45)return;
          const current=liveOrder.indexOf(id);let candidate=current;
          // Layout coordinates ignore the temporary FLIP animation transforms.
          for(const item of rows()){
            const index=liveOrder.indexOf(item.dataset.sortId!);if(index<0||index===current)continue;
            const middle=bounds.top+item.offsetTop-container.scrollTop+item.offsetHeight/2;
            if(index>current&&y>=middle)candidate=Math.max(candidate,index);
            if(index<current&&y<=middle)candidate=Math.min(candidate,index);
          }
          if(candidate!==current)moveRows(liveOrder[candidate]);
        };
        const pointerMove=(e:PointerEvent)=>{
          if(e.pointerId!==event.pointerId)return;e.preventDefault();e.stopPropagation();x=e.clientX;y=e.clientY;
          if(!moved&&Math.hypot(x-start.x,y-start.y)<4)return;
          if(!moved){
            moved=true;ghost=row.cloneNode(true) as HTMLElement;ghost.className='nv-sortable-item nv-sort-ghost';ghost.removeAttribute('data-sort-id');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('inert','');
            ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
            Object.assign(ghost.style,{
              position:'fixed',left:'0',top:'0',
              width:initial.width+'px',height:initial.height+'px',
              transform:`translate3d(${x-offset.x}px,${y-offset.y}px,0) scale(1.03)`,
              pointerEvents:'none',zIndex:'100005',margin:'0'
            });
            document.body.append(ghost);document.body.classList.add('nv-is-sorting');setDrag(id);
          }
          update();
        };
        const tick=()=>{
          if(disposed)return;
          if(moved&&scroll){const rect=scroll.getBoundingClientRect();const edge=45;
            if(x>=rect.left&&x<=rect.right){const speed=y<rect.top+edge?-Math.min(14,(rect.top+edge-y)*.3):y>rect.bottom-edge?Math.min(14,(y-rect.bottom+edge)*.3):0;
              if(speed){scroll.scrollTop+=speed;update();}}
          }
          raf=requestAnimationFrame(tick);
        };
        const cleanup=()=>{
          disposed=true;cancelAnimationFrame(raf);ghost?.remove();document.body.classList.remove('nv-is-sorting');
          window.removeEventListener('pointermove',pointerMove,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cancel,true);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',cancel);dispose.current=null;
        };
        const finish=(rollback=false)=>{
          if(disposed)return;cleanup();
          if(rollback){for(let index=0;index<original.length;index++){const value=original[index];if(liveOrder[index]!==value){latest.current.onMove(value,liveOrder[index]);liveOrder=reorderItems(liveOrder,value,liveOrder[index],v=>v);}}}
          setDrag(null);
          requestAnimationFrame(()=>rows().find(item=>item.dataset.sortId===id)?.querySelector<HTMLButtonElement>('.nv-sort-grip')?.focus());
        };
        const up=(e:PointerEvent)=>{if(e.pointerId===event.pointerId){e.preventDefault();e.stopPropagation();finish();}};
        const cancel=()=>finish(true);
        const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(true);}};
        dispose.current=cleanup;
        window.addEventListener('pointermove',pointerMove,{capture:true,passive:false});window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancel,true);window.addEventListener('keydown',key,true);window.addEventListener('blur',cancel);raf=requestAnimationFrame(tick);
      }}>
      <GripVertical size={14} aria-hidden="true"/>
    </button>;
  }
  return {grip,itemProps:(id:string)=>({'data-sort-id':id,className:'nv-sortable-item'+(drag===id?' is-dragging':'')})};
}
