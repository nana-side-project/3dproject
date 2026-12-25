// flat drawing of the shipped PAT 25 text (extracted from src/ocean/models.ts), with two variants for A. troschelii
const fs=require('fs');const {chromium}=require('playwright');
const src=fs.readFileSync(__dirname+'/../src/ocean/models.ts','utf8');
const body=src.split('#elif PAT == 25')[1].split('#elif PAT == 7')[0];
const line=body.split('\n').find(l=>l.includes('float b5'));
const rev=body.replace(line,'float b5 = far ? max(0.6 * (1.0 - smoothstep(0.020 - aw, 0.020 + aw, abs(z + 0.327))), 0.4 * (1.0 - smoothstep(0.018 - aw, 0.018 + aw, abs(z + 0.403)))) : 1.0 - smoothstep(0.020 - aw, 0.020 + aw, abs(z + 0.402));');
const mine=body.replace(line,line+'\n if (far) b5 = max(b5, 0.4 * (1.0 - smoothstep(0.018 - aw, 0.018 + aw, abs(z + 0.403))));');
const S=[['sergeant',body,3,1,[.88,.92,.92],[.66,.78,.70]],['oyabiccha',body,3,0,[.84,.9,.9],[.95,.82,.12]],['panamic as shipped',body,5,0,[.82,.88,.86],[.95,.85,.3]],['panamic reviewer',rev,5,0,[.82,.88,.86],[.95,.85,.3]],['panamic mark only',mine,5,0,[.82,.88,.86],[.95,.85,.3]]];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1300,height:560}});
const r=await p.evaluate(S=>{document.body.style.margin=0;const c=document.createElement('canvas');c.width=1300;c.height=560;document.body.append(c);const g=c.getContext('webgl2',{preserveDrawingBuffer:true});const out=[];
const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))out.push(g.getShaderInfoLog(x));return x};
S.forEach(([n,code,bands,edge,c1,c2],i)=>{const pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,`#version 300 es
out vec2 q;void main(){vec2 a=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;q=a;gl_Position=vec4(a,0,1);}`));
g.attachShader(pr,sh(g.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform vec3 uC1,uC2,uC3;uniform float uBands,uEdge;
void main(){float z=-q.x*.68-.14,y=q.y*.44;vec3 alb;
${code}
float r=.5*sqrt(max(0.,1.-4.*z*z)),f=z<0.?1.+z*1.15:1.-z*z*.7;if(z<-.2)r=max(r,.2-.12*smoothstep(-.2,-.48,z));
bool bod=z>-.45&&z<.5&&abs(y)<.56*r*f;float a=.084+(-.42-z)*.7,t=.18*max(0.,(-z-.62))*7.;bool tail=z<=-.42&&z>-.8&&abs(y)<a&&abs(y)>t*.3;
if(!(bod||tail))alb=vec3(.15,.3,.36);if(length(vec2(z-.34,y-.03))<.018)alb=vec3(0);o=vec4(alb,1);}`));
g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS)){out.push(n+' LINK '+g.getProgramInfoLog(pr));return}
g.useProgram(pr);const u=(k)=>g.getUniformLocation(pr,k);g.uniform3fv(u('uC1'),c1);g.uniform3fv(u('uC2'),c2);g.uniform3fv(u('uC3'),[.05,.05,.06]);g.uniform1f(u('uBands'),bands);g.uniform1f(u('uEdge'),edge);
g.viewport((i%3)*430,i<3?280:0,430,278);g.drawArrays(g.TRIANGLE_STRIP,0,4);
const px=new Uint8Array(4);const at=(z)=>{g.readPixels((i%3)*430+Math.round((-(z+.14)/.68+1)/2*430),(i<3?280:0)+145,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return px[0]};
out.push(n+' red at y~0: '+[.34,.158,.152,.04,-.003,-.116,-.167,-.243,-.31,-.327,-.365,-.403].map(z=>z+':'+at(z)).join(' '))});return out},S);
console.log(r.join('\n'));await p.screenshot({path:process.env.OUT});await b.close()})();
