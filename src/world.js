/* The four sorting seas. Everything on either side of the tide line is drawn
 * in half-resolution pixels; only the living surface is redrawn each frame. */
(() => {
  "use strict";
  const W=640, H=360, TAU=Math.PI*2, {sin,cos,abs,floor,round}=Math;
  const palettes=[
    // deep, open water, shallows, caustics, iron, shaded, side, lit, trim, enamel, flare
    ['#06172c','#075277','#01c8c3','#60ffff','#071329','#102e46','#23526a','#62adb5','#ffb855','#cb3933','#ffad2b'],
    ['#120e31','#512151','#c13b57','#ffbd81','#110f27','#2f1839','#6b3053','#cf4358','#ffb963','#ee3c4f','#ff945b'],
    ['#1c1b51','#343f85','#745cac','#8edbff','#100f30','#282554','#444580','#8f8dc9','#eaa683','#cc5277','#8deaff'],
    ['#110f23','#343147','#895039','#ffbd56','#0e0b19','#23182c','#55323a','#9a5847','#da9140','#b93128','#ffb137']
  ];
  let C, P, z, r, seed, plate, lamps, flakes, schools, foam, lightX, whale;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ri=(a,b)=>floor(a+rand()*(b-a+1));
  const pick=a=>a[floor(rand()*a.length)];
  function canvas(){
    const cn=document.createElement('canvas');
    cn.width=W; cn.height=H;
    const ctx=cn.getContext('2d',{alpha:false});
    ctx.imageSmoothingEnabled=false;
    return ctx;
  }
  function box(x,y,w,h,c){
    C.fillStyle=c;
    C.fillRect(round(x),round(y),round(w),round(h));
  }
  function poly(c,...q){
    C.fillStyle=c;
    C.beginPath();
    C.moveTo(round(q[0]),round(q[1]));
    for(let i=2;i<q.length;i+=2) C.lineTo(round(q[i]),round(q[i+1]));
    C.closePath();
    C.fill();
  }
  function stroke(c,w,...q){
    C.strokeStyle=c;
    C.lineWidth=w;
    C.beginPath();
    const shift=w%2*.5;
    C.moveTo(round(q[0])+shift,round(q[1])+shift);
    for(let i=2;i<q.length;i+=2) C.lineTo(round(q[i])+shift,round(q[i+1])+shift);
    C.stroke();
  }
  function oval(x,y,w,h,c,line=0,u=0,v=TAU){
    C.beginPath();
    C.ellipse(x,y,w,h,0,u,v);
    if(line) {C.lineWidth=line;C.strokeStyle=c;C.stroke();}
    else {C.fillStyle=c;C.fill();}
  }
  function glow(x,y,w,h,c,q=1){
    C.save();
    C.translate(x,y);
    C.scale(w,h);
    const g=C.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,c);g.addColorStop(.47,c+'54');g.addColorStop(1,c+'00');
    C.globalAlpha*=q;
    box(-1,-1,2,2,g);
    C.restore();
  }
  function gradient(x1,y1,x2,y2,...colors){
    const g=C.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  // Envelopes behind the waves repeat the shape of the carried letter.
  function seal(x,y,k,c){
    C.save();
    C.translate(x,y); C.scale(k,k);
    stroke(c,2,-14,-8,14,-8,14,8,-14,8,-14,-8,0,2,14,-8);
    stroke(c,1,-14,8,-4,-1);stroke(c,1,4,-1,14,8);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const a=8-i*6;
      poly(c,s*17,a,s*(23+i*4),a,s*(26+i*4),a-4,s*17,a-4);
    }
    C.restore();
  }
  function rail(x,y,l,a,k=1){
    C.save();C.translate(x,y);C.rotate(a);C.scale(1,k);
    box(0,-13,l,26,P[4]);
    for(let i=0;i<l;i+=9){
      if(rand()<.09) continue;
      box(i,-17,6,34,P[5]);box(i,-17,2,34,P[7]);
      box(i+1,-13,2,2,P[6]);box(i+1,11,2,2,P[6]);
    }
    for(let i=-9;i<=9;i+=18){
      box(0,i-2,l,5,P[4]);box(0,i-2,l,2,P[7]);
    }
    C.restore();
  }
  function turntable(x,y,h,kind=0){
    const f=.68;
    oval(x,y+10,h+2,h*f+1,P[4]);
    oval(x,y+6,h+1,h*f,P[6]);
    oval(x,y,h,h*f,P[4]);
    oval(x,y,h-2,(h-2)*f,P[7],2);
    oval(x,y,h*.8,h*f*.8,P[5]);
    oval(x,y,h*.8,h*f*.8,P[3],1);
    for(let i=0;i<48;i++){
      const a=i*TAU/48;
      const b=(i%4===0?.79:.88)*h;
      stroke(i%4===0?P[3]:P[6],i%4===0?2:1,x+b*cos(a),y+b*sin(a)*f,x+h*.95*cos(a),y+h*.95*sin(a)*f);
      if(i%3===0) oval(x,y,h*.86,h*f*.86,P[6],2,a,a+.27);
    }
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      oval(x,y,h*.68,h*.68*f,P[7],2,a+.05,a+.73);
      oval(x+h*.68*cos(a),y+h*.68*f*sin(a),2,1.5,P[3]);
    }
    if(!kind) seal(x,y,h/64,P[7]);
    else for(let i=0;i<4;i++){
      const a=TAU*i/4;
      const o=h*.55;
      poly(P[7],x+cos(a)*o,y+sin(a)*o*f,x+cos(a-1)*o*.18,y+sin(a-1)*o*f*.18,x,y,
        x+cos(a+1)*o*.18,y+sin(a+1)*o*f*.18);
    }
  }
  function paving(x,y,rows,n){
    C.save();
    C.translate(x,y);
    for(let j=0;j<rows;j++){
      for(let i=0;i<n;i++){
        if(rand()<.17) continue;
        const x=i*32+ri(-1,1)+(j%2)*16, y=j*16;
        box(x,y,31,16,P[4]);box(x,y,31,13,pick([P[5],P[6]]));
        box(x,y,31,1,P[7]);
        for(let m=0;m<5;m++) box(x+ri(1,24),y+ri(1,11),ri(1,5),ri(1,2),P[4]+'75');
      }
    }
    C.restore();
  }
  function ruins(){
    if(z!==2){
      for(let i=0;i<18;i++){
        const y=ri(-50,350);
        paving(rand()<.5?ri(-140,60):ri(405,610),y,ri(2,6),ri(2,6));
      }
      for(let i=0;i<25;i++){
        const x=ri(20,620),y=ri(10,350),l=ri(5,40);
        if(abs(x-320)<135 && abs(y-180)<72)continue;
        oval(x+4,y+11,l,l*.64,P[4]+'ad');
        poly(P[4],x-l,y,x-l*.55,y-l*.52,x+l*.64,y-l*.66,x+l,y+2,x+l*.65,y+l*.68,x-l*.76,y+l*.51);
        poly(P[6],x-l,y,x-l*.55,y-l*.52,x+l*.64,y-l*.66,x+l,y+2,x+l*.42,y+l*.22,x-l*.76,y+l*.31);
      }
    }
    switch(r){
      case 0:
        rail(0,183,640,0,.75);rail(320,-20,400,1.571,1.2);
        turntable(320,183,94);break;
      case 1:
        for(let i=0;i<3;i++)rail(110+i*131,-70,590,1.07,1.3);
        turntable(457,113,53,1);turntable(224,281,37);break;
      case 2:
        rail(113,0,600,.66,1.4);rail(536,0,600,2.48,1.4);
        turntable(167,199,75,1);turntable(468,199,75,1);turntable(320,128,47);break;
      case 3:
        for(let i=0;i<4;i++)rail(0,94+i*78,640,-.19,.85);
        turntable(136,73,100);turntable(502,229,124,1);break;
      case 4:
        for(let i=0;i<5;i++)turntable(118+i*102,180+sin(i*2)*96,46,i%2);
        for(let i=0;i<2;i++)rail(0,280-i*186,700,i?.29:-.29,.6);
        break;
      case 5:
        for(let i=0;i<8;i++)rail(320,180,410,TAU*i/8);
        turntable(320,180,179,1);turntable(320,180,93);
        break;
    }
  }
  function cloud(x,y,s){
    C.save();C.translate(x,y);C.scale(s,s);
    for(let layer=0;layer<2;layer++){
      const puffs=[];
      for(let i=0;i<16;i++){
        const u=i*10-75,q=ri(-5,6)-sin(Math.PI*i/16)*17+layer*21;
        const k=ri(8,15)+ri(0,22)*sin(Math.PI*i/16);
        puffs.push([u,q,k]);
        if(rand()>.38)puffs.push([u+4,q-k+1,ri(2,7)]);
      }
      for(const [color,dx,dy] of [['#d6a8d8',0,0],['#b790d7',-1,3],['#8e7ace',3,9],['#7066b3',5,16]]){
        for(const [u,q,k] of puffs)oval(u+dx,q+dy,k,k*.86,color);
      }
    }
    C.restore();
  }
  function sun(x,y,s){
    glow(x,y,175*s,165*s,'#ff913e',.88);
    for(let j=0;j<80;j++){
      const a=rand()*TAU,q=ri(61,111)*s;
      stroke('#ffc6595e',1,x+cos(a)*s*46,y+sin(a)*s*46,x+cos(a)*q,y+sin(a)*q);
    }
    oval(x,y,s*60,s*60,'#ffa348',1);
    oval(x,y,s*53,s*53,'#ffcd63',1);
    oval(x,y,s*49,s*49,'#ffae39');
    oval(x,y,s*47,s*47,'#fff8a3');
    oval(x+1,y-1,s*45,s*45,'#361f2a');
    oval(x+1,y-4,s*41,s*41,'#20172a');
    glow(x-6,y+s*45,54,14,'#ffad4a',.75);
  }
  // Story clues are embedded below the surface, not gameplay pickups.
  function undercurrent(){
    C.save();
    if(z===0){
      if(r===1||r===4){
        C.globalAlpha=.34;
        for(let i=0;i<6;i++){
          const x=ri(40,156)+(i%2)*374,y=80+floor(i/2)*94;
          C.save();C.translate(x,y);C.rotate((rand()-.5)*.68);
          box(-39,0,78,31,P[4]);
          for(let k=-34;k<34;k+=10){
            box(k,1,7,22,P[6]);
            for(let j=0;j<3;j++)box(k+1,6+j*4,4,2,P[8]);
          }
          poly(P[4],-50,0,-44,-3,-29,-21,29,-21,44,-3,50,0);
          for(let j=0;j<5;j++)box(-30-3*j,-18+4*j,60+6*j,2,P[7]);
          C.restore();
        }
      }
      if(r===2){
        for(const s of [-1,1]){
          const x=320+235*s;
          C.globalAlpha=.48;
          box(x-8,25,16,305,P[4]);
          for(let j=0;j<64;j++)box(x-6,31+j*5,j%5===0?12:6,1,P[3]);
        }
      }
    }
    if(z===1){
      if(r===1){
        C.globalAlpha=.16;
        for(let i=0;i<13;i++)for(let j=0;j<8;j++){
          if(rand()<.25)continue;
          const x=i*53+(j%2)*26.5,y=j*45;
          stroke(P[3],2,x-26,y-15,x,y-30,x+26,y-15,x+26,y+15);
          if(rand()<.21)oval(x,y,7,13,P[8]);
        }
      }
      if(r===2||r===4){
        C.globalAlpha=.37;
        for(let i=0;i<24;i++){
          const x=ri(51,177)+(i%2)*400,y=ri(53,322),w=ri(9,26);
          oval(x,y+3,w,w*.54,P[4]);
          oval(x,y,w,w*.54,P[6]);
          oval(x,y,w,w*.54,P[7],1,.25,4.94);
          poly(P[1],x,y,x+w,y-4,x+w,y+4);
          if(i%4!==0)continue;
          for(let j=-2;j<=2;j++)
            poly(P[10],x-2,y,x+j*6,y-14+abs(j)*4,x+3,y);
        }
      }
      if(r===5){
        C.globalAlpha=.18;
        for(let i=0;i<10;i++){
          const a=TAU*i/10;
          C.beginPath();
          C.ellipse(320+cos(a)*115,180+sin(a)*85,95,40,Math.atan2(sin(a)*.75,cos(a)),0,TAU);
          C.strokeStyle=P[3];C.lineWidth=2;C.stroke();
        }
      }
    }
    if(z===2){
      C.globalAlpha=.23;
      if(r===1){
        for(let j=0;j<5;j++){
          const x=127+j*100;
          needle(x,14,ri(28,60),19,-1);
          oval(x,15,50,68,P[8],1);
        }
      }
      if(r===2||r===5){
        for(let i=0;i<4;i++){
          C.save();
          C.translate(320,180);C.rotate(.6-.4*i);
          oval(0,0,198+i*36,97,P[3],1);
          oval(198+i*36,0,7,7,P[8]);
          C.restore();
        }
      }
      if(r===3||r===4){
        for(let i=0;i<18;i++){
          C.save();
          C.translate(ri(33,589),ri(50,308));C.rotate(rand()-.5);
          C.globalAlpha=rand()*.16;
          seal(0,0,rand()*.55+.25,P[3]);C.restore();
        }
      }
    }
    if(z===3){
      C.globalAlpha=.29;
      if(r===1){
        for(let j=0;j<8;j++){
          const x=ri(38,247),y=ri(39,309);
          box(x,y,110,1,P[8]);seal(x+125,y,.31,P[7]);
          for(let i=0;i<6;i++)box(x+ri(0,32),y+3+i*4,ri(24,72),1,P[8]);
        }
      }
      if(r===2||r===5){
        for(let j=0;j<60;j++){
          const a=TAU*j/60,dx=cos(a),dy=sin(a);
          const d=j%5===0?1:.95;
          stroke(P[8],j%5===0?3:1,320+210*dx,180+126*dy,320+234*d*dx,180+141*d*dy);
        }
        stroke(P[8],3,176,171,320,180,346,95);
      }
      if(r===3){
        for(const x of [225,327,428]){
          for(const u of [x,x+34]){
            box(u,174,4,80,P[4]);box(u+1,175,1,53,P[8]);
          }
          box(x,174,37,5,P[4]);box(x,211,37,6,P[4]);
          for(let j=0;j<4;j++)box(x+j*7+7,179,2,24,P[6]);
        }
      }
      if(r===4){
        const x=lightX-86;
        for(let i=0;i<15;i++){
          box(x+12*i,48,6,4,P[8]);box(x+12*i,189,6,4,P[8]);
        }
        for(let i=0;i<12;i++){
          box(x,49+i*12,4,6,P[8]);box(x+170,49+i*12,4,6,P[8]);
        }
      }
    }
    C.restore();
  }
  function ground(){
    const flip=z===2;
    lightX=[174,481,320,123,454,320][r];
    box(0,0,W,H,gradient(0,0,0,H,...(flip?[P[0],P[1],P[2]]:[P[2],P[1],P[0]])));
    if(z===2){
      for(let i=0;i<440;i++)box(ri(0,W),ri(0,H),1,1,pick(['#fff5d3','#dbd2ff','#7a8de9']));
      for(let i=0;i<9;i++)cloud(ri(0,W),ri(145,H),rand()*.85+.22);
      cloud(119,274,1.6);cloud(501,301,1.8);
    }
    C.globalAlpha=[.47,.32,.16,.29][z];
    ruins();C.globalAlpha=1;
    if(z===3) sun(lightX,111+abs(320-lightX)*.065,r===5?1.43:1);
    if(z===1){
      C.globalAlpha=.48;
      for(let i=0;i<45;i++)leaf(ri(0,W),ri(280,390),ri(-60,60),ri(54,220),pick([P[0],P[1],P[4]]));
      C.globalAlpha=1;
    }
    if(z!==3){
      glow(lightX,z===2?300:48,327,237,P[2],.48);
      glow(640-lightX,266,151,117,P[2],.18);
    }
    undercurrent();
    // A shaded bank at the edges keeps the centre legible.
    box(0,0,W,H,gradient(0,0,W,0,P[4]+'bf',P[0]+'31',P[0]+'00',P[0]+'35',P[4]+'c5'));
    box(0,0,W,H,gradient(0,0,0,H,P[4]+'62',P[0]+'09',P[0]+'00',P[0]+'20',P[4]+'be'));
    if(z<2){
      for(let i=0;i<8;i++){
        const x=lightX+ri(-145,145),w=ri(4,29),d=ri(73,140);
        const c=gradient(x,0,x,240,P[3]+'26',P[3]+'14',P[3]+'00');
        poly(c,x,0,x+w,0,x+w+d,240,x+d-19,240);
      }
    }
  }
  function leaf(x,y,dx,h,c,rim){
    const n=4;
    const skin=[],back=[];
    const bend=ri(-14,14),k=rand()*.08+.035;
    for(let i=0;i<=n;i++){
      const u=i/n,a=sin(u*Math.PI),w=a*h*k;
      const X=x+dx*u+bend*a,Y=y-h*u;
      skin.push(X-w,Y);back.unshift(X+w,Y);
    }
    poly(c,...skin,...back);
    if(rim)stroke(rim,1,...skin.slice(4));
  }
  // A warped lattice of wavelets, baked into the still floor. Changing the
  // noise seed for each dock keeps the water from looking like a repeating tile.
  function refract(){
    const size=256, g=new Float32Array(size*size);
    for(let i=0;i<g.length;i++)g[i]=rand()-.5;
    function noise(u,v){
      const i=floor(u),j=floor(v),x=i&255,y=(j&255)*256;
      const l=(i+1)&255,b=((j+1)&255)*256;
      let m=u-i,n=v-j;
      m=m*m*(3-2*m);n=n*n*(3-2*n);
      return (g[x+y]*(1-m)+g[l+y]*m)*(1-n)+(g[x+b]*(1-m)+g[l+b]*m)*n;
    }
    const pixels=C.getImageData(0,0,W,H),data=pixels.data;
    const tone=[[.4,1,.95],[1,.55,.6],[.67,.78,1],[1,.69,.27]][z];
    const rays=new Float32Array(W*3);
    for(let i=0;i<rays.length;i++){
      const p=i-W-lightX;
      rays[i]=Math.max(0,1-abs(p)*.0038)*(noise(i/79,4)+noise(i/23,8)*.5+noise(i/5,12)*.25+.17);
    }
    const slope=(lightX-320)*.002-.25;
    // Interpolate the current on a coarse grid before tracing fine caustics.
    const cols=(W>>2)+1,rows=(H>>1)+1;
    const water=new Float32Array(cols*rows), depth=new Float32Array(cols*rows);
    for(let y=0,b=0;y<rows;y++){
      const v=y*.116;
      for(let x=0;x<cols;x++,b++){
        const u=x*.112;
        const a=noise(u*.22,v*.19),d=noise(u*.54+9,v*.39+10);
        const s=noise(u+.5*a,v+2*d);
        const f=noise(u*3,v*3.2);
        water[b]=s+.1*f;
        depth[b]=a*.8+d*.45+s*.28+f*.16;
      }
    }
    for(let y=0,p=0;y<H;y++){
      const mist=z===2?y/H:1-y/H;
      const beam=W+round((1-mist)*360*slope);
      const start=(y>>1)*cols, stride=(y&1)*cols;
      let u=(water[start]+water[start+stride])*.5;
      let v=(depth[start]+depth[start+stride])*.5;
      for(let x=0,b=start;x<W;b++){
        const endU=(water[b+1]+water[b+1+stride])*.5;
        const endV=(depth[b+1]+depth[b+1+stride])*.5;
        const du=(endU-u)*.25, dv=(endV-v)*.25;
        for(let i=0;i<4;i++,p+=4,x++,u+=du,v+=dv){
          const n=v+g[(y&255)*256+(x&255)]*.16;
          const caustic=Math.max(0,1-abs(u)*18)*Math.max(.1,v+mist);
          const lum=(z===2?n*20:n*27+caustic*18)+rays[beam+x]*(14+mist*50);
          data[p]+=lum*tone[0];data[p+1]+=lum*tone[1];data[p+2]+=lum*tone[2];
        }
      }
    }
    C.putImageData(pixels,0,0);
  }
  function waterline(x,y,w){
    if(z===2)return;
    oval(x,y+3,w*.66+12,8,P[3]+'2a');
    oval(x,y+1,w*.62+10,7,P[3]+'57',1,.15,2.68);
    for(let i=0;i<12;i++)box(x+ri(-w*.6,w*.55),y+ri(-2,9),ri(2,13),1,P[3]+'55');
  }
  function lamp(x,y,big=false){
    const h=big?15:9,w=big?5:3;
    lamps.push([x,y,rand()*6]);
    box(x-w-1,y-(h>>1)-1,w*2+3,h+2,P[4]);
    box(x-w,y-(h>>1),w*2+1,h,P[9]);
    box(x-w+1,y-(h>>1)+1,w*2-1,h-2,P[10]);
    box(x-1,y-(h>>1)+1,2,h-2,'#fffdd9');
    box(x-w-2,y-(h>>1)-2,w*2+5,2,P[4]);
    box(x-w-1,y-(h>>1)-2,w*2+2,1,P[8]);
    box(x-w-2,y+(h>>1)+1,w*2+5,2,P[4]);
    box(x,y+(h>>1)+2,1,3,P[8]);
    if(big)box(x-w,y,w*2+1,1,P[9]);
  }
  function cable(x,y,a,b,dip,mail=false){
    const at=t=>y+(b-y)*t+t*(1-t)*dip*4;
    const points=[];
    for(let i=0;i<=32;i++)points.push(x+(a-x)*i/32,at(i/32));
    stroke(P[4],2,...points);
    if(!mail)return;
    for(let i=0,n=floor(abs(x-a)/16);i<n;i++){
      if(ri(0,8)<2)continue;
      const t=(i+.5)/n,px=round(x+(a-x)*t),py=round(at(t));
      box(px,py,1,3,P[4]);
      if(i%4===1){
        box(px-1,py+2,3,4,P[9]);box(px,py+3,1,2,'#fff6a1');
        glow(px,py+4,8,7,P[10],.55);
      }
      else{
        const c=pick([P[7],P[9],P[8],P[9]]);
        if(rand()<.5){
          box(px-4,py+2,9,6,P[4]);
          box(px-3,py+2,7,5,c);
          stroke(P[4]+'ad',1,px-3,py+2,px,py+4,px+3,py+2);
        }
        else poly(c,px-4,py+1,px+3,py+1,px+1,py+ri(7,12));
      }
    }
  }
  function plank(x,y,w,h){
    box(x,y,w,h,P[4]);
    box(x,y,w,1,P[7]);
    box(x,y+1,w,h-2,pick([P[5],P[6],P[6]]));
    for(let j=0;j<4;j++)box(x+ri(2,w-8),y+ri(1,h-2),ri(2,5),1,P[4]+'72');
    box(x+1,y+2,1,1,P[4]);box(x+w-2,y+2,1,1,P[4]);
  }
  function pier(x,y,w,d){
    waterline(x+w/2,y,w);
    box(x,y-d-10,w,d+10,P[4]);
    for(let j=0;j<w-4;j+=7){
      box(x+j+1,y-10,3,8,P[5]);
      box(x+j+2,y-9,1,6,P[6]);
    }
    for(let j=0;j<d;j+=6)plank(x+1,y-d-10+j,w-2,6);
    box(x,y-11,w,2,P[4]);
    box(x+1,y-11,w-2,1,P[7]);
    for(let j=0;j<w-6;j+=21){
      box(x+j+2,y-12,6,12,P[4]);box(x+j+3,y-11,3,9,P[6]);
      box(x+j+3,y-11,3,2,P[8]);
    }
  }
  function stack(x,y,h,w,lit){
    waterline(x,y,w*2);
    box(x-w,y-h,w*2+1,h,P[4]);
    box(x-w+1,y-h,w*2-2,h-2,P[5]);
    box(x-w+2,y-h,w-2,h-2,P[6]);
    box(x-w+3,y-h,1,h-2,P[7]);
    for(let j=y-6;j>y-h+4;j-=13){
      box(x-w-1,j,w*2+3,4,P[4]);
      box(x-w,j,w+3,2,P[7]);box(x-w+1,j,1,1,P[8]);
    }
    oval(x,y-h,w+1,3,P[4]);oval(x,y-h-1,w,2,P[7]);
    oval(x,y-h-1,w-3,1,P[5]);
    if(lit)lamp(x,y-h-5);
  }
  function station(x,y,w){
    const h=19;
    pier(x-w-7,y,w*2+14,15);
    y-=12;
    box(x-w,y-h,w*2,h,P[4]);
    for(let i=-w+2;i<w-8;i+=10){
      box(x+i,y-h+2,8,h-2,P[5]);box(x+i+1,y-h+3,1,h-3,P[6]);
      const lit=rand()>.32;
      for(let j=0;j<3;j++)for(let k=0;k<2;k++)box(x+i+2+k*3,y-h+5+j*4,2,3,lit?pick([P[9],P[8],P[10],'#ffea96']):P[4]);
      box(x+i+2,y-3,5,3,P[4]);
      if(lit)glow(x+i+4,y-h+11,11,17,P[10],.37);
    }
    for(let i=-w+1;i<w;i+=20){
      box(x+i-2,y-h,4,h,P[4]);
      box(x+i-1,y-h,1,h,P[7]);
    }
    box(x-w-2,y-h-3,w*2+5,6,P[4]);
    box(x-w-2,y-h-1,w*2+5,2,P[9]);
    const v=y-h-2;
    poly(P[4],x-w-7,v-4,x-w+6,v-12,x-w+10,v-18,x+w-10,v-18,x+w-6,v-12,x+w+7,v-4,x+w+6,v,x-w-6,v);
    for(let j=0;j<5;j++){
      const b=w-8+j*3;
      const py=v-15+j*3;
      box(x-b,py,b*2,2,P[6]);
      for(let a=-b;a<b;a+=4){
        box(x+a,py,1,2,pick([P[4],P[7]]));
        box(x+a,py+2,2,1,P[5]);
      }
    }
    for(const s of [-1,1])stroke(P[8],1,x+(w+6)*s,v-4,x+(w+1)*s,v-2,x+(w-13)*s,v-2);
    box(x-w+5,v-19,w*2-10,3,P[4]);
    box(x-w+5,v-19,w*2-10,1,P[7]);
    box(x-14,v-2,29,14,P[4]);
    box(x-13,v-2,27,12,P[9]);box(x-12,v-1,25,10,P[5]);
    seal(x,v+4,.33,'#ffcb79');
    lamp(x-w+3,v+10);lamp(x+w-3,v+10);
  }
  function crane(x,y,s){
    const l=ri(38,64),u=x+s*l;
    box(x-5,y-43,10,47,P[4]);
    box(x-2,y-40,3,37,P[6]);
    box(x-2,y-39,1,37,P[8]);
    stroke(P[4],2,x,y-41,u,y-29,x,y);
    stroke(P[4],5,x-s*13,y-13,u,y-29);
    stroke(P[7],1,x-s*13,y-14,u,y-30);
    stroke(P[4],1,u,y-29,u,y-4);
    oval(u,y-29,3,3,P[4]);oval(u,y-29,1,1,P[8]);
    lamp(u,y-2);
  }
  function docks(){
    const a=[86,57,138,46,127,116][r],b=[115,128,44,114,75,116][r];
    station(a,ri(46,49),ri(34,47));
    station(W-b,ri(40,46),ri(34,48));
    if(r%2===0)station(320,49,r===4?74:51);
    else {crane(260,39,1);crane(367,36,-1);pier(233,33,157,40);}
    cable(-1,-9,a+6,5,20);
    cable(a,-6,320,-5,ri(24,42),true);
    cable(a,-11,320,-8,ri(10,27));
    cable(320,-8,W-b,1,ri(28,42),true);
    cable(W-b,-3,652,3,21);
    for(const s of [-1,1]){
      const edge=s===1?0:W;
      const x=edge+s*18;
      pier(x-14,128,28,145);
      pier(x-12,345,24,103);
      stack(x,280,47,9,true);
      stack(x,136,26,8,true);
      stack(x,ri(70,89),42,10,false);
      if((s<0)===(r%2===0))crane(x,58,s);
      cable(x-s*4,115,x-s*7,219,25);
      const k=(s<0?b:a);
      pier(edge>0?W-k-51:-3,375,k+53,37);
      cable(edge+s*40,300,edge+s*(k+21),331,9);
      cable(edge+s*40,298,edge+s*(k+21),327,20);
      stack(edge+s*(k+21),359,27,8,true);
      stack(edge+s*40,338,42,10,true);
    }
    pier(240,384,160,36);
    for(let x=194;x<=446;x+=42) stack(x,373,ri(23,38),ri(5,8),x===194||x===446);
  }
  function fronds(x,y,d=1,f=1){
    for(let i=0;i<12;i++){
      const h=ri(15,50)*f;
      leaf(x+ri(-7,7),y,ri(-24,24)*f,h*d,i<6?P[5]:pick([P[4],P[5],P[6]]),pick([P[6],P[7],P[9]]));
    }
    if(z===1){
      const k=ri(18,46)*d;
      stroke(P[9],2,x,y,x+4,y-k*.6,x,y-k);
      oval(x,y-k,6,8,P[9]);
      oval(x,y-k,3,7,P[10]);oval(x-1,y-k-2,1,4,'#fff9bb');
      glow(x,y-k,22,31,P[9],.7);
      lamps.push([x,y-k,rand()*6]);
    }
  }
  function greenhouse(){
    const a=ri(55,141);
    for(let k=-1;k<5;k++){
      const x=a+k*159;
      oval(x,2,80,38,'#98334977');
      oval(x,2,80,38,P[4],6);oval(x,2,76,35,P[8],1);
      for(let i=0;i<4;i++) oval(x,2,19*i+9,38,P[5],2);
      box(x-77,20,154,2,P[4]);box(x-60,30,120,1,P[6]);
      stack(x-4,43,22,6,true);
      cable(x-76,-8,x+79,-3,29,k%2===0);
      fronds(x-81,-7,-1,.95);
    }
    for(let k=0;k<3;k++){
      const y=ri(90,130)+k*96;
      stack(0,y,88,12,true);
      stack(W,y,88,12,true);
      for(let i=0;i<3;i++){
        fronds(8,y+ri(-52,19),1,.95);
        fronds(W-8,y+ri(-52,19),1,.95);
      }
    }
    for(let i=0;i<19;i++){
      const x=i*35+ri(-9,9),y=ri(362,377);
      fronds(x,y,1,x>112&&x<528?.83:1.35);
    }
  }
  function needle(x,y,h,w,d=1){
    C.save(); C.translate(x,y);C.scale(1,d);
    box(-w,-h,w*2,h,P[4]);
    box(-w+2,-h,w*2-4,h,P[5]);
    box(-w+2,-h,w*.67,h,P[6]);
    for(let j=8;j<h;j+=7){
      box(-w,-j,2*w,2,P[4]);
      for(let i=-w+3;i<w-3;i+=4)box(i,-j+3,1,2,pick([P[3],P[5],P[6],P[7],P[10]]));
    }
    for(const s of [-1,1])box(s*(w-2),-h,1,h,P[7]);
    box(-w-2,-h-2,w*2+4,4,P[4]);
    box(-w-1,-h-2,w*2+2,1,P[8]);
    poly(P[4],-w-1,-h,0,-h-w*1.5,w+1,-h);
    poly(P[6],-w,-h,0,-h-w*1.5,-2,-h);
    box(0,-h-w*2.1,1,w,P[8]);
    box(-1,-h-w*2.1,3,3,'#fff3b4');
    glow(0,-h-w*2.1,10,11,P[10],.5);
    C.restore();
  }
  function sky(){
    for(let i=0;i<4;i++){
      const x=ri(76,117)+i*150;
      oval(x,-18,72,55,P[4],5);oval(x,-18,72,55,P[7],1);oval(x,-18,65,48,P[8],1);
      for(let j=-2;j<=2;j++){
        needle(x+j*17,-3,ri(9,28),ri(5,10),-1);
      }
      needle(x,-7,33,13,-1);
    }
    for(const s of [-1,1]){
      const x=s===1?0:W;
      for(let i=0;i<4;i++){
        const y=i*89;
        oval(x,y,24,58,P[4],4);oval(x,y,27,58,P[8],1);
        oval(x,y,17,51,P[7],1);
        lamp(x+21*s,y+36);
        needle(x+s*4,y,ri(32,69),11,-1);
      }
      for(let i=0;i<10;i++)needle(x+s*(10+i*15),376,ri(22,45),ri(6,12));
      needle(x+s*41,360,32,12);
      cable(x+s*41,325,x+s*260,355,17,true);
      cable(x+s*41,325,x+s*180,377,15);
    }
    needle(320,365,26,7);
    for(let i=0;i<5;i++)oval(320,402,157+i*22,65+i*2,i%2===0?P[4]:P[8],i%2===0?3:1);
  }
  function wheel(x,y,k){
    C.save();C.translate(x,y);
    for(let i=0;i<24;i++){
      C.rotate(TAU/24);
      box(-2,-k-4,5,6,P[4]);box(-2,-k-5,4,2,P[6]);
      if(i%4===0){
        box(-3,-k,7,k,P[4]);box(-2,-k,1,k,P[8]);
      }
    }
    oval(0,0,k,k,P[4],7);oval(0,0,k-3,k-3,P[8],1);
    oval(0,0,k*.37,k*.37,P[4]);oval(0,0,k*.32,k*.32,P[8],1);oval(0,0,k*.17,k*.17,P[6]);
    C.restore();
  }
  function shelf(x,y,w,d){
    box(x,y,w,d,P[4]);
    for(let j=2;j<d-4;j+=11){
      box(x+2,y+j+8,w-3,1,P[7]);
      for(let i=3;i<w-4;i+=5){
        box(x+i,y+j,4,7,pick([P[5],P[6],P[6],P[7]]));
        box(x+i,y+j,4,1,pick([P[7],P[8]]));
        box(x+i+1,y+j+3,2,1,P[4]);
      }
    }
    for(const u of [x,x+w-3]){
      box(u,y,3,d,P[4]);box(u,y,1,d,P[8]);
      box(u-1,y+d-4,5,3,P[8]);
    }
  }
  function archive(){
    for(let i=0;i<9;i++){
      const x=i*78;
      shelf(x,-8,78,ri(31,43));
      if(i%2===0)wheel(x+30,1,30);
      lamp(x+78,37);
      cable(x,-7,x+85,2,29);
    }
    for(const x of [-4,612]){
      for(let i=0;i<4;i++)shelf(x,41+i*71,32,71);
      for(let i=0;i<3;i++){
        const y=ri(41,109)+i*99;
        wheel(x+16,y,24);
        lamp(x+16,y,true);
      }
    }
    for(let i=0;i<9;i++){
      const x=i*78;
      shelf(x,ri(323,340),78,46);
      if(i%2===1)wheel(x+17,360,26);
    }
    wheel(320,366,39);
  }
  function edges(){
    // Water and foam behind the foreground props.
    if(z<2){
      for(let i=0;i<72;i++){
        const x=ri(0,W),y=ri(8,H);
        const c=pick([P[7],P[3],P[2]]);
        const u=ri(2,17);
        if(ri(1,5)===5)oval(x,y,u,Math.max(1,u*.3),c+'48',1,.5,3.7);
        else box(x,y,u,1,c+'46');
      }
    }
    if(z===0)docks();
    if(z===1)greenhouse();
    if(z===2)sky();
    if(z===3)archive();
    if(z!==1){
      for(let i=0;i<10;i++){
        const x=ri(0,191),s=rand()>.5;
        fronds(s?x:W-x,ri(363,376),1,x<55?.98:.69);
      }
    }
    for(const [x,y] of lamps){
      glow(x,y,19,23,P[10],.52);
      glow(x,y,8,13,P[10],.3);
      if(y<51 && z<2){
        glow(x,y+21,8,28,P[10],.15);
        for(let i=0;i<7;i++)box(x+ri(-6,2),y+ri(10,44),ri(1,6),1,P[10]+'5c');
      }
    }
    for(const x of [0,W])for(const y of [0,H])glow(x,y,170,96,P[4],.66);
    box(0,0,W,35,gradient(0,0,0,35,P[4]+'78',P[4]+'00'));
    box(0,H-40,W,40,gradient(0,H-40,0,H,P[4]+'00',P[4]+'b4'));
  }
  // The title whale passes below the tracks. The flukes and pectoral fins
  // have their own poses, so the silhouette beats as it crosses the shoals.
  function bakeWhale(){
    const original=C;
    const cn=document.createElement('canvas');
    cn.width=168; cn.height=96*8;
    C=cn.getContext('2d');
    for(let j=0;j<8;j++){
      const q=j/7;
      C.save();C.translate(0,96*j);
      const ink='#050c21';
      poly(ink,39,39,55,32,67,20+9*q,84,7+20*q,89,7+20*q,80,19+12*q,61,37,58,46);
      poly(ink,1,47,5,41,15,37,29,34,43,33,56,34,79,39,108,44,125,43,136,45,
        139,50,124,50,105,52,79,58,57,65,33,63,14,59,6,55,1,50);
      poly(ink,34,57,55,55,76,71,98,90-19*q,84,89-19*q,59,80-12*q);
      poly(ink,130,46,143,34+6*q,160,28+14*q,155,39+7*q,144,48,153,55-5*q,
        160,68-15*q,144,62-7*q,130,50);
      stroke('#307892',1,5,43,17,37,29,35,45,34,65,37);
      stroke('#15405a',1,8,48,17,43,31,42,38,43,20,47);
      stroke('#12304e',2,42,59,55,66,66,75-8*q,82,85-18*q);
      for(let i=0;i<16;i++)box(11+i*4,38+(i*7)%6,2,1,'#28677a');
      C.restore();
    }
    C=original;
    return cn;
  }
  function passingWhale(t){
    if(!whale)whale=bakeWhale();
    const stop=z===2 && r===1;
    const x=stop?round(409+110*cos(t*.11)):round(815-((t*19+267+r*198)%1300));
    if(x<4||x>820)return;
    const y=round((stop?108:109+45*(r%4))+sin(t*.43)*8+cos(t*.19)*6);
    const cel=round(3.5+3.5*sin(t*1.7));
    C.globalAlpha=stop?.43:.29;
    const w=stop?210:168,h=stop?120:96;
    C.drawImage(whale,0,cel*96,168,96,x-w,y-h/2,w,h);
  }
  function prepare(zone,room){
    if(plate && z===zone && r===room)return;
    z=zone; r=room;
    seed=28187+42*r+731*z;
    C=canvas(); P=palettes[z];
    lamps=[];
    ground();
    refract();
    edges();
    plate=C.canvas;
    flakes=Array.from({length:65},()=>[rand()*W,rand()*H,rand()*TAU,ri(3,12)]);
    schools=Array.from({length:4},(_,i)=>({
      side:i%2===0?1:-1,
      base:ri(0,W),
      depth:ri(80,286),
      speed:ri(19,34),
      swarm:Array.from({length:ri(5,9)},()=>[ri(-36,36),ri(-15,15),rand()*TAU])
    }));
    foam=Array.from({length:22},()=>[ri(32,606),ri(57,311),rand()*TAU]);
  }
  function life(t,progress){
    const light=P[3],ink=P[4];
    if(z===0||(z===2&&r<5))passingWhale(t);
    for(const f of schools){
      const dir=f.side;
      const x0=(f.base+t*f.speed)%(W+110)-55;
      const y0=f.depth+21*sin(t*.53+f.base);
      for(const [a,b,k] of f.swarm){
        const x=round((dir===1?x0:W-x0)+a+sin(t+k)*3);
        const y=round(y0+b+2*sin(t*3+k));
        if(x<20||x>620)continue;
        const w=sin(t*9+k);
        C.globalAlpha=.44;
        box(x-3,y,6,1,ink);
        box(x-2,y-1,4,3,ink);
        box(x-4*dir,y+round(w),1,1,ink);
        box(x-5*dir,y-1+round(w),1,3,ink);
        C.globalAlpha=.35;
        box(x+dir,y-1,1,1,light);
      }
    }
    if(z!==2)for(const [a,b,k] of foam){
      const m=(t*.44+k)%1;
      const w=1+11*m,y=b-m*3;
      C.globalAlpha=sin(m*Math.PI)*.32;
      box(a-w*.4,y+1,w*.8,1,light);
      box(a-w,y,w*.4,1,light);
      box(a+w*.5,y,w*.55,1,light);
      box(a-3,y-3,w*.6,1,light);
    }
    for(const [a,b,k,v] of flakes){
      const x=round(a+sin(t*.73+k)*6);
      const y=round(H-(b+t*v)%H);
      const m=sin(t*1.43+k);
      C.globalAlpha=.36+.31*m;
      box(x,y,1,1,light);
      if(z===2&&r===0){
        C.globalAlpha=.19;
        box(x,H-(b+t*v*13)%H,1,v,light);
      }
      if(m>.88&&k<3){
        C.globalAlpha=(m-.88)*3;
        box(x-1,y,3,1,light);
        box(x,y-1,1,3,light);
      }
      if(k<.75 && z<2){
        box(x+1,y+3,2,1,light);
        box(x+3,y+1,1,2,light);
        box(x,y+1,1,2,light);
        box(x+1,y,2,1,light);
      }
    }
    for(const [x,y,k] of lamps){
      const m=sin(t*2.6+k)*.5+.5;
      C.globalAlpha=m*.19;
      box(x-2,y-3,4,6,'#fff7b5');
      box(x-5,y,10,1,'#fff7b5');
      if(z===2||y>300)continue;
      for(let i=1;i<4;i++){
        C.globalAlpha=(.24+.19*m)/i;
        box(x-2+3*sin(t*3+i*2+k),y+14+i*5,5,1,P[10]);
      }
    }
    if(z===3){
      const radius=r===5?1.43:1;
      const uy=111+abs(320-lightX)*.065;
      for(let i=0;i<48;i++){
        const a=t*.092+TAU*i/48;
        const d=radius*(60+10*sin(t+i*2));
        C.globalAlpha=.47+.32*sin(i+progress*5);
        box(lightX+d*cos(a),uy+d*sin(a),1,1,P[10]);
      }
    }
  }
  function draw(ctx,zone,room,t,progress=0){
    prepare(zone,room);
    C=ctx;
    C.save();
    C.scale(2,2);C.imageSmoothingEnabled=false;
    C.drawImage(plate,0,0);
    life(t,progress);
    C.restore();
  }
  window.SeaWorld={draw,prepare};
})();
