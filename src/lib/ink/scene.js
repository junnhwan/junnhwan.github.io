import { pondPainting } from './pond.js';

export function inkScene(root, reduced) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','两尾锦鲤在水墨间游动，轻触水面泛起涟漪');
  root.prepend(canvas);
  const c = canvas.getContext('2d');
  const {PI,cos,sin,pow,abs,min,max} = Math, tau=2*PI;
  let seed = 27641;
  const rnd = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const mix = (a,b,t) => a + (b-a)*t;
  const noise = new Float32Array(65536).map(rnd);
  function wash(x,y) {
    let a=x|0, b=y|0, u=x-a,v=y-b;
    const p=(i,j)=>noise[(i&255)+(j&255)*256];
    return mix(mix(p(a,b),p(a+1,b),u),mix(p(a,b+1),p(a+1,b+1),u),v);
  }
  // The pigments pool at the edges of the markings. Keep their grain attached to each scale.
  function paint(black) {
    const sheet=document.createElement('canvas');
    sheet.width=900; sheet.height=400;
    const g=sheet.getContext('2d',{willReadFrequently:true});
    g.scale(2,2); g.translate(24,100);
    g.lineCap='round';
    function line(color,width,x,y,...points){
      g.beginPath();g.moveTo(x,y);
      if(points.length===6) g.bezierCurveTo(...points);
      else g.quadraticCurveTo(...points);
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function dot(color,x,y,rx,ry=rx,rotation=0) {
      g.beginPath();g.ellipse(x,y,rx,ry,rotation,0,tau);g.fillStyle=color;g.fill();
    }
    const ink=black?'#202e30':'#986447';
    const gold='#e3ad52',white='#fffbed',dark='#111a1b';
    // Draw paired webs ray by ray, including split distal filaments.
    for (const side of [-1,1]) {
      g.save();g.scale(1,side);
      for (const [x,y,reach,lift] of [[59,24,94,44],[161,18,62,27]]) {
        for (let i=0;i<118;i++) {
          const s=i/117;
          const ex=x+reach*(.38+.62*s+.06*cos(s*7))+rnd()*4;
          const ey=y+lift*(.93-.82*pow(s,2)+.12*sin(PI*s))+rnd()*2;
          const op=(i%7===0?.48:.075)+rnd()*.086;
          g.globalAlpha=op;
          line(i%5===1?white:i<17?ink:'#617472',rnd()*1.2+.43,x+14*s,y-4,
            x-3+17*s,y+lift*(.68-.62*s),ex-25,ey+15*(1-s),ex,ey);
        }
        g.globalAlpha=1;
      }
      for(let i=0;i<149;i++) {
        const s=i/148;
        const ex=312+92*pow(s,.89)+6*sin(s*10)+rnd()*6;
        const ey=2+45*sin(s*2.45)+5*sin(7*s)+side*5*s+rnd()*4;
        g.globalAlpha=(i%8===0?.42:.068)+rnd()*.085;
        line(i%4===2?white:i>123||i<14?ink:'#728480',rnd()*1.4+.32,246,1+9*s,
          302,1+16*s,ex-45,ey+18*s,ex,ey);
      }
      g.globalAlpha=1;g.restore();
    }
    const body = new Path2D('M0 0 C-1 -16 28 -28 51 -32 C109 -47 158 -30 208 -19 Q246 -8 270 -11 Q286 -2 270 11 Q246 8 208 19 C158 30 109 47 51 32 C28 28 -1 16 0 0Z');
    const base=g.createLinearGradient(0,-38,0,38);
    ['#7d8880','#ddd9c6','#fffae9','#f0e7ce','#acac92'].forEach((v,i)=>base.addColorStop(i/4,v));
    g.fillStyle=base;g.fill(body);g.save();g.clip(body);
    const pigment=g.getImageData(44,119,552,162);
    const {data}=pigment;
    for(let j=0;j<162;j++){
      for(let i=0;i<552;i++){
        const k=(j*552+i)*4;
        if(!data[k+3]) continue;
        const x=i*.5-2,y=j*.5-40.5;
        const q=wash(i*.017+13,j*.017);
        const a=wash(i*.063,j*.063),b=wash(i*.22,j*.22);
        const n=(q-.5)*1.15+(a-.5)*.5+(b-.5)*.23+(rnd()-.5)*.1;
        const blob=(cx,cy,rx,ry)=>1-((x-cx)/rx)**2-((y-cy)/ry)**2;
        const r=black ? max(blob(37,-5,16,16),blob(175,-9,18,19)) :
          max(blob(34,0,26,23),blob(76,-19,24,26),blob(102,10,29,24),
            blob(140,-22,19,21),blob(176,-3,25,28),blob(230,6,22,15));
        const m=black?max(blob(20,18,28,19),blob(71,0,38,48),blob(107,-8,40,27),
          blob(158,16,32,33),blob(190,-14,36,24),blob(243,0,39,18)):
          max(blob(65,23,9,7),blob(134,13,12,16),blob(159,-10,10,8),blob(204,-8,8,9),blob(252,4,5,4));
        const isRed=r+n>0&&(!black||x<54||m+n<-.12);
        const density=isRed?r+n:m+n;
        const pool=1-min(1,abs(density)*5);
        const light=28*n+9*(a-.5)+12*(b-.5)+11*(rnd()-.5)-34*pool;
        const color=isRed?[224,68,30]:[34,47,48];
        const strength=max(0,min(1,1+density*4));
        for(let z=0;z<3;z++) data[k+z]=mix(data[k+z],color[z],strength)+light;
      }
    }
    g.putImageData(pigment,44,119);
    for(let col=0;col<26;col++){
      for(let row=-6;row<=6;row++) {
        const x=62+col*7.7+(col%2)*.3+abs(row)*1.7,y=(row+col%2*.5)*(8.4-col*.16);
        g.globalAlpha=rnd()*.24;
        line(rnd()>.26?white:dark,rnd()*.8+.32,x,y-4,x+9.5,y,x,y+4);
      }
    }
    for(let i=0;i<920;i++){
      g.globalAlpha=.1+rnd()*.54;
      dot(i%9===0?gold:i%3?white:ink,10+rnd()*275,rnd()*72-36,.16+rnd()**4*1.28);
    }
    for(let i=0;i<48;i++) {
      const y=(rnd()-.5)*8;
      g.globalAlpha=.1+rnd()*.24;
      line(i%3?white:ink,rnd()*.86,78+rnd()*32,y,118,y-3,142,y+2,150+rnd()*75,y*.32);
    }
    g.globalAlpha=1;g.restore();
    for(const side of [-1,1]){
      g.save();g.scale(1,side);
      line('#1c2e2c66',.95,43,8,64,22,53,31);
      line('#fffae9a0',1,45,10,66,21,55,31);
      line('#30302e99',.74,6,12,1,19,7,32,21,39);
      line('#4047469f',.55,3,9,-6,21,-3,29);
      dot('#33291b',24,23,4.9,3.6,.32);dot(gold,23.7,23,4,2.6,.32);
      dot(dark,23,23,3,2.3,.32);dot(white,22,22,.95);
      dot('#352d2d88',11,8,1.4,.72,-.6);
      line('#653b2c99',.8,1,0,1,7,7,11);
      g.restore();
    }
    // Lightly fray the outer edge of each brush stroke.
    const field=g.getImageData(0,0,900,400),src=field.data.slice();
    for(let j=3;j<397;j++)for(let i=3;i<897;i++){
      const k=(j*900+i)*4;
      const offset=Math.round((rnd()-.5)*2.2)+Math.round((rnd()-.5)*2)*900;
      if(!src[k+3]&&!src[k+3+4*offset])continue;
      for(let l=0;l<4;l++) field.data[k+l]=mix(src[k+l],src[k+4*offset+l],.46);
    }
    g.putImageData(field,0,0);
    return sheet;
  }
  const fish=inkScene.textures??=[paint(false),paint(true)];
  const warp=document.createElement('canvas');warp.width=900;warp.height=600;
  const pen=warp.getContext('2d');
  let W,H,dpr,t=0,last=0,raf=0,progress=0,visible=true,ended=false,dark=false;
  const title=root.querySelector('.lead'), cue=root.querySelector('.descend');
  const waves=[],pointer={x:-900,y:-900,at:-10};
  const smooth=(a,b,x)=>{const k=max(0,min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
  const pond=pondPainting();
  let span=0,dock=0,topbar=0,covered=false;
  function geometry(){
    const small=W/H<=1;
    const p=progress, close=smooth(0,1,p), disappear=smooth(.01,.42,p);
    const R=(dock-topbar)*.335;
    const mid=H*.509-.5*p*span+.5*topbar*close;
    const rx=mix(W*(small?(W<470?.458:.419):.32),R*.66,close);
    const ry=mix(H*(small?.259:.262),R*.66,close);
    const length=small?min(W*.59,H*.325):min(W*.313,H*.469,536);
    const angle=(small?1.94:3.26)+orbit[0].phase+close*3.29;
    return {small,p,close,mid,rx,ry,R,disappear,angle,unit:mix(length,R*1.48,close)};
  }
  function ripple(x,y,age,weight=1) {
    waves.push({x,y,start:t-age,weight});
    if(waves.length>4) waves.shift();
  }
  const orbit=[{phase:0,bend:0,impulse:0},{phase:0,bend:0,impulse:0}];
  function koi(index,dt,state){
    const {small,rx,ry,mid,close}=state;
    const actor=orbit[index];
    const unit=state.unit*(index?.82+.16*close:1);
    const scale=unit/408;
    const a=state.angle+index*PI+(actor.phase-orbit[0].phase);
    let x=W*.5+rx*cos(a),y=mid+ry*sin(a);
    const heading=Math.atan2(ry*cos(a),-rx*sin(a));
    const dist=Math.hypot(pointer.x-x,pointer.y-y);
    const tap=(1-close)*max(0,1-(t-pointer.at)/3)*max(0,1-dist/(unit*1.45));
    const bearing=Math.atan2(pointer.y-y,pointer.x-x)-heading;
    actor.bend=mix(actor.bend,.43*tap*sin(bearing),min(1,dt*2));
    actor.impulse=mix(actor.impulse,tap,min(1,dt*3));
    // Briefly lean into a disturbance without abandoning the open space around the title.
    actor.pullX=mix(actor.pullX||0,(pointer.x-x)*tap*.44,min(1,dt*2.6));
    actor.pullY=mix(actor.pullY||0,(pointer.y-y)*tap*.44,min(1,dt*2.6));
    x+=actor.pullX*(1-close);y+=actor.pullY*(1-close);
    const pace=.96+.21*sin(.84*t+index)+actor.impulse*1.8;
    actor.phase+=dt*pace*(small?.109:.076);
    if(index)actor.phase=mix(actor.phase,orbit[0].phase,dt*.5);
    const beat=t*1.68+close*6.4+actor.phase*5+index*2.3;
    let tail=a;
    for(let n=0;n<40;n++)tail-=unit/40/Math.hypot(rx*sin(tail),ry*cos(tail));
    const dx=rx*(cos(tail)-cos(a)),dy=ry*(sin(tail)-sin(a));
    const angle=Math.atan2(dy,dx)+actor.bend*.52;
    const bow=min(.254,.32*Math.sqrt(max(0,1-Math.hypot(dx,dy)/unit)));
    const foreshorten=Math.hypot(dx,dy)/unit;
    pen.clearRect(0,0,900,600);
    // Consecutive columns often share one rounded displacement. Paint each run once.
    let from=0,previous=0;
    for(let i=0;i<900;i++){
      const f=(i-48)/816;
      const wave=sin(beat-5.4*f)*pow(max(0,f),1.5)*(.083+actor.impulse*.039);
      const arc=bow*sin(PI*f);
      const offset=100+Math.round(816*(wave+arc+.012*sin(beat-1.7*f)));
      if (offset===previous) continue;
      if (i>from) pen.drawImage(fish[index],from,0,i-from,400,from,previous,i-from,400);
      from=i;previous=offset;
    }
    pen.drawImage(fish[index],from,0,900-from,400,from,previous,900-from,400);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale*foreshorten,scale);
    const halo=c.createRadialGradient(139,100,10,139,100,167);
    halo.addColorStop(0,dark?'#bdd4cb45':'#41655a1c');
    halo.addColorStop(.5,dark?'#8aa29924':'#5e6e620d');
    halo.addColorStop(1,'transparent');
    c.save();c.scale(1,.62);
    c.fillStyle=halo;c.fillRect(-30,-80,340,360);c.restore();

    c.globalAlpha=.96;
    if(progress>.55)c.imageSmoothingQuality='high';
    c.drawImage(warp,-24,-150,450,300);
    c.restore();
    if(progress<.15 && !reduced.matches && dt && Math.floor(t/4.6+index*.5)!==Math.floor((t-dt)/4.6+index*.5))ripple(x,y,0,.48);
    if(!actor.init){
      ripple(x,y,index?1.74:1.14,.78);
      actor.init=true;
    }
  }
  function draw(dt){
    dark=document.documentElement.classList.contains('dark');
    const state=geometry();
    c.clearRect(0,0,W,H);c.save();
    pond.water(c,W,H,t,dark,state,pointer);
    koi(0,dt,state);koi(1,dt,state);
    pond.surface(c,W,H,t,dark,state);
    for(let i=waves.length-1;i>=0;i--){
      const {x,y,start,weight}=waves[i];
      const age=t-start;
      if(age>5){waves.splice(i,1);continue}
      for(let ring=0;ring<4;ring++){
        const f=(age-ring*.24)/4;
        if(f<=0||f>=1)continue;
        const r=(1-(1-f)**2)*min(W*.23,H*.29)*(.65+.35*weight);
        c.lineWidth=ring%2?.68:1.14;
        c.globalAlpha=(1-f)**1.7*(dark?.93:.72)*weight*(1-state.close);
        const grad=c.createLinearGradient(x-r,y-r,x+r,y+r);
        const shade=dark?'#b2c8bc':'#40635e';
        grad.addColorStop(0,shade);grad.addColorStop(.5,'transparent');grad.addColorStop(1,shade);
        c.strokeStyle=grad;
        c.beginPath();c.ellipse(x,y,r,r*.93,0,0,tau);c.stroke();
      }
    }
    c.restore();
  }
  let moved=false;
  function start(){
    if(!ended&&!raf&&!reduced.matches&&visible&&!covered&&!document.hidden) raf=requestAnimationFrame(frame);
  }
  function frame(now) {
    raf=0;
    const dt=last?min(.07,(now-last)/1000):0;
    if(!last||dt>=.028||moved){t+=dt;draw(dt);last=now;moved=false;}
    start();
  }
  function resize(){
    W=root.clientWidth;H=root.clientHeight;
    if(!W||!H)return;
    dpr=min(2,window.devicePixelRatio||1,Math.sqrt(4800000/(W*H)));
    topbar=document.getElementById('masthead').offsetHeight;
    dock=parseFloat(getComputedStyle(root.parentElement).marginBottom)+H;
    span=reduced.matches?H:Math.max(1,H-dock);
    if(reduced.matches)dock=topbar+140;
    canvas.width=W*dpr;canvas.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0);
    waves.length=0;for(const a of orbit)a.init=false;
    scroll(Math.min(1,Math.max(0,scrollY/span)));
    draw(0);start();
  }
  function pointerEvent(e){
    if(reduced.matches||progress>.35||e.target.closest('a,button'))return;
    if(e.type==='pointermove'&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
    const bounds=canvas.getBoundingClientRect();
    const x=e.clientX-bounds.left,y=e.clientY-bounds.top;
    if(e.type==='click')ripple(x,y,0,1.3);
    Object.assign(pointer,{x,y,at:t});
  }
  function scroll(f){
    covered=scrollY>=H-topbar;
    const p=progress=reduced.matches?0:f;
    const {disappear}=geometry();
    root.style.setProperty('--lift',smooth(0,.25,p));
    title.style.opacity=1-disappear;
    title.style.transform=`translateY(${-p*span*.51}px) scale(${1+.08*disappear})`;
    title.style.filter=disappear>0&&disappear<1?`blur(${disappear*4.2}px)`:'';
    cue.style.opacity=1-smooth(0,.11,p);
    cue.style.visibility=p>.12?'hidden':'visible';
    moved=true;start();
  }
  const observer=new ResizeObserver(resize);
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()});
  const theme=new MutationObserver(()=>draw(0));
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  observer.observe(root);view.observe(root);
  root.addEventListener('pointermove',pointerEvent);
  root.addEventListener('click',pointerEvent);
  document.addEventListener('visibilitychange',start);
  reduced.addEventListener('change',resize);
  resize();
  return {
    travel:()=>span,scroll,
    dispose(){
      ended=true;cancelAnimationFrame(raf);canvas.remove();observer.disconnect();view.disconnect();theme.disconnect();
      root.removeEventListener('pointermove',pointerEvent);root.removeEventListener('click',pointerEvent);
      document.removeEventListener('visibilitychange',start);
      reduced.removeEventListener('change',resize);
    }
  };
}
