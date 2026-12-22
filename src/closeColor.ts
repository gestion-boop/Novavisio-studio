/** Shared close-button palette, independent of Studio UI chrome. */
const HEX = /^#[0-9a-f]{6}$/i;
const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, to: number, k: number) => '#' + channels(hex).map(v => Math.round(v + (to - v) * k).toString(16).padStart(2, '0')).join('');
/** WCAG relative luminance, calculated in linear sRGB rather than perceived brightness. */
export const closeLuminance = (hex: string): number => {
  const [r,g,b] = channels(hex).map(v => { const s=v/255; return s<=.04045?s/12.92:((s+.055)/1.055)**2.4; });
  return .2126*r + .7152*g + .0722*b;
};
export const closeContrast = (a: string,b: string): number => {
  const values = [closeLuminance(a),closeLuminance(b)].sort((a,b)=>a-b);
  return (values[1]+.05)/(values[0]+.05);
};
function contrastInk(color:string, preferred?:string):string {
  // Respect an explicitly chosen project ink whenever it meets the contrast target.
  if(preferred && HEX.test(preferred) && closeContrast(color,preferred)>=4.5)return preferred;
  if(closeContrast(color,'#111111')>=4.5)return '#111111';
  return closeContrast(color,'#ffffff')>=4.5?'#ffffff':'#000000';
}
export function closePalette(color?:string,ink?:string):Record<string,string> {
  if(!color || !HEX.test(color))return {};
  const hover = mix(color,255,.28);
  const pressed = mix(color,0,.14);
  return {
    '--nv-close-bg':color, '--nv-close-border':mix(color,0,.35), '--nv-close-ink':contrastInk(color,ink),
    '--nv-close-hover':hover, '--nv-close-hover-ink':contrastInk(hover,ink),
    '--nv-close-pressed':pressed, '--nv-close-pressed-ink':contrastInk(pressed,ink),
  };
}
const PROPS = ['--nv-close-bg','--nv-close-border','--nv-close-ink','--nv-close-hover','--nv-close-hover-ink','--nv-close-pressed','--nv-close-pressed-ink'];
export function applyCloseColor(color?: string, ink?: string): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const palette=closePalette(color,ink);
  if (!Object.keys(palette).length) {
    delete root.dataset.closeColor;
    PROPS.forEach(v=>root.style.removeProperty(v));
    return;
  }
  root.dataset.closeColor='1';
  for(const [key,value] of Object.entries(palette))root.style.setProperty(key,value);
}
