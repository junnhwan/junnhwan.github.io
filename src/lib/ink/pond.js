// Watercolour study. Only dry pigment is cached. Wind, reflections and scroll are composited live.
export function pondPainting(){
  const {sin,cos,PI,sqrt,atan2,abs,min,max}=Math, TAU=PI*2;
  let seed=1705;
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const field=Float32Array.from({length:65536},rnd);
  const lerp=(a,b,v)=>a+(b-a)*v;
  const fade=(a,b,v)=>{const x=min(1,max(0,(v-a)/(b-a)));return x*x*(3-2*x)};
  const at=(x,y)=>field[((y&255)<<8)+(x&255)];
  function grain(x,y){
    let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    return lerp(lerp(at(a,b),at(a+1,b),u),lerp(at(a,b+1),at(a+1,b+1),u),v);
  }
  function fbm(x,y){
    return grain(x,y)*.5+grain(x*3,y*3)*.28+grain(x*8,y*8)*.14+grain(x*22,y*22)*.08;
  }
  function sheet(w,h=w){
    let e=document.createElement('canvas');
    e.width=w;e.height=h;
    return e.getContext('2d');
  }
  function dot(g,x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
  }
  function damp(g,x,y,rx,ry,col){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,.03,0,0,1);
    grad.addColorStop(0,col);grad.addColorStop(1,'transparent');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function leaf(k) {
    const g=sheet(480);
    const pic=g.createImageData(480,480);
    const o=pic.data;
    const number=22+k*2;
    function edge(a){return 201+6*sin(a*3+k)+8*sin(5*a+4*k)+4*sin(a*11+2)+4*cos(a*number)+1.4*sin(a*48+k)}
    const hues=[[61,101,88],[113,132,96],[58,99,97]][k];
    for(let y=0;y<480;y++) for(let x=0;x<480;x++){
      const dx=x-240,dy=y-240;
      const r=sqrt(dx*dx+dy*dy);
      if(r>232)continue;
      const a=atan2(dy,dx),f=r/208;
      const s=fbm(x*.019+k*7,y*.019);
      const d=edge(a)-r+17*(s-.5)+2*rnd();
      const slit=(abs(a+.12*sin(r*.015))-(k===0?.105:.177))*r+5*(s-.5);
      if(d<0||slit<0)continue;
      const q=fbm(x*.006+56,y*.006+k*8);
      const shade=72*(q-.51)+36*(s-.5)+rnd()*14-8+10*sin(a*number+.2*f)+29*(1-f)+45*max(0,1-f*6);
      const rim=min(1,d*.23,slit*.29);
      const tone=shade-64*(1-rim);
      const i=(y*480+x)*4;
      o[i]=hues[0]+tone+23*(q-.5);
      o[i+1]=hues[1]+tone;
      o[i+2]=hues[2]+tone+23*(s-.5);
      o[i+3]=186+70*(q-.5)+46*(s-.5)+29*(1-rim)+rnd()*10;
    }
    g.putImageData(pic,0,0);g.translate(240,240);
    // Main veins fork on both sides, losing moisture near the edge.
    g.globalCompositeOperation='source-atop';
    for(let j=1;j<number;j++){
      const a=j*TAU/number+(rnd()-.5)*.13,extent=edge(a);
      const curve=(rnd()-.5)*38;
      g.save();g.rotate(a);
      g.strokeStyle='#edebbef0';g.globalAlpha=.41;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(extent*.65,curve,extent,0);g.lineWidth=1.45;g.stroke();
      for(let v=0;v<22;v++){
        const s=(v+rnd())/24,t=s*(1-s)*curve*2;
        g.globalAlpha=.09+rnd()*.18;g.strokeStyle=v%3?'#eae8c9':'#183c39';g.lineWidth=.4+rnd()*.63;
        g.beginPath();g.moveTo(extent*s,t);g.quadraticCurveTo(extent*s+19,t+2,extent*s+20+rnd()*22,t+s*32*(v%2?1:-1));g.stroke();
      }
      g.restore();
    }
    for(let i=0;i<5800;i++)dot(g,430*rnd()-215,430*rnd()-215,rnd()**5*2+.36,i%3?'#f3e6b440':'#182a3266');
    g.globalCompositeOperation='source-over';
    dot(g,0,0,8,'#d1be898c');
    for(let i=0;i<46;i++){
      const a=rnd()*TAU,r=rnd()*17;
      dot(g,cos(a)*r,sin(a)*r,rnd()+.65,'#edf2c08a');
    }
    for(const [x,y,r] of [[-94,-60,10],[-85,-74,3.7],[36,97,6],[-118,-58,3],[28,86,2]]){
      damp(g,x+3,y+3,r*1.43,r*1.57,'#193837cf');
      let wet=g.createLinearGradient(x,y-r,x,y+r);
      wet.addColorStop(0,'#193839a2');wet.addColorStop(.5,'#86a5a5a4');wet.addColorStop(1,'#ffffeced');
      dot(g,x,y,r,wet);dot(g,x-r*.3,y-r*.42,r*.29,'#fffff9dc');
    }
    return g.canvas;
  }
  function blossom() {
    const g=sheet(400);g.translate(200,200);
    for(let level=0;level<4;level++){
      const n=10-level;
      for(let i=0;i<n;i++){
        g.save();g.rotate(TAU*(i/n+.047*level)+.13*rnd());
        const len=180-30*level-23*rnd(),bend=(rnd()-.5)*75,w=len*(.36+rnd()*.14);
        g.beginPath();g.moveTo(0,11);
        g.bezierCurveTo(-w,-len*.17,-w*.5+bend*.5,-len*.75,bend,-len);
        g.bezierCurveTo(w*.64+bend*.6,-len*.69,w,-len*.29,0,11);
        const grad=g.createLinearGradient(0,0,bend,-len);
        grad.addColorStop(0,'#d59162');grad.addColorStop(.32,'#fff1df');grad.addColorStop(.72,level%2?'#fff6ee':'#f7dcd1');grad.addColorStop(1,'#cb736a');
        g.fillStyle=grad;g.strokeStyle='#a1595150';g.lineWidth=1.4;g.fill();g.stroke();g.clip();
        for(let j=0;j<90;j++){
          const t=rnd()-.5;
          g.strokeStyle=j%3?'#fffcf44b':'#a358541f';g.lineWidth=rnd()+.3;
          g.beginPath();g.moveTo(0,0);g.bezierCurveTo(t*w*1.6,-len*.42,bend*.64+w*t,-len*.66,bend+(rnd()-.5)*12,-len);g.stroke();
        }
        g.restore();
      }
    }
    for(let i=0;i<275;i++){
      const a=rnd()*TAU,r=15+rnd()*30;
      dot(g,cos(a)*r,sin(a)*r,1+rnd()*3,i%3?'#dda14e':'#925f3b');
    }
    dot(g,0,0,20,'#ebce73');
    for(let i=0;i<17;i++)dot(g,cos(i*2)*sqrt(i)*4,sin(i*2)*sqrt(i)*4,1.7,'#976738');
    return g.canvas;
  }
  // Each brush travels with a fish and tapers into scattered bristles.
  function brush(red){
    const g=sheet(600);g.translate(300,300);
    for(let i=0;i<164;i++){
      const start=.29+rnd()*.21,stop=PI*(.49+rnd()*.41),v=rnd()-.5;
      const ink=red?'#b34023':'#223d3c';g.globalAlpha=.07+rnd()*.2;
      g.strokeStyle=i%7?ink:'#99815a';g.lineWidth=.27+rnd()*1.9;
      g.beginPath();
      for(let n=0;n<140;n++){
        const f=n/139,a=-(start+f*stop);
        const rad=248+v*(57-48*f)+6*f+3*sin(a*5)+5*sin(a*3)+rnd()*1.5;
        if(f>.52&&rnd()<.02)g.moveTo(rad*cos(a),rad*sin(a));
        else g.lineTo(rad*cos(a),rad*sin(a));
      }
      g.stroke();
    }
    for(let i=0;i<116;i++){
      const a=-(.32+rnd()*2.74),r=253+(rnd()-.5)*77;
      dot(g,r*cos(a),r*sin(a),rnd()**5*4.4+.66,i%3?(red?'#b34023':'#223d3c'):'#a37036');
    }
    return g.canvas;
  }
  function ground(){
    const g=sheet(770,530);
    const pic=g.createImageData(770,530),o=pic.data;
    for(let y=0;y<530;y++)for(let x=0;x<770;x++){
      const a=x/770-.5,b=y/530-.5;
      const q=fbm(x*.008,y*.007),s=fbm(.024*x,.031*y);
      const dist=(a*a+b*b+a*b*.85);
      const n=120*(dist*.63+.78*(q-.47)+.46*(s-.5));
      const i=(y*770+x)*4;
      o[i]=79+109*q;o[i+1]=128+72*q;o[i+2]=118+68*q;
      o[i+3]=max(0,n)*fade(.042,.27,dist);
    }
    g.putImageData(pic,0,0);
    return g.canvas;
  }
  const assets=pondPainting.atlas??= {base:ground(),pad:[leaf(0),leaf(1),leaf(2)],flower:blossom(),ring:[brush(true),brush(false)]};
  const dust=Array.from({length:223},()=>[rnd(),rnd(),rnd(),rnd()]);
  let ox=0,oy=0;
  function water(g,w,h,t,dark,state,point){
    const {p,mid,R,rx,ry}=state;
    ox=lerp(ox,(point.x<0?0:point.x/w-.5),.055);
    oy=lerp(oy,(point.y<0?0:point.y/h-.5),.055);
    g.save();
    const alpha=1-fade(.03,.72,p);
    if(alpha>0){
      g.globalAlpha=alpha*(dark?.36:.84);
      g.drawImage(assets.base,-w*.04+ox*8,h*(-.04-.32*p)+oy*7,w*1.08,h*1.08);
      g.globalAlpha=alpha;
      damp(g,w*.04,h*.28,w*.37,h*.46,dark?'#37686245':'#92b9ae32');
      damp(g,w*.94,h*.81,w*.4,h*.48,dark?'#41787c47':'#80afa63c');
      for(const [u,v,s,q] of dust){
        if(v*h-h*p*.39<86||abs(u-.5)<.25&&abs(v-.5)<.2)continue;
        const x=u*w+9*sin(t*.15+7*q),y=v*h+8*cos(t*.18+23*u)-h*p*.39;
        const glow=.5+.5*cos(q*78+t*.78);
        g.globalAlpha=alpha*(.13+glow*.42);
        if(dark&&q<.18)damp(g,x,y,s*13,s*13,'#ecc97980');
        dot(g,x,y,(.45+1.7*s**5)*(dark?.93:1),q<.24?'#c89543':dark?'#a7c7b9':'#647e76');
      }
    }
    if(p>.13){
      const reveal=fade(.13,.75,p);
      const align=fade(.24,.92,p);
      g.translate(w/2,mid);
      g.scale(lerp(rx,R,align)/250,lerp(ry,R,align)/250);
      g.globalAlpha=reveal*(dark?.88:.71);
      for(let i=0;i<2;i++){
        g.save();
        g.rotate(state.angle+i*PI+.4*align);
        if(dark)g.filter=i?'invert(1) sepia(.33)':'brightness(1.54)';
        g.drawImage(assets.ring[i],-300,-300);
        g.restore();
      }
    }
    g.restore();
  }
  function surface(g,w,h,t,dark,state){
    const {p,small}=state;
    const alpha=1-fade(0,.54,p);
    if(alpha===0)return;
    const scale=small?min(w*.16,h*.112):min(w*.102,h*.149);
    function plant(k,x,y,r,a,opacity){
      g.save();
      const top=y<.5;
      const py=top?Math.max(81+scale*r*.85,y*h):y*h;
      g.translate(x*w+ox*scale*.09+2*sin(t*.29+y)-(top?p*scale*1.68:0),py+oy*scale*.09+3*cos(t*.22+x)-p*h*(top?.065:.55));
      g.scale(scale*r,scale*r*.9);
      g.globalAlpha=alpha*opacity;
      damp(g,.03,.16,1.11,1.01,dark?'#051014e3':'#4867579a');
      g.rotate(a+.04*sin(t*.14+x*5));
      g.globalAlpha*=dark?(k===3?.82:.84):1;
      g.drawImage(k===3?assets.flower:assets.pad[k],-1.16,-1.16,2.32,2.32);
      g.restore();
    }
    plant(1,small?.026:.081,small?.116:.146,small?.5:.476,2.1,.43);
    plant(0,small?-.072:-.002,small?.176:.228,.94,.79,.83);
    plant(2,small?1.09:1.01,small?.842:.796,1.22,-2.44,.84);
    plant(1,small?.904:.914,small?.936:.947,.86,-.72,.71);
    plant(0,small?1.047:1.027,.993,.69,3.54,.9);
    plant(3,small?.899:.917,small?.874:.845,.52,.45,.97);
  }
  return {water,surface};
}
