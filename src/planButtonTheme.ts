import type {CSSProperties} from 'react';
import {PLAN_BUTTON_STATES,type BarStyle,type BarButtonColors} from './storage';
import './planButtonTheme.css';

const hex=/^#[0-9a-f]{6}$/i;
const valid=(value:string|undefined,fallback:string)=>value&&hex.test(value)?value:fallback;
const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
function mix(color:string,over:string,amount:number){
  const above=rgb(over);
  return '#'+rgb(color).map((c,i)=>Math.round(c*(1-amount)+above[i]*amount).toString(16).padStart(2,'0')).join('');
}
function luminance(color:string){
  return rgb(color).reduce((sum,c,i)=>{
    const v=c/255;
    return sum+(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
  },0);
}
function ratio(a:string,b:string){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const readable=(bg:string,preferred:string)=>ratio(bg,preferred)>=4.5?preferred:
  ratio(bg,'#111111')>=ratio(bg,'#ffffff')?'#111111':'#ffffff';

export function planButtonPalette(style:BarStyle,barButton?:BarButtonColors){
  const base={
    background:valid(barButton?.background,style.button),
    ink:valid(barButton?.ink,style.icon),
    outline:valid(barButton?.outline,style.buttonOutline),
  };
  const n=style.planButtonColors?.normal;
  const normal={
    background:valid(n?.background,base.background),
    ink:valid(n?.ink,base.ink),
    outline:valid(n?.outline,base.outline),
  };
  return Object.fromEntries(PLAN_BUTTON_STATES.map(state=>{
    const over=state==='hover'?'#ffffff':'#000000';
    const color=style.planButtonColors?.[state];
    const background=state==='normal'?normal.background:valid(color?.background,mix(normal.background,over,state==='hover'?.16:.20));
    return [state,{background,outline:valid(color?.outline,normal.outline),ink:readable(background,valid(color?.ink,normal.ink))}];
  })) as Record<typeof PLAN_BUTTON_STATES[number],Required<BarButtonColors>>;
}

export function planButtonVars(style:BarStyle,barButton?:BarButtonColors):CSSProperties{
  const palette=planButtonPalette(style,barButton);
  return Object.fromEntries(PLAN_BUTTON_STATES.flatMap(state=>Object.entries(palette[state]).map(([key,color])=>['--nv-plan-'+state+'-'+key,color]))) as CSSProperties;
}
