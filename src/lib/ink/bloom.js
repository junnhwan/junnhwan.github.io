// A single irregular, feathered ink print. Expanding and lifting the same
// print gives nightfall and daybreak opposite directions at the same origin.
let inkPrint, turning=false;
function makePrint(){
  const n=700, half=n/2;
  const src=document.createElement('canvas');
  src.width=n;src.height=n;
  const ctx=src.getContext('2d'),img=ctx.createImageData(n,n);
  const a=new Float32Array(65536);
  let seed=98294;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<a.length;i++)a[i]=rand()-.5;
  function ease(s){return s*s*(3-2*s)}
  function noise(x,y){
    let i=x|0,j=y|0,m=(i+(j<<8))&65535;
    const f=ease(x-i),g=ease(y-j);
    return (1-g)*((1-f)*a[m]+f*a[(m+1)&65535])+g*((1-f)*a[(m+256)&65535]+f*a[(m+257)&65535]);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let r=Math.sqrt((x-half)**2+(y-half)**2);
    let alpha=1;
    if(r>151){
      const rim=267-r+100*noise(x/111,y/111)+50*noise(x/48,y/48)+22*noise(x/17,y/17)+10*noise(x/6,y/6)+6*noise(x/2,y/2);
      alpha=.29*ease(Math.min(1,Math.max(0,(rim+39+16*rand())/53)))+
            .71*ease(Math.min(1,Math.max(0,(rim+8+5*rand())/26)));
      alpha*=Math.min(1,Math.max(0,(346-r)/19));
    }
    img.data[(x+y*n)*4+3]=255*alpha;
  }
  ctx.putImageData(img,0,0);
  for(let i=0;i<540;i++){
    const angle=rand()*Math.PI*2,r=247+rand()*92;
    ctx.globalAlpha=.28+rand()*.69;ctx.beginPath();
    ctx.arc(half+r*Math.cos(angle),half+r*Math.sin(angle),.41+rand()**8*5,0,Math.PI*2);ctx.fill();
  }
  const image=new Image();
  image.src=src.toDataURL();
  return image;
}
if (document.startViewTransition) {
  (window.requestIdleCallback||window.setTimeout)(()=>{inkPrint??=makePrint()});
}
export async function turnPage(button){
  if(turning)return;
  const root=document.documentElement;
  const night=!root.classList.contains('dark');
  const rect=button.getBoundingClientRect();
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  button.closest('dialog')?.close();
  function apply(){
    root.classList.toggle('dark',night);
    try { localStorage.setItem('theme',night?'dark':'light') } catch {}
    const toggle=document.querySelector('#theme-toggle');
    toggle?.setAttribute('aria-label',night?'浅色模式':'深色模式');
    document.querySelector('meta[name=theme-color]').content=night?'#101c1d':'#f8f6ef';
    window.dispatchEvent(new CustomEvent('themechange',{detail:{isDark:night}}));
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(reduced.matches||!document.startViewTransition||!CSS.supports('mask-size','100px 100px')){apply();return}
  turning=true;
  try {
    inkPrint??=makePrint();
    await inkPrint.decode();
    // Start as a drop under the sun / moon and cover even the farthest corner.
    const reach=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    root.style.setProperty('--bloom','url("'+inkPrint.src+'")');
    root.dataset.flood=night?'fall':'lift';
    const transition=document.startViewTransition(apply);
    await transition.ready;
    const frames=[1,reach*4.42].map(d=>({
      maskSize: d+'px '+d+'px',
      maskPosition: (x-d*.5)+'px '+(y-d*.5)+'px'
    }));
    const effect=root.animate(night?frames:frames.reverse(),{
      pseudoElement:night?'::view-transition-new(root)':'::view-transition-old(root)',
      duration:night?1160:990,fill:'both',
      easing:night?'cubic-bezier(.42,.04,.27,1)':'cubic-bezier(.49,.07,.32,1)'
    });
    await transition.finished;
    effect.cancel();
  }catch{
    if(root.classList.contains('dark')!==night)apply();
  }finally{
    delete root.dataset.flood;root.style.removeProperty('--bloom');turning=false;
  }
}
