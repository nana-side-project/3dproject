// Lagoon: seabed colour through the water, moving waves, mirrored sky, sun or moon glitter, foam at the edge and on the far reef.
import * as THREE from 'three'
import { SH_GLSL, PUV } from './sky.js'
import { U, SHW, SHR } from './light.js'
export const SEA = -.30
export function waterGeometry(nx = 170, ny = 210) {
  const p = new Float32Array(nx * ny * 3), ix = []
  for (let j = 0; j < ny; j++) { const t = j / (ny - 1), y = 1.9 + 7 * t + 900 * Math.pow(t, 4.2); for (let i = 0; i < nx; i++) { const s = i / (nx - 1) * 2 - 1, w = 13 + y * 1.15, k = (j * nx + i) * 3; p[k] = Math.sign(s) * Math.pow(Math.abs(s), 1.25) * w; p[k + 1] = SEA; p[k + 2] = -y; if (i && j) ix.push(k / 3, k / 3 - 1, k / 3 - nx - 1, k / 3, k / 3 - nx - 1, k / 3 - nx) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); return g
}
const WAVES = /* glsl */`
// direction (towards the beach), length, height; crests are sharper than troughs
const vec4 WV[7]=vec4[7](vec4(.10,.995,4.6,.034),vec4(-.34,.940,2.9,.024),vec4(.42,.907,1.9,.017),vec4(-.10,.995,1.23,.0115),vec4(.62,.785,.83,.0075),vec4(-.58,.815,.57,.0052),vec4(.22,.975,.39,.0036));
vec3 waves(vec2 p,float t,float fw){ vec3 r=vec3(0.); for(int i=0;i<7;i++){ vec4 w=WV[i]; float k=6.2831853/w.z, ph=dot(p,w.xy)*k-t*sqrt(9.8*k)*.62+sin(dot(p,w.yx*vec2(1.,-1.))*k*.31+float(i)*1.9+t*.13)*1.15; float a=w.w*exp(-fw*fw/(w.z*w.z)*9.); float s=sin(ph), c=cos(ph), e=exp(s-1.)*1.55; r+=vec3(a*(e-.72),a*k*c*e*w.xy); } return r; }`
export function waterMaterial(tex, pano, hmap, hbox, sun) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
    uniforms: { ...U, uSoft: U.uSoft, nt: { value: tex }, pano: { value: pano }, hm: { value: hmap }, hb: { value: hbox }, sm: { value: null }, smM: { value: sun.shadow.matrix }, uNight: { value: 0 } },
    vertexShader: /* glsl */`uniform float time; varying vec3 w; ${WAVES} void main(){ w=(modelMatrix*vec4(position,1.)).xyz; float d=-w.z; w.y+=waves(w.xz,time,.02+d*d*.0016).x*smoothstep(2.6,6.,d); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: /* glsl */`${SH_GLSL} uniform float time,uSoft; uniform sampler2D nt,pano,hm,sm; uniform vec4 hb; uniform mat4 smM; uniform vec3 uLitDir,uLitE,uHazeC; varying vec3 w; ${WAVES}
      float sst(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
      float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      float f3(vec2 p){ return .57*n2(p)+.29*n2(p*2.1+7.)+.14*n2(p*4.3+3.); }
      ${PUV} vec3 look(vec3 d,float l){ return textureLod(pano,puv(d),l).rgb; }
      void main(){ vec3 Vv=cameraPosition-w; float dist=length(Vv); Vv/=dist; float far=-w.z; vec2 p=w.xz; float fw=length(fwidth(p));
        vec3 wv=waves(p,time,fw); float t=time;
        // two sheets of ripples from the texture, fading out before they turn to noise
        vec2 r1=texture2D(nt,p*.55+t*vec2(.012,.034)).xy-.5, r2=texture2D(nt,p.yx*.21+t*vec2(.021,-.008)).xy-.5; float rf=1./(1.+fw*fw*60.); vec2 rip=(r1*.42+r2.yx*.34)*rf;
        vec2 slope=wv.yz+rip*.62; vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
        // depth: the real beach close in, then a lagoon floor with sand bars and coral heads, and a drop behind the reef
        vec2 hu=(p-hb.xy)*hb.zw; float gd=SEA_Y-texture2D(hm,hu).a, coarse=f3(p*vec2(.045,.085)+3.), pat=f3(p*vec2(.16,.30));
        float lag=.42+(far-6.)*.058+(coarse-.5)*(1.1+far*.012); lag=max(lag,.32); float reef=sst(74.,104.,far+(coarse-.5)*46.); lag=mix(lag,24.,reef);
        float inside=sst(8.6,6.4,far)*step(abs(p.x),13.6); float dep=max(mix(lag,gd,inside),0.); dep+=wv.x*.6;
        float coral=sst(.56,.70,pat*.6+coarse*.45)*sst(7.,16.,far)*(1.-reef);
        vec3 bed=mix(vec3(.60,.57,.45),vec3(.16,.17,.085),coral*.78);
        // light nets on a shallow bed
        vec2 cp=p*2.1+slope*3.; float ca=abs(n2(cp+t*vec2(.25,.1))-n2(cp*1.13+4.-t*vec2(.16,.22))); ca=pow(1.-min(ca*2.4,1.),5.)*exp(-dep*1.1)*rf*sst(.06,.25,dep);
        vec4 sc=smM*vec4(w+vec3(0.,.02,0.),1.); vec3 q=sc.xyz/sc.w; float sh=1.; if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xy,vec2(1.)))){ sh=0.; q.xy+=slope*.004; float ph=hh(gl_FragCoord.xy)*6.28; for(int i=0;i<4;i++){ float a=ph+float(i)*1.5708; sh+=step(q.z-.0004,texture2D(sm,q.xy+vec2(cos(a),sin(a))*(.0010+.0007*float(i))).r); } sh*=.25; }
        float nl=max(uLitDir.y,0.); vec3 up=skyE(vec3(0.,1.,0.)), E=uLitE*nl*.92*sh+up*.9;
        vec3 K=vec3(1.05,.105,.072); float path=dep*(1.5+1./max(uLitDir.y*.6+.4,.3)); vec3 Tr=exp(-K*path);
        vec3 body=vec3(.008,.125,.165)*(1.-exp(-vec3(.30,.34,.42)*dep));                    // light the water itself sends back
        vec3 col=(bed*Tr*(up*.9+uLitE*nl*.92*sh*(1.+ca*2.6-.35*exp(-dep)*rf))+body*E*1.45)*.3183;
        // wave shape: faces turned to the viewer let more of the lit water through, backs mirror the sky
        float face=dot(slope,normalize(Vv.xz)); col*=1.+clamp(face*3.4,-.42,.75);
        float c0=max(dot(N,Vv),0.), F=.02+.98*pow(1.-c0,5.); F*=mix(.75,.26,sst(4.,30.,dist)); F=min(F,.42);
        vec3 R=reflect(-Vv,N); R.y=abs(R.y)+.05+.10*sst(5.,60.,dist); R=normalize(R); vec3 refl=look(R,2.5+2.*sst(2.,20.,dist));
        float streak=f3(p*vec2(.055,.40)+t*vec2(.01,.05)); F*=.62+.80*sst(.30,.75,streak);  // wind lanes
        col=mix(col,refl,F);
        // the sun or moon on the water: a broad sheen and single sparks
        vec3 H=normalize(uLitDir+Vv); float rough=.16+.10*sst(5.,80.,dist), a2=rough*rough*rough*rough, nh=max(dot(N,H),0.), dd=nh*nh*(a2-1.)+1.; float spec=a2/(3.1416*dd*dd)*.25*(.02+.98*pow(1.-max(dot(H,Vv),0.),5.));
        vec2 g1=texture2D(nt,p*1.9+t*vec2(.05,.09),-1.).xy-.5, g2=texture2D(nt,p*1.37-t*vec2(.07,.03),-1.).yx-.5; vec3 Ng=normalize(vec3(-slope.x-(g1.x+g2.x)*.55,1.,-slope.y-(g1.y+g2.y)*.55)); float gl=pow(max(dot(Ng,H),0.),900.)*3.2;
        col+=uLitE*sh*min(spec*.9+gl*(.25+F),9.);
        // small bright skylights on ripples that tip towards the high sky
        float tip=pow(max(dot(Ng,normalize(Vv+vec3(0.,1.25,0.))),0.),220.); col+=skyE(vec3(0.,1.,0.))*.3183*tip*.45*(.3+streak)*exp(-dist*.02);
        // foam: lace that comes and goes at the edge, a white line where the swell breaks on the reef
        float swash=dep-.030-.022*sin(t*.7+p.x*.8+2.*n2(p*vec2(.7,.3))), lace=f3(p*7.+vec2(0.,t*.25)), fo=sst(.075,.0,abs(swash)-.012)*sst(.34,.66,lace+.18*sst(.04,.0,abs(swash))); fo+=sst(.10,.16,dep)*sst(.34,.20,dep)*sst(.60,.74,f3(p*vec2(2.2,5.)+vec2(0.,t*.5)))*.12;
        float br=sst(.10,.0,abs(reef-.35))*sst(.42,.70,f3(vec2(p.x*.10,p.y*.05+t*.06)))*step(40.,far); fo=clamp(fo+br*.9,0.,1.); col=mix(col,vec3(.80,.84,.85)*E*.3183*1.1,fo);
        col=mix(col,uHazeC,1.-exp(-max(0.,dist-40.)*.00085));
        float al=max(sst(.0,.20,dep)*.97,fo*.9); al*=sst(.0,.012,dep+.004); gl_FragColor=vec4(col,al); }`.replaceAll('SEA_Y', SEA.toFixed(2)) })
}
