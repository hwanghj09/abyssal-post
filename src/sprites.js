/* Pixel miniatures for 심해 우편국.
   Sprites are inked once per pose into small transparent cels. All coordinates
   below are integer art pixels, nominally two display pixels at 720p. */
(() => {
  'use strict';
  const { PI, cos, sin, round, floor, ceil, abs, min, max, hypot } = Math;
  const TAU = 2 * PI;

  const [_, K, N, D, B, M, L, X, Y, G, T, I, W, P, V, R, F, O, A, J, Z, S, H, U] =
    Array.from({length:24}, (_,i)=>i);
  const palette = [
    '000000', '090f22','16213b','2b405e','496985','71a1a8','b3dad1','45fff5','009caa',
    '885041','cc8d57','eed6a7','fff2d6','fffffb','552039','a1233a','f83d34','ff7f47',
    'ffcc4e','fff8b2','fb5d7a','b75d36','4a353b','335776'
  ].map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));

  // Tiny integer rasterizer. Reflections allow paired limbs to share a rig.
  const stride = 160, rows = 128;
  const pixels = new Uint8Array(stride * rows);
  let ox=80, oy=64, side=1, left, top, right, bottom;
  function at(x,y,flip,paint) {
    const a=ox,b=oy;
    ox+=round(x)*side; oy+=round(y); side*=flip;
    paint();
    ox=a; oy=b; side*=flip;
  }
  function pair(paint) {
    at(0,0,-1,()=>paint(-1));
    paint(1);
  }
  function dot(x,y,c) {
    x=ox+round(x)*side; y=oy+round(y);
    if(x<1||y<1||x>=stride-1||y>=rows-1)return;
    pixels[x+y*stride]=c;
    left=min(x,left); top=min(y,top); right=max(x,right); bottom=max(y,bottom);
  }
  function box(x,y,w,h,c) {
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c);
  }
  function oval(x,y,w,h,c) {
    w=max(0,round(w)); h=max(0,round(h));
    for(let i=-h;i<=h;i++) {
      const r=floor((w+.36)*Math.sqrt(1-i*i/((h+.36)*(h+.36))));
      for(let j=-r;j<=r;j++)dot(x+j,y+i,c);
    }
  }
  function line(c,...xy) {
    for(let j=2;j<xy.length;j+=2) {
      const x=xy[j-2],y=xy[j-1],a=xy[j]-x,b=xy[j+1]-y;
      const n=max(1,ceil(abs(a)),ceil(abs(b)));
      for(let i=0;i<=n;i++)dot(x+a*i/n,y+b*i/n,c);
    }
  }
  function poly(c,...xy) {
    let y0=128,y1=-128;
    for(let j=0;j<xy.length;j+=2) {
      xy[j]=round(xy[j]); xy[j+1]=round(xy[j+1]);
      y0=min(y0,xy[j+1]); y1=max(y1,xy[j+1]);
    }
    const hits=[];
    for(let y=y0;y<y1;y++) {
      hits.length=0;
      for(let j=0,k=xy.length-2;j<xy.length;k=j,j+=2) {
        if((xy[j+1]>y)!==(xy[k+1]>y))
          hits.push(xy[j]+(y-xy[j+1])*(xy[k]-xy[j])/(xy[k+1]-xy[j+1]));
      }
      hits.sort((a,b)=>a-b);
      for(let j=1;j<hits.length;j+=2)
        for(let x=ceil(hits[j-1]);x<=hits[j];x++)dot(x,y,c);
    }
    line(c,...xy,xy[0],xy[1]);
  }
  function star(x,y,size,c,l) {
    line(c,x-size,y,x+size,y); line(c,x,y-size,x,y+size); dot(x,y,l);
  }
  function glow(x,y,r,wind=0) {
    oval(x,y,r+1,r+1,V);
    oval(x,y,r,r,F);
    oval(x,y,r-1,r-1,wind?J:O);
    if(wind) star(x,y,r+2,A,P);
    else dot(x,y,J);
  }
  function mail(x,y,size,c=I,ink=G) {
    const h=ceil(size*.67);
    box(x-size,y-h,2*size+1,2*h+1,ink);
    box(x-size+1,y-h+1,2*size-1,2*h-1,c);
    line(ink,x-size,y-h,x,y,x+size,y-h);
    dot(x,y,F);
  }

  // Lazily cache the trimmed frame and derive its contact flash on demand.
  const cels=new Map();
  function bake(key,paint) {
    left=stride; right=0; top=rows; bottom=0;
    pixels.fill(0);
    paint();
    left--; top--; right++; bottom++;
    const canvas=document.createElement('canvas');
    const w=canvas.width=right-left+1, h=canvas.height=bottom-top+1;
    const ctx=canvas.getContext('2d'), frame=ctx.createImageData(w,h);
    let j=0;
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++,j+=4) {
      const k=x+y*stride;
      const c=pixels[k] || (pixels[k-1]||pixels[k+1]||pixels[k+stride]||pixels[k-stride]?K:0);
      if(!c)continue;
      const rgb=palette[c];
      frame.data[j]=rgb[0]; frame.data[j+1]=rgb[1]; frame.data[j+2]=rgb[2]; frame.data[j+3]=255;
    }
    ctx.putImageData(frame,0,0);
    const cel={canvas,x:left-80,y:top-64};
    cels.set(key,cel);
    return cel;
  }
  function stamp(ctx,key,paint,hit) {
    const cel=cels.get(key)||bake(key,paint);
    if(hit && !cel.flash) {
      const canvas=cel.flash=document.createElement('canvas');
      canvas.width=cel.canvas.width; canvas.height=cel.canvas.height;
      const c=canvas.getContext('2d');
      c.drawImage(cel.canvas,0,0);
      c.globalCompositeOperation='source-atop';
      c.fillStyle='rgba(255,247,214,.84)';
      c.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.drawImage(hit?cel.flash:cel.canvas,cel.x,cel.y);
  }
  function footprint(ctx,r,height,t,driving) {
    ctx.fillStyle='rgba(2,9,27,.47)';
    ctx.beginPath(); ctx.ellipse(0,height,r,r*.32,0,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(180,253,238,.55)';
    ctx.lineWidth=.8;
    const a=sin(t*4)*.1, n=r*(driving?1.6:1.17)+a*5;
    ctx.beginPath();
    ctx.ellipse(0,height,n,n*.32,0,.16+a,1.65+a);
    ctx.moveTo(-n,height);
    ctx.ellipse(0,height,n,n*.32,0,PI,4.55+a);
    ctx.stroke();
  }

  // Courier. The scarf changes sides on a backpedal, independently of aim.
  function scarf(u,run,dash) {
    const l=dash?35:run?26:20;
    for(let j=0;j<2;j++) {
      const n=l-(j?0:6);
      for(let x=n;x>0;x--) {
        const q=x/n, wave=sin(x*.30-u)*(1+q*1.4);
        const y=round((j?0:1)+q*(j?-3:4)+(dash?-2:0)*q+wave*q);
        const h=j?3:2;
        box(-x,y,1,h+1,j?R:V);
        box(-x,y,1,h,j?F:R);
        if(j&&wave>0)dot(-x,y,O);
        if(x===n-4||x===n-6)box(-x,y,1,h,j?I:F);
      }
    }
  }
  function courier(u,run,dash,look,guard) {
    const step=run?round(2*sin(u)):0;
    pair(f=>{
      const x=dash?3-5*f:3+step;
      const lift=dash?2:step*f<0?1:0;
      poly(K,0,5,4,6,x+2,12-lift,x-2,12-lift,0,9);
      line(B,2,6,x+1,9-lift,x,10-lift);
      box(x-2,11-lift,5,3,N);
      box(x-2,11-lift,5,1,T);
      box(x-2+(f===1?1:-1),13-lift,5,1,D);
    });
    // Waxed jacket and over-shoulder strap.
    poly(N,-5,-1,5,-1,6,6,4,9,0,7,-6,9,-7,7);
    poly(I,-4,0,4,0,5,7,2,6,0,4,-6,7);
    poly(W,1,1,4,1,5,6,2,5);
    line(G,-4,0,2,6,5,6);
    line(T,-4,-1,2,5);
    box(-3,6,8,1,G); box(0,6,2,1,J);
    // Satchel, brass clasp and letter.
    box(-9,0,7,8,K); box(-8,0,6,7,G);
    box(-8,1,6,3,T); box(-5,3,2,2,A);
    line(I,-8,1,-4,1);
    dot(-7,6,T);
    box(-11,1,2,4,B); box(-11,1,2,1,L); box(-11,4,2,1,A);
    // Brass collar and red scarf.
    oval(-1,0,6,2,R); line(F,-7,-1,-3,1,3,1,6,-1);
    line(O,-6,0,-2,1,0,1);
    box(-7,0,2,3,F);
    // Helmet shell, lens, external side lock and lamp.
    oval(0,-8,9,8,N); oval(0,-8,8,7,T); oval(0,-9,8,6,I);
    oval(-1,-10,7,5,W); oval(-3,-12,3,2,P);
    line(T,-6,-4,-4,-3,1,-3); line(W,0,-15,4,-14,7,-11);
    box(-4,-15,2,2,I);
    line(F,-6,-13,-4,-15,-1,-15);
    const v=-7+look*2;
    oval(4,v,6,5,G); oval(4,v,6,4,A);
    oval(4,v,5,4,K); oval(4,v-1,4,2,U);
    line(M,0,v-2,2,v-3,4,v-3);
    line(guard?X:A,3,v,7,v);
    dot(6,v,P); dot(7,v-2,L); dot(1,v-1,P);
    line(B,3,v+3,6,v+3);
    oval(-6,-7,3,3,G); oval(-6,-7,2,2,T);
    line(W,-8,-8,-7,-9,-5,-9);
    box(-7,-8,3,3,N); dot(-6,-7,guard?X:A);
    box(6,v-6,3,3,G); box(7,v-6,3,2,guard?X:A); dot(9,v-6,P);
    if(guard) {
      line(X,-8,-11,-5,-15,0,-16,5,-15);
      star(8,v-5,2,X,P);
    }
  }
  function harpoon(a) {
    const c=cos(a), s=sin(a);
    const xy=(x,y)=>[x*c-y*s,x*s+y*c];
    function plate(color,...args) {
      const p=[];
      for(let j=0;j<args.length;j+=2)p.push(...xy(args[j],args[j+1]));
      poly(color,...p);
    }
    function rail(color,x1,y1,x2,y2) {line(color,...xy(x1,y1),...xy(x2,y2));}
    plate(K,3,-2,11,-2,11,2,3,2);
    plate(B,8,-2,16,-1,16,1,8,2);
    rail(W,8,-2,16,-1); rail(N,8,1,16,1);
    rail(T,11,0,17,0);
    plate(N,6,-2,10,-2,10,2,6,2);
    rail(O,10,-2,10,2); rail(A,7,-2,9,-2);
    plate(L,16,-2,21,0,16,2,17,0); rail(P,16,-2,21,0);
    rail(X,17,0,20,0);
    oval(...xy(4,0),2,2,G); oval(...xy(4,-1),2,1,I);
    rail(W,3,-2,5,-2);
  }
  function hero(ctx,p,t) {
    const a=p.angle||0, flip=cos(a)<0?-1:1;
    const dash=p.dash>0, run=hypot(p.vx,p.vy)>24, guard=p.guard>0;
    const f=floor(t*(run?19:10))%12, u=f*TAU/12;
    const look=round(sin(a)), bob=dash?1:run?round(abs(cos(u))):round(.6*sin(u));
    const wind=p.vx*flip < -48 ? -1:1;
    const aim=round(Math.atan2(sin(a),abs(cos(a)))*32/PI);
    const dir=aim*PI/32;
    ctx.save();
    ctx.translate(round(p.x),round(p.y)); ctx.scale(flip*2,2);
    ctx.imageSmoothingEnabled=false;
    footprint(ctx,10,13,t,run);
    ctx.translate(dash?2:0,bob);
    ctx.save(); ctx.translate(-4,0);ctx.scale(wind,1);
    stamp(ctx,'scarf'+[f,+run,+dash],()=>scarf(u,run,dash),p.hit>0);
    ctx.restore();
    function gun() {
      // Raise the stock for overhead shots so the harpoon clears the helmet.
      const offset=(p.fire>0?-2:0)+(aim<-7?3:0);
      ctx.save();
      ctx.translate(round(offset*cos(dir)),2+round(offset*sin(dir)));
      stamp(ctx,'gun'+aim,()=>harpoon(dir),p.hit>0);
      ctx.restore();
    }
    if(aim<-7)gun();
    stamp(ctx,'suit'+[run?f:0,+dash,look,+guard],()=>courier(u,run,dash,look,guard),p.hit>0);
    if(aim>=-7)gun();
    ctx.restore();
  }

  function skate(u,wind) {
    const w=round(4*sin(u));
    for(let i=0;i<15;i++) {
      const h=round(4*sin(i*.27-u)*(1-i/15));
      dot(i-18,h,N); dot(i-18,h+1,i%3?D:F);
    }
    for(const f of [-1,1]) {
      const y=f*(10-w/2), x=-9+f*w/2;
      poly(N,-6,0,x-2,y,x+2,y,5,f*5,8,0);
      poly(D,x-2,y,x+2,y,6,f*4,0,f*4);
      line(I,x,y,4,5*f,7,3*f);
      poly(R,x+1,y-f*2,x+4,y-f*2,2,f*4,-3,f*4);
      line(F,x+2,y-f*2,-2,f*5,1,f*4);line(O,x+2,y-f,-1,f*6);
      dot(x-1,y,O);dot(-4,f*3,T);
    }
    oval(1,0,7,4,K);
    poly(D,-6,0,0,-3,7,-2,10,0,5,3);
    line(B,-5,0,0,-3,6,-2); line(I,3,-3,7,-2,10,0);
    poly(N,-3,0,5,-1,7,0,3,2);
    glow(2,0,2); line(F,0,0,6,0); line(O,1,0,5,0); dot(4,0,J);
    if(wind)star(5,0,3,A,W);
    dot(-3,0,F);dot(-6,0,F);
  }
  function crab(u,wind) {
    pair(f=>{
      for(let i=0;i<3;i++) {
        const z=sin(u*f+i*2);
        const x=11-i*2+round(z),y=2+i*2;
        poly(N,4,0,x,y-1,x+2,y+6,x,y+4,6,y+1);
        line(B,6,y-1,x,y-1,x+2,y+3);
        dot(x,y,T); dot(x+2,y+5,F);
      }
      const lift=round(sin(u)*2)-wind*3;
      at(12,-4+lift,1,()=>{
        poly(V,-7,4,-3,1,0,5,-4,8);
        poly(R,-2,4,-2,-2,0,-5,0,0,4,-7,5,0,3,5,0,6);
        poly(F,0,4,2,0,4,-6,5,-1,3,4);
        poly(I,4,-7,4,-3,2,-1);
        line(O,5,-2,5,0,3,3);line(T,-2,1,-2,-3,0,-5);
        box(0,2,2,2,K);dot(1,2,A);
      });
    });
    poly(K,-9,3,-8,-6,-5,-9,4,-9,8,-5,9,4,2,8,-4,7);
    poly(D,-9,1,-8,-5,-5,-9,-2,-7,3,-7,5,-9,8,-5,9,0,0,-2);
    poly(N,-4,-6,3,-6,6,-2,-5,-2);
    pair(()=>{
      line(I,5,-9,8,-5,9,0);line(B,4,-6,6,-4,7,-2);
      line(R,5,-3,8,0,6,5);line(F,8,1,7,4);
      line(T,6,4,5,7); dot(5,-7,W);
      box(3,-5,2,2,G);dot(3,-5,I);
    });
    poly(V,-7,-2,0,-1,7,-2,3,4,-3,4);
    line(F,-6,-1,-1,1,1,1,6,-1);
    line(A,-4,0,-1,1,1,1,4,0);
    if(wind)star(0,1,4,A,P);
    line(D,-3,5,0,6,3,5);dot(0,-5,F);
  }
  function eye(u,wind) {
    const flap=round(3*cos(u));
    poly(V,-4,-2,-14,-7+flap,-12,0,-14,6+flap,-4,3);
    line(F,-7,-2,-14,-7+flap,-10,0,-14,6+flap,-6,3);
    line(O,-14,-7+flap,-13,-4+flap);
    for(let i=0;i<4;i++) {
      const x=i*4-8;
      poly(R,x,-3,x-2,-9+flap/2,x+5,-4);
      line(O,x-2,-9+flap/2,x+1,-5);
    }
    oval(0,0,10,8,K); oval(0,-1,9,7,N);
    poly(D,-9,-2,-6,-6,0,-8,6,-6,4,-2,-7,1);
    line(B,-8,-3,-5,-6,0,-7,4,-6);
    poly(R,-4,1,-6,10,2,6,7,5);
    line(F,-5,9,0,6,7,5);
    poly(K,3,2,10,4,13,1,12,6,6,8,0,7);
    for(let i=0;i<4;i++) {
      const x=5+i*2;
      line(I,x,4,x+1,2+(i%2)); dot(x,6,I);
    }
    oval(2,-1,5,5,K);oval(2,-1,4,4,S);
    glow(2,-1,3,wind);box(2,-2,1,3,K);dot(1,-3,W);
    const y=-8+flap/2;
    line(B,0,-6,2,-11,5,-13,10,-13,12,-11,12,y);
    line(I,4,-12,6,-13,9,-13);
    glow(12,y,wind?3:1,wind);
    line(T,-6,-2,-6,2,-4,4);dot(-8,0,F);
  }
  function jelly(u,wind) {
    const b=round(cos(u)*1.5);
    for(let j=-3;j<4;j++) {
      const x=j*3, len=14-abs(j)+round(2*sin(u+j));
      for(let i=len;i>=0;i--) {
        const a=x+round((1+i*.13)*sin(i*.49-u+j));
        dot(a,i,j%2?F:V); dot(a+1,i,j%2?R:O);
        if(i===len)dot(a,i,j%2?A:I);
      }
    }
    oval(0,-3,11+b,9-b,N);
    oval(0,-4,10+b,8-b,R);
    oval(-1,-6,8+b,6-b,F);
    line(O,-8-b,-5,-6,-9+b,-2,-11+b,2,-11+b);
    line(W,-7,-7+b,-5,-9+b,-3,-9+b); dot(-8,-5,I);
    for(let i=-2;i<=2;i++) {
      const x=i*(4+b*.5);
      oval(x,0,3,4,K); oval(x,-2,2,4,D);
      line(B,x-1,-4,x-1,-2);
      line(T,x-2,1,x,3,x+2,1);
      dot(x,1,A);
    }
    glow(0,-1,wind?4:3,wind);
    line(J,-2,-2,0,0,2,-2);
  }
  function eel(u,wind) {
    for(let i=19;i>=0;i--) {
      const x=-i+4, y=round(5*sin(i*.33-u)*i/19);
      const r=4-floor(i/6);
      if(i%3===0) {
        poly(R,x-1,y,x-3,y-r-4,x+2,y-r,x+2,y);
        line(F,x-3,y-r-4,x,y-r-2);
      }
      oval(x,y,r,r,K);
      oval(x,y-1,r-1,r-1,i%4===0?T:D);
      dot(x,y-r,B); dot(x,y+1,i%3?F:I);
    }
    const jaw=wind?3:round(1+sin(u));
    poly(N,2,0,12,3+jaw,15,2+jaw,11,5+jaw,5,5,2,3);
    line(T,4,4,11,5+jaw,15,2+jaw);
    poly(K,-1,0,2,-7,9,-5,16,0,9,1,4,3);
    poly(D,0,-1,2,-6,9,-4,13,-1,5,0);
    line(B,0,-2,2,-6,8,-5,12,-2);
    line(I,8,-5,13,-2,16,0);
    line(O,-6,-2,-4,0,2,1); glow(5,-1,2);
    line(F,3,-1,11,-1);line(A,5,-1,10,-1);dot(5,-2,J);
    for(let i=0;i<3;i++)line(I,8+i*2,1,9+i*2,2);
    if(wind)star(9,-1,4,A,W);
  }
  function moth(u,wind) {
    const fly=round(sin(u)*3);
    pair(()=>{
      const x=11+fly;
      poly(R,1,0,x,1,x-3,7,2,5,1,9);
      line(O,1,3,x,1,x-3,7); dot(x-4,4,A);
      poly(T,0,-2,x+1,-9+fly,x-1,0,1,4);
      poly(W,0,-2,x+1,-9+fly,x-4,-1);
      poly(I,x-4,-1,x+1,-9+fly,x-1,0);
      line(G,x+1,-9+fly,x-4,-1,2,-1);
      line(R,0,-3,2,-7,5,-8);dot(5,-8,F);
    });
    oval(0,0,3,5,K);
    glow(0,0,2,wind);
    dot(0,5,F);dot(0,7,O);
  }
  function shell(u,wind) {
    pair(()=>{
      poly(K,0,2,8,2,12,8,10,10,3,8);
      line(B,5,2,8,3,11,8,7,8);dot(9,7,F);
      line(G,4,5,4,10,7,11);
    });
    oval(-1,-1,11,10,K); oval(-2,-2,10,9,N);
    oval(-2,-3,9,8,D); oval(-2,-3,7,6,K);
    for(let i=0;i<14;i++) {
      const a=i*TAU/14+u/7;
      const x=-2+cos(a)*9, y=-3+sin(a)*8;
      line(i%2?B:T,x,y,x-cos(a)*2,y-sin(a)*2);
      if(i%2)dot(x,y,I);
    }
    oval(-2,-3,5,5,G);oval(-2,-3,4,4,N);
    glow(-2,-3,2,wind);
    poly(K,2,1,6,-7,10,-9,10,-3,15,-3,15,4,6,5);
    line(I,5,-5,10,-9,10,-4);
    box(6,-2,9,6,D);box(6,-2,9,1,M);box(7,0,8,1,F);
    box(12,-3,2,8,G);box(12,-3,2,2,I);
    if(wind)star(15,0,4,A,P);
  }

  // Giant carrier. A mobile coastal sorting office with tiled eaves.
  function hermit(u,wind,phase) {
    const lift=round(cos(u)*2);
    pair(f=>{
      for(let j=0;j<4;j++) {
        const d=round(3*cos(f*u+j*1.8)), x=35-j*4+d, y=5+j*4;
        at(x,y,1,()=>{
          poly(K,-20,2,-5,-3,1,-4,5,-1,8,12,4,7,-1,3,-20,7);
          poly(D,-15,0,0,-3,4,-1,7,10,-1,1);
          line(B,-10,-1,0,-3,4,-1,6,5);
          line(T,4,1,7,10);
          line(phase===3?A:F,0,2,5,7,7,12,1,8);
          oval(0,0,3,3,K); oval(0,0,2,2,G); dot(0,-1,I);
          box(-7,1,3,2,R); dot(-6,1,O);
        });
      }
    });
    oval(-2,-2,25,25,K); oval(-3,-3,24,24,G); oval(-3,-3,23,23,D);
    for(let j=0;j<22;j++) {
      const a=j*TAU/22;
      const x=-3+23*cos(a),y=-3+23*sin(a);
      line(j%2?B:U,x,y,x-10*cos(a),y-10*sin(a));
      line(j%2?T:I,x,y,x-3*cos(a),y-3*sin(a));
    }
    oval(-3,-4,20,20,N);
    oval(-3,-5,19,18,B);
    oval(-3,-3,19,17,D);
    // Sorting room and direction signs.
    at(-4,-21,1,()=>{
      box(-13,-6,27,15,K); box(-12,-6,25,13,S);
      box(-12,-4,25,8,V);
      for(let i=-2;i<3;i++) {
        box(i*5-1,-3,3,6,phase===3?J:O);
        box(i*5-1,-1,3,1,S);
        if(phase>1)box(i*5-1,1,3,2,A);
      }
      box(-14,4,29,2,G); box(-14,4,29,1,I);
      for(let i=-3;i<=3;i++)box(i*4,-5,1,10,T);
      for(let i=-3;i<=3;i++)box(i*4,4,1,5,R);
      box(-15,7,31,2,N);box(-15,7,31,1,T);
      poly(K,-19,-11,-12,-10,0,-15,11,-10,19,-11,14,-5,0,-4,-15,-5);
      poly(D,-18,-11,-13,-10,0,-15,13,-10,18,-11,14,-7,0,-6,-14,-7);
      for(let i=-6;i<=6;i++) {
        const x=i*3;
        line(B,x*.62,-13+abs(i)*.6,x,-7+floor((6-abs(i))/3));
        dot(x,-7+floor((6-abs(i))/3),I);
      }
      line(T,-19,-11,-12,-10,0,-15,12,-10,19,-11);
      dot(-19,-12,W);dot(19,-12,W);
      box(-4,-14,9,9,G);
      mail(0,-10,4,W,R);
      pair(()=>{
        box(15,-7,1,6,G); oval(15,-2,2,3,R); box(14,-4,3,5,F);
        box(15,-4,1,5,A);box(14,-6,3,1,K);box(14,2,3,1,K);dot(15,3,A);
      });
    });
    box(16,-37,2,32,K);box(16,-37,1,32,T);
    glow(16,-38,1,phase===3);
    const wave=round(2*cos(u));
    poly(R,18,-36,26,-34,33,-34+wave,30,-30+wave,32,-26+wave,25,-27,18,-28);
    line(F,18,-36,26,-34,33,-34+wave);
    line(O,18,-29,26,-28,31,-27+wave);mail(23,-31,3,I,R);
    if(phase>1) {
      for(let j=0;j<5;j++) {
        const x=-17+j*7, h=round(2*sin(j+u));
        poly(F,x-1,-24,x-3,-33,x,-30,x+1,-37+h,x+3,-27,x+2,-24);
        line(A,x,-25,x+1,-33+h,x+2,-26);
      }
    }
    // Faceplate with a mailbox slot and a hanging brass seal.
    poly(K,-21,11,-21,-1,-15,-10,13,-10,21,-3,21,10,13,19,3,23,-9,20);
    poly(D,-21,6,-20,-2,-15,-9,14,-9,20,-2,21,7,14,14,-14,14);
    poly(N,-16,3,-13,-7,13,-7,17,4,9,15,-8,15);
    pair(()=>{
      poly(G,12,5,16,0,19,-8,22,2,20,10,14,15,11,14);
      poly(I,15,4,19,-8,21,3,19,8,16,9);
      line(W,15,4,19,-8,20,-2);
      line(T,11,13,15,8,18,8,20,6);
      line(B,1,-6,13,-7,16,-3,16,2);
      for(let j=0;j<3;j++) {
        line(K,4+3*j,11,5+3*j,9,6+3*j,6);
        dot(5+j*3,9,O);
      }
      line(T,3,17,12,17,15,13);
      oval(14,-8,4,4,K);oval(14,-8,3,3,G);
      glow(14,-8,2,wind);
    });
    box(-13,-2,27,8,K);box(-12,-1,25,5,R);box(-11,0,23,3,F);
    box(-9,0,19,1,O);box(-8,1,17,1,phase===1?A:J);
    if(wind)star(0,1,6,A,P);
    poly(G,-5,14,0,10,5,14,5,19,0,23,-5,19);
    oval(0,16,4,4,T);oval(0,16,3,3,R);mail(0,16,2,W,R);
    // Claws articulate independently.
    pair(f=>at(32+wind*3,3+lift*f-wind*6,1,()=>{
      poly(K,-13,8,-8,0,5,0,6,10,-4,16,-13,14);
      line(R,-12,13,-1,10,3,5);line(T,-12,14,-2,12,4,8);
      poly(V,-8,9,-10,-2,-9,-13,-3,-19,-4,-9,0,-4,3,-10,5,-20,10,-13,13,-4,12,4,8,10,1,12);
      poly(R,-7,5,-9,-5,-8,-12,-4,-16,-5,-7,0,-1,3,-4,6,-14,6,-18,10,-10,12,-4,11,5,4,10,-3,9);
      poly(F,1,-1,5,-7,6,-16,10,-10,11,-2,7,4,-5,5);
      poly(I,5,-18,6,-20,11,-12,13,-5,12,-2,8,-9,5,-7);
      poly(T,-9,-6,-9,-13,-3,-19,-5,-10,-7,-10);
      line(W,6,-20,11,-12,13,-5);line(I,-9,-12,-4,-18);
      line(O,-7,-8,-8,-4,-6,2,-2,3,3,1,7,-7);
      line(phase>1?A:R,11,-4,7,4,3,6,-3,5);
      line(G,-5,8,3,9,8,6);
      oval(0,6,4,4,N);oval(0,6,3,3,T);oval(0,6,2,2,K);
      dot(0,5,I);
      if(phase>1)glow(0,6,2,wind);
      if(phase===3) {
        poly(I,11,-9,16,-12,13,-2);
        poly(T,12,-2,17,-6,13,3);
        line(W,13,1,17,-6);
      }
    }));
  }

  // Bell nursery. Glass chimes cling to the ends of the filaments.
  function bell(u,wind,phase) {
    pair(f=>{
      for(let j=0;j<6;j++) {
        const len=35-j*4+round(3*sin(u+j));
        const pos=i=>4+j*5+i*j*.032+(2+i*.16)*sin(u+i*.24+j+f);
        for(let i=0;i<len;i++) {
          const x=pos(i);
          const light=j%2;
          box(x,i,3,2,light?R:V);
          dot(x,i,light?F:R);dot(x+1,i,light?O:F);
          if(i%5===0)box(x,i,3,1,light?T:O);
        }
        if(j%2===1||phase>1)at(pos(len)+1,len,1,()=>{
          box(-1,-2,3,3,T);
          poly(I,-3,4,-2,0,0,-1,2,0,3,4);
          box(-2,2,5,2,G);box(-2,2,1,2,I);dot(0,6,phase>1?J:F);
          if(phase===3)glow(0,4,2,wind);
        });
      }
    });
    const d=round(2*cos(u)),w=31+d;
    oval(0,-3,w,18,K); oval(0,-3,w-1,16,G);
    oval(0,-2,w-2,14,V);
    for(let i=-4;i<=4;i++) {
      const x=i*6.5,h=11-round(i*i*.5);
      line(T,x,0,x,h+2); dot(x,h+3,I);
      oval(x,h-1,2,3,R); line(F,x,h-3,x,h+2);
    }
    // Crown and silk ribbing.
    oval(0,-7,w-1,22-d,K);oval(0,-7,w-2,21-d,V);
    oval(0,-9,w-3,19-d,R);oval(-2,-14,w-7,14-d,F);
    oval(-4,-16,w-12,11-d,O);
    pair(()=>{
      for(let i=1;i<=4;i++) {
        const x=(w-2)*i/4;
        poly(R,0,-25+d,x*.72,-19+d,x,-10,x,-2,x-6,-3,x*.61,-16+d);
        line(G,0,-26+d,x*.76,-20+d,x,-11,x,-2);
        line(I,1,-26+d,x*.76+1,-20+d,x+1,-11,x+1,-2);
        line(O,x*.63,-18+d,x-2,-9,x-2,-3);
        line(Z,x*.8,-13+d,x-2,-6);
        dot(x-1,-7,W);
      }
      line(T,1,-26+d,8,-29+d,11,-34+d,11,-27+d,7,-24+d);
      line(I,3,-26+d,9,-29+d,11,-34+d);
      if(phase>1) {
        line(O,11,-28+d,19,-34+d,23,-32+d);
        star(22,-33+d,3,A,J);
      }
      // Flared side lobes.
      const x=w-6;
      poly(V,x,4,x+2,-15,x+8,-7,x+12,-10,x+11,0,x+17,4,x+6,10);
      poly(F,x,4,x+3,-11,x+9,-3,x+12,-7,x+10,2,x+15,4,x+6,8);
      line(O,x+3,-11,x+5,0,x+10,3);line(I,x+6,9,x+15,4);
      if(phase===3) {
        poly(O,x+1,-13,x+4,-23,x+5,-17,x+13,-23,x+8,-9);
        line(J,x+4,-17,x+5,-11,x+11,-20);
      }
    });
    for(let j=-4;j<=4;j++) {
      const x=j*(w-2)/4,y=3-round(.34*j*j);
      poly(G,x-5,y-3,x+5,y-3,x+3,y+3,x,y+5,x-3,y+3);
      poly(N,x-4,y-2,x+4,y-2,x+2,y+3,x,y+4,x-2,y+3);
      line(I,x-4,y-2,x,y,x+4,y-2);dot(x,y+1,F);
    }
    poly(G,0,-35+d,4,-28+d,0,-22+d,-4,-28+d);
    glow(0,-28+d,2,wind);
    box(-2,-22+d,5,9,N); box(-1,-22+d,3,11,T);
    line(W,0,-20+d,0,-11);
    // Central bell housing and burning eye.
    poly(G,0,-17,8,-9,11,1,9,7,0,16,-9,7,-11,1,-8,-9);
    poly(N,0,-15,7,-8,10,0,8,7,0,14,-8,7,-10,0,-7,-8);
    pair(()=>{
      line(I,0,-16,8,-9,10,0);
      line(T,7,7,0,14);
      line(R,5,-7,7,-1,4,7,1,9);
      dot(7,3,A);dot(6,6,F);
    });
    glow(0,0,6,wind); oval(0,0,2,5,K);star(0,-1,wind?5:1,A,P);
    line(W,-20,-21+d,-16,-24+d,-12,-25+d);dot(-22,-18+d,W);
  }

  // A clock in a pressure hull, carried aloft by an articulated whale.
  function gear(x,y,r,u) {
    oval(x,y,r,r,K); oval(x,y,r-2,r-2,G); oval(x,y,r-3,r-3,N);
    for(let i=0;i<12;i++) {
      const a=i*TAU/12+u;
      const cx=x+cos(a)*r,cy=y+sin(a)*r;
      line(T,cx,cy,x+cos(a)*(r-3),y+sin(a)*(r-3));
      dot(cx,cy,I);
      if(i%3===0)line(T,x,y,cx,cy);
    }
    oval(x,y,2,2,G);dot(x,y,I);
  }
  function whale(u,wind,phase) {
    const tail=round(5*cos(u)), flap=round(5*sin(u));
    // Tail flukes.
    poly(N,-27,-5,-42,-9+tail,-49,-20+tail,-59,-26+tail,-55,-16+tail,-53,-11+tail,
      -47,-6+tail,-55,0+tail,-59,11+tail,-48,6+tail,-41,-2+tail,-20,8);
    poly(D,-37,-6+tail,-50,-19+tail,-59,-26+tail,-50,-9+tail);
    poly(B,-47,-10+tail,-53,-18+tail,-59,-26+tail,-56,-14+tail);
    line(I,-59,-26+tail,-54,-22+tail,-49,-20+tail,-42,-9+tail);
    line(T,-48,-9+tail,-54,-12+tail,-56,-17+tail);
    poly(D,-42,-5+tail,-53,1+tail,-59,11+tail,-50,4+tail);
    line(B,-47,-5+tail,-55,0+tail,-59,11+tail);
    line(T,-43,-5+tail,-52,4+tail,-58,10+tail);
    line(F,-55,-17+tail,-48,-7+tail,-54,0+tail);
    for(let j=0;j<5;j++) {
      const y=round((tail-5)*(1-j/5)), x=-41+j*4;
      oval(x,y,4,5+j,K);oval(x,y-1,4,4+j,D);oval(x,y-1,3,4+j,N);
      line(j%2?T:B,x-1,y-5-j,x-2,y+1,x,y+4+j); dot(x,y-2-j,I);
    }
    // Engine tower and escapement.
    poly(N,-28,-8,-18,-17,-10,-17,2,-30,-1,-18,16,-18,26,-7);
    poly(D,-13,-11,-11,-18,2,-30,-5,-14);
    line(I,-14,-11,-11,-18,2,-30);
    for(let j=0;j<3;j++) {
      const x=-23+j*6,y=-19-j*3;
      box(x,y,5,14,K);box(x+1,y,3,13,G);box(x+1,y,1,13,I);
      box(x-1,y,7,4,N);box(x-1,y,7,1,T);box(x-1,y+3,7,1,T);
      if(phase>1) {
        const h=round(2*cos(j+u));
        poly(F,x,y-2,x-3,y-9+h,x+1,y-6,x+2,y-12+h,x+4,y-5,x+4,y-2);
        line(A,x+1,y-2,x+1,y-4,x+2,y-7+h);
      }
    }
    gear(11,-17,10,u*.5);
    gear(22,-15,6,-u);
    if(phase>1) {
      gear(1,-21,6,-u);
      line(A,24,-17,30,-23,35,-23);
      star(35,-23,3,O,J);
    }
    // Carvel hull and cream rib plates.
    poly(K,-32,-12,-18,-11,-5,-17,18,-18,34,-16,44,-11,47,-4,47,2,43,5,34,12,
      23,18,11,20,-9,18,-23,13,-33,5);
    poly(D,-31,-10,-12,-12,-5,-16,18,-17,33,-15,43,-10,46,-4,45,-2,13,5,-24,5);
    poly(U,-13,-11,10,-16,28,-14,41,-9,45,-5,23,-9,-3,-7);
    line(B,-28,-9,-9,-12,-4,-16,18,-17,34,-15,43,-10,46,-5);
    line(L,10,-17,22,-17,33,-15,39,-12);line(W,35,-14,40,-12,42,-10);
    poly(N,-30,-1,-13,-5,2,-2,16,-8,32,-7,45,-4,46,2,37,8,8,15,-10,12,-20,8);
    poly(G,-16,12,1,8,30,9,43,5,35,13,23,19,9,20,-6,18);
    poly(I,-13,13,2,10,30,10,43,5,33,13,20,18,6,18);
    for(let i=0;i<8;i++)line(G,2+i*5,11-max(0,i-5)*1.5,-3+i*5,17-max(0,i-4)*1.8);
    poly(K,11,4,45,1,47,4,33,10,16,10);
    line(F,15,5,34,4,44,2);line(O,17,6,35,5,44,3);
    if(phase===3)line(J,17,6,35,5,44,3);
    line(T,19,8,30,9,41,6);
    for(let j=0;j<6;j++)line(I,21+4*j,4-round(j/3),22+4*j,6-round(j/3));
    // Sight and rivets.
    oval(22,-3,5,5,G); oval(22,-3,4,4,K); glow(22,-3,3,wind);
    line(T,24,-7,33,-6,39,-4,45,-4);line(B,32,-2,37,-2,42,0);
    for(let j=0;j<5;j++)dot(24+j*4,-10+round(j*.6),I);
    for(let j=0;j<4;j++) {
      const x=-27+j*4;
      line(T,x,-10,x-2,-3,x+1,5);
      line(G,x+1,-9,x-1,-3,x+2,4);
      dot(x,-6,I);dot(x+1,1,F);
    }
    // Hinged flipper.
    const y=26+flap;
    poly(K,-3,3,-14,22,-22,y,-39,y+1,-29,19,-23,9,-13,2);
    poly(D,-6,5,-19,y-4,-37,y,-26,17,-22,10,-14,5);
    poly(B,-23,11,-14,8,-25,y-5,-37,y,-27,17);
    line(T,-7,6,-15,19,-24,y-2,-36,y);
    line(I,-18,7,-24,11,-28,18,-37,y);
    line(N,-12,9,-26,y-4,-35,y);
    line(F,-13,8,-24,y-6,-33,y-1);
    // Clock face.
    oval(0,0,15,15,K);oval(0,0,14,14,G);oval(0,0,13,13,T);oval(0,0,12,12,N);
    oval(0,0,9,9,phase>1?R:U); oval(0,0,7,7,phase===3?F:K);
    for(let j=0;j<12;j++) {
      const a=j*TAU/12;
      line(j%3?T:I,cos(a)*11,sin(a)*11,cos(a)*(j%3?10:8),sin(a)*(j%3?10:8));
      dot(cos(a)*14,sin(a)*14,I);
    }
    line(I,0,0,cos(u)*9,sin(u)*9);line(O,0,0,-5,-4);
    glow(0,0,3,wind);dot(-1,-1,J);
  }

  // The postmaster's wings are interlocking, articulated steel envelopes.
  function sun(u,wind,phase) {
    const span=round(4*sin(u)), arc=phase*2;
    pair(f=>{
      for(let i=0;i<5;i++) {
        const y=-12+i*5, x=41-abs(i-2)*4+arc+round(2*sin(u+i));
        const tip=-21+i*11+span-arc-i*phase;
        const corner=y-5+round((tip-y)*.62);
        poly(K,7,y,20,y-4,x-10,corner,x,tip-8,x-3,tip+1,x-9,tip+6,13,y+6);
        poly(D,10,y,22,y-3,x-11,corner+2,x-1,tip-6,x-5,tip+1,x-10,tip+4,16,y+4);
        poly(phase===3?J:I,18,y,x-10,corner+2,x,tip-8,x-7,tip,x-10,tip+1);
        line(W,20,y-3,x-10,corner,x,tip-8);
        line(T,17,y+2,x-12,tip+3,x-5,tip+1);
        poly(N,13,y+2,x-13,corner+5,x-9,tip,x-14,tip+3);
        line(phase>1?F:S,17,y+1,x-11,tip+2);
        dot(x-8,tip+2,A);
      }
      // Outer feather vanes.
      poly(V,10,9,25,12,37,27+span,25,23,13,18);
      line(F,16,12,28,17,37,27+span); line(O,20,12,25,14,30,19);
      line(T,13,5,22,9,30,21+span);line(I,22,9,27,15);
      if(phase>1) {
        const y=22+round(2*sin(u+f));
        line(G,31,8,33,y);line(I,32,7,33,y-1);
        mail(33,y,4,I,G);
      }
      if(phase===3) {
        line(O,23,-16,24,-30,32,-42);star(32,-42,3,A,P);
      }
    });
    // Long split ceremonial coat, sunburst lining.
    pair(()=>{
      const x=19-span;
      poly(K,0,3,10,1,13,12,16,21,x,36,5,28,0,39);
      poly(V,0,5,8,4,12,15,x-1,35,6,25,0,34);
      poly(R,3,10,8,9,11,15,x-3,32,8,22,3,26);
      line(O,11,13,13,22,x-2,33);
      line(T,9,8,12,18,x,36,5,28,0,37);
      line(A,7,24,4,27,1,26);
    });
    // Striking arms, floating wax-seal fists.
    pair(f=>{
      const y=4+round(3*sin(u+f))-wind*4;
      poly(K,5,-3,17,-9,23,y,21,y+8,15,11,9,2);
      poly(D,8,-3,17,-7,22,y+2,17,y+6,12,1);
      line(T,10,-2,17,-8,23,y,21,y+8);
      line(I,17,-6,21,y);
      at(21,y+6,1,()=>{
        poly(G,-5,0,0,-5,5,0,4,6,0,12,-4,7);
        poly(N,-4,0,0,-4,4,0,3,6,0,10,-3,6);
        glow(0,1,2,wind);line(I,-2,5,0,9,2,5);
      });
    });
    poly(G,-12,-3,12,-3,9,15,0,27,-9,15);
    poly(N,-10,-2,10,-2,8,14,0,25,-8,14);
    pair(()=>{
      for(let j=0;j<3;j++)line(j===0?I:T,8-j,7+j*4,0,13+j*4);
      line(F,9,0,6,8,0,11);
    });
    mail(0,8,5,W,G);glow(0,10,2,wind);
    // Brass radial dial. Eclipse closes over its pupil on each wind-up.
    at(0,-8,1,()=>{
      const r=17+phase;
      for(let j=0;j<24;j++) {
        const a=u/4+j*TAU/24, b=a+.047;
        const l=20+(j%3===0?5:0)+phase+(wind?3:0);
        poly(j%3===0?I:T,cos(a)*14,sin(a)*14,cos(b)*l,sin(b)*l,cos(a+.14)*14,sin(a+.14)*14);
        dot(cos(b)*l,sin(b)*l,phase===3?O:J);
      }
      oval(0,0,r,r,K); oval(0,0,r-1,r-1,G);oval(0,0,r-2,r-2,N);
      for(let j=0;j<16;j++) {
        const a=-u/8+j*TAU/16;
        line(j%2===0?I:T,cos(a)*(r-1),sin(a)*(r-1),cos(a)*(r-3),sin(a)*(r-3));
      }
      oval(0,0,14,14,R);oval(0,0,13,13,F);oval(0,0,12,12,O);
      oval(0,0,11,11,phase>1?J:A);oval(0,-1,10,10,K);
      line(G,-8,-5,-7,-7,-4,-9);
      star(7,8,3,J,P);
      if(phase>1)star(-10,-4,2,A,P);
      const h=wind?1:phase+2;
      poly(R,-9,0,0,-h,9,0,0,h);
      line(O,-9,0,0,-h,9,0);
      line(A,-6,0,5,0);
      if(wind)star(0,0,6,A,P);
      else {
        oval(0,0,h-1,h-1,F);oval(0,0,h-2,h-2,J);box(0,1-h,1,h*2-1,K);
        dot(-1,-1,P);
      }
    });
  }
  const species = {skate,crab,eye,jelly,eel,moth,shell};
  const bosses = [hermit,bell,whale,sun];
  const sizes = {skate:17,crab:24,eye:20,jelly:18,eel:21,moth:19,shell:21};
  function enemy(ctx,e,t) {
    const boss=e.kind==='boss', s=boss?2:2*e.r/sizes[e.kind];
    const a=e.angle||0, flip=cos(a)<0?-1:1;
    const phase=e.phase||1, wind=+(e.wind>.6);
    const n=boss?16:10, seed=Number.isFinite(e.id)?e.id*3:0;
    const f=floor(t*(boss?12:14)+seed)%n, u=f*TAU/n;
    const key=[e.kind,boss?e.zone:0,phase,wind,f].join('/');
    ctx.save();
    ctx.translate(round(e.x),round(e.y));
    ctx.scale(flip*s,s);
    ctx.imageSmoothingEnabled=false;
    footprint(ctx,boss?32:10,boss?25:9,t,hypot(e.vx,e.vy)>80);
    if(e.kind==='skate'||e.kind==='eel')ctx.rotate(round(Math.atan2(sin(a),abs(cos(a)))*8/PI)*PI/8);
    else if(e.kind!=='crab'&&e.kind!=='shell')ctx.translate(0,round(sin(u)*(boss?2:1)));
    stamp(ctx,key,()=> (boss?bosses[e.zone]:species[e.kind])(u,wind,phase),e.hit>0);
    ctx.restore();
  }
  window.Sprites={hero,enemy};
})();
