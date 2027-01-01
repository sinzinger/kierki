/* The scene behind the table: one fragment shader with a world for each kind of round. */
const World = (() => {
  const MODES = ['menu', 'tricks', 'hearts', 'queens', 'men', 'king', 'seventh', 'robber', 'trump', 'lottery'];
  const FS = `precision highp float;
uniform vec2 R;uniform float T,open,hit,prog;uniform int m;uniform int tr;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return v;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.3536;vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float dia(vec2 p){p=abs(p);return p.x*1.25+p.y-.5;}
float suitD(vec2 p,int s){
 if(s==1)return heart(p*1.3+vec2(0,.55))/1.3;
 if(s==2)return dia(p);
 float stem=max(abs(p.x)-.05-.12*max(-p.y-.2,0.),max(p.y,-p.y-.5));
 if(s==0)return min(heart(vec2(p.x,-p.y)*1.4+vec2(0,.5))/1.4,stem);
 return min(min(length(p-vec2(0,.22)),length(vec2(abs(p.x),p.y)-vec2(.22,-.08)))-.19,stem);}
vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float n=h1(i+g);vec2 o=g+vec2(n,h1(i+g+9.1))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);float r=length(p),a=atan(p.y,p.x);vec3 c=vec3(0);
 if(m==0){ // menu: a slow wheel of the four suits on deep red
  vec2 q=ro(T*.03)*p;float w=sin(atan(q.y,q.x)*12.+sin(r*5.-T*.4)*.6);
  c=mix(vec3(.30,.02,.06),vec3(.47,.04,.09),smoothstep(-.1,.1,w));
  vec2 g=q*3.2;vec2 id=floor(g);vec2 f=fract(g)-.5;int s=int(mod(id.x+id.y*2.,4.));
  float d=suitD(ro(-T*.03)*f*1.9,s);c=mix(c,c*1.45+vec3(.05,.02,0),smoothstep(.02,-.02,d)*smoothstep(.2,1.1,r));
  c+=vec3(.9,.42,.12)*.22*exp(-r*2.4);
 }else if(m==1){ // whirlpool
  float sw=a+1.1/(r+.13)+T*.55;vec2 q=vec2(cos(sw),sin(sw))*(r*3.+.4);
  float n=fb(q*1.7+T*.12),f=fb(q*4.+n*2.);
  c=mix(vec3(.0,.09,.14),vec3(.02,.36,.42),n*1.2);
  c+=vec3(.62,.93,.93)*pow(smoothstep(.45,.85,f),2.)*(.35+hit);
  float arm=pow(.5+.5*sin(sw*3.+n*3.),6.);c+=vec3(.2,.7,.72)*arm*.28;
  c*=smoothstep(-.02,.42+hit*.2,r)*.95+.05;
 }else if(m==2){ // inside a heartbeat
  float t=fract(T*.9),b=exp(-t*7.)+.6*exp(-fract(t-.24)*9.)*step(.24,t);b+=hit*1.5;
  vec2 q=p*(1.25-b*.09)+vec2(0,.52);float d=heart(q)+.05*fb(p*4.+T*.2);
  float wv=.5+.5*sin(d*24.-T*3.4);
  c=mix(vec3(.12,.0,.03),vec3(.55,.02,.09),wv*exp(-abs(d)*1.3));
  c+=vec3(1.,.13,.2)*exp(-abs(d)*16.)*(.45+b);
  float v=fb(p*3.+vec2(0,T*.1));c+=vec3(.5,.02,.05)*pow(1.-abs(v*2.-1.),9.)*.55*(1.+b);
  c*=d<0.?.55+.3*b:1.;
 }else if(m==3){ // under the ice, aurora behind
  vec2 q=p*2.6;vec2 v=vor(q+fb(q)*.35);float e=v.y-v.x;
  float au=fb(vec2(p.x*2.+T*.07,p.y*.6-T*.05));
  c=mix(vec3(.03,.13,.27),vec3(.10,.42,.58),au);c+=vec3(.15,.75,.62)*pow(max(0.,sin(p.x*3.+au*7.+T*.2)),5.)*.35;
  c+=vec3(.75,.95,1.)*smoothstep(.07,.0,e)*(.55+hit*1.4);c+=vec3(.5,.8,.95)*smoothstep(.3,0.,e)*.16;
  c+=.12*step(.986,h1(floor(p*90.)))*(.5+.5*sin(T*3.+h1(floor(p*90.))*900.));
 }else if(m==4){ // thunderstorm
  float n=fb(p*2.2+vec2(T*.16,-T*.03)),k=fb(p*3.4+n*2.4-T*.08);
  float cell=floor(T*.55),ph=fract(T*.55),fl=step(.45,h1(vec2(cell,3.)))*exp(-ph*9.)*(.6+.4*sin(ph*90.))+hit*1.3;
  c=mix(vec3(.05,.07,.13),vec3(.34,.39,.52),k*k*1.5);
  c+=vec3(.55,.65,1.)*fl*pow(k,2.)*1.3;
  float x=(h1(vec2(cell,7.))-.5)*1.3,bx=x+(fb(vec2(p.y*3.,cell))-.5)*.7+(ns(vec2(p.y*22.,cell))-.5)*.05;
  c+=vec3(.8,.88,1.)*fl*(.007/(abs(p.x-bx)+.004));
  vec2 q=ro(-.16)*p*vec2(150.,4.);q.y+=T*7.;c+=.11*smoothstep(.93,1.,h1(floor(q)))*vec3(.7,.8,1.);
 }else if(m==5){ // furnace
  vec2 q=vec2(p.x*2.1,p.y*1.5-T*.55);float n=fb(q+fb(q*1.7+T*.2)*1.5);
  float y=p.y/(R.y/min(R.x,R.y))+.5,v=n*1.35-y*.62+hit*.35-.12*exp(-r*r*9.);
  c=vec3(1.5,.42,.07)*smoothstep(.12,.62,v)+vec3(1.,.72,.2)*smoothstep(.48,.95,v)+vec3(.09,.015,.01);
  c*=.72;
 }else if(m==6){ // clockwork; the hand shows how far the deal has gone
  c=mix(vec3(.02,.13,.13),vec3(.04,.24,.22),fb(p*2.));
  for(int i=0;i<4;i++){float fi=float(i);vec2 o=i==0?vec2(-.62,.42):i==1?vec2(.66,.3):i==2?vec2(-.55,-.52):vec2(.6,-.5);float rr=.27+.06*mod(fi,2.);
   vec2 q=p-o;float A=atan(q.y,q.x)+(mod(fi,2.)*2.-1.)*floor(T*2.)*.09+(mod(fi,2.)*2.-1.)*.09*smoothstep(0.,.25,fract(T*2.)),D=length(q);
   float tt=rr+.022*smoothstep(-.3,.3,sin(A*16.));float g=smoothstep(.006,0.,D-tt)*smoothstep(-.006,0.,D-rr*.68);
   g=max(g,smoothstep(.006,0.,abs(sin(A*2.5))*D-.02)*step(D,rr*.7));c=mix(c,vec3(.62,.41,.14)*(.55+.45*sin(A+D*9.)),g*.72);}
  float ring=smoothstep(.007,0.,abs(r-.43)-.006);c=mix(c,vec3(.95,.72,.32),ring);
  float seg=6.28318/13.,ang=mod(1.5708-a,6.28318),tk=abs(mod(ang+seg*.5,seg)-seg*.5)*r;c=mix(c,vec3(.95,.72,.32),smoothstep(.006,0.,tk-.004)*step(.37,r)*step(r,.43));
  for(int i=0;i<3;i++){float t=i==0?3.:i==1?7.:13.;float A=t*seg;vec2 o=vec2(sin(A),cos(A))*.43;c=mix(c,vec3(1.,.2,.12)*(1.+.35*sin(T*5.)),smoothstep(.012,0.,length(p-o)-.026));}
  float H=prog*seg;vec2 d=vec2(sin(H),cos(H));float al=dot(p,d),ac=abs(dot(p,vec2(d.y,-d.x)));c=mix(c,vec3(1.,.9,.65),smoothstep(.005,0.,ac-.009*(1.-al*2.1))*step(0.,al)*step(al,.4));
  c+=vec3(1.,.5,.15)*hit*.35*exp(-abs(r-(.9-hit*.9))*12.);
 }else if(m==7){ // the robber: a black hole that pulls everything in, with a torn signal
  float gl=step(.93,h1(vec2(floor(p.y*22.),floor(T*7.))))*(.05+hit*.25);p.x+=gl;r=length(p);a=atan(p.y,p.x);
  vec2 q=p;q.y*=1.9;q=ro(.35)*q;float rq=length(q),sw=atan(q.y,q.x)+1.6/(rq+.1)-T*.9;
  float n=fb(vec2(cos(sw),sin(sw))*2.2+rq*4.);
  float disk=smoothstep(.22,.34,rq)*exp(-(rq-.3)*2.6);
  c=mix(vec3(.02,.75,.32),vec3(1.,.12,.45),smoothstep(.35,.65,fb(vec2(cos(sw),sin(sw))*1.1+rq*3.)))*disk*pow(n*1.7,2.2)*(1.05+hit);
  c+=vec3(.85,1.,.8)*.012/(abs(r-.235)+.012)*.6;c*=smoothstep(.2,.235,r);
  c+=.55*step(.991,h1(floor((p*(1.+.2/(r+.1)))*150.)));c+=vec3(.0,.6,.25)*step(.04,gl)*.4;
 }else if(m==8){ // trumps: sunburst in the colour of the trump suit
  vec3 A=vec3(.50,.27,.05),B=vec3(.78,.47,.09);
  if(tr==0){A=vec3(.05,.07,.25);B=vec3(.12,.17,.46);}if(tr==1){A=vec3(.42,.02,.10);B=vec3(.70,.07,.18);}if(tr==2){A=vec3(.62,.24,.01);B=vec3(.90,.44,.05);}if(tr==3){A=vec3(.01,.22,.12);B=vec3(.04,.42,.23);}
  c=mix(A,B,smoothstep(-.06,.06,sin(a*14.+T*.22)));
  if(tr>=0){for(int i=0;i<3;i++){float z=fract(float(i)/3.+T*.05);float d=suitD(p/(.3+z*2.4),tr);c+=vec3(1.,.8,.4)*.35*smoothstep(.018,0.,abs(d)-.004)*sin(z*3.14159);}}
  c+=vec3(1.,.78,.35)*exp(-r*3.2)*(.3+hit*.8);
 }else{ // lottery: big top from inside
  float s=sin(a*12.+T*.05);c=mix(vec3(.52,.05,.10),vec3(.86,.62,.42),smoothstep(-.05,.05,s))*mix(.75,.4,smoothstep(0.,1.1,r));
  c*=.72+.28*smoothstep(0.,.5,abs(s));
  for(int i=0;i<3;i++){float q=.36+float(i)*.27,n=22.+float(i)*14.,A=a*n/6.28318;float k=floor(A);vec2 o=vec2(cos((k+.5)/n*6.28318),sin((k+.5)/n*6.28318))*q;float on=.45+.55*step(.5,fract(k*.5+floor(T*2.2)*.5));c+=vec3(1.,.82,.42)*.0016/(dot(p-o,p-o)+.0011)*on*.4;}
  c+=vec3(1.,.8,.4)*hit*.3;
 }
 float vg=length((gl_FragCoord.xy/R-.5)*vec2(1.,1.1));c*=1.-.55*smoothstep(.28,.8,vg);
 float w=open*1.6-r+(.12*(ns(p*7.)-.5));c*=smoothstep(0.,.12,w);c+=vec3(1.,.8,.5)*exp(-abs(w)*22.)*step(open,.98)*step(.02,open)*.6;
 gl_FragColor=vec4(c,1);}`;
  let gl, U, cv, mode = 0, trump = -1, prog = 0, hit = 0, openAt = 0, t0 = performance.now(), still = false, scale = 1, slow = 0, dead = false;
  function init(canvas, reduced) {
    cv = canvas; still = reduced; gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { dead = true; return; } gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['R', 'T', 'open', 'hit', 'prog', 'm', 'tr'].map(n => [n, gl.getUniformLocation(P, n)]));
    cv.addEventListener('webglcontextlost', () => { dead = true; });
    resize();
  }
  function resize() { // the scene is soft, so it is drawn small and scaled up
    if (!cv) return; const w = innerWidth, h = innerHeight, k = Math.min(1, 900 / Math.max(w, h)) * scale;
    cv.width = Math.max(2, w * k | 0); cv.height = Math.max(2, h * k | 0); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  }
  function frame(now, dt) {
    if (dead) return;
    if (dt > 34) { if (++slow > 40 && scale > .4) { scale *= .75; slow = 0; resize(); } } else slow = Math.max(0, slow - 1);
    hit *= Math.exp(-dt / 380);
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, still ? 4 : ((now - t0) / 1000) % 3600);
    gl.uniform1f(U.open, still ? 1 : Math.min(1, Math.max(0, (now - openAt) / 1100))); gl.uniform1f(U.hit, still ? 0 : hit);
    gl.uniform1f(U.prog, prog); gl.uniform1i(U.m, mode); gl.uniform1i(U.tr, trump); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { init, resize, frame, set(name, t = -1) { const m = MODES.indexOf(name); if (m !== mode || t !== trump) { mode = m; trump = t; openAt = performance.now(); } },
    pulse(v) { hit = Math.min(1.6, hit + v); }, progress(v) { prog = v; } };
})();
