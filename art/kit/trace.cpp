// Sun-independent light data, traced once per mesh: what fraction of the light reaching a point comes from open sky,
// from the ground and from neighbours, and from which side the sky comes. No sun, no sky colour and no time of day in here.
// usage: trace occluders.bin queries.bin out.bin rays [threads] [eps: how far off the surface a ray starts, m]
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <thread>
#include <atomic>
struct V{float x,y,z;}; static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} static V norm(V a){float l=sqrtf(dot(a,a));return a*(1/(l>1e-12f?l:1e-12f));}
struct T{V a,b,c,col;float cls;};            // cls bit0 ground, bit1 closed surface
struct Q{V p,n;float mode;};                 // mode 0 normal side, 1 whole sphere (leaves, probes)
struct N{float lo[3],hi[3];int l,r;};        // leaf: l=start, r=-count
std::vector<T> t; std::vector<int> id; std::vector<N> nd;
static float ax(const V&v,int k){return (&v.x)[k];}
int build(int s,int e){ N n; for(int k=0;k<3;k++){n.lo[k]=1e9;n.hi[k]=-1e9;} float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
 for(int i=s;i<e;i++){auto&q=t[id[i]];for(int k=0;k<3;k++){float a=ax(q.a,k),b=ax(q.b,k),c=ax(q.c,k);n.lo[k]=std::min({n.lo[k],a,b,c});n.hi[k]=std::max({n.hi[k],a,b,c});float m=(a+b+c)/3;cl[k]=std::min(cl[k],m);ch[k]=std::max(ch[k],m);}}
 int me=nd.size(); nd.push_back(n); if(e-s<=4){nd[me].l=s;nd[me].r=-(e-s);return me;}
 // binned surface-area split
 float best=1e30;int bk=-1,bb=0;const int B=12;
 for(int k=0;k<3;k++){float w=ch[k]-cl[k];if(w<1e-9)continue;int c[B]={0};float lo[B][3],hi[B][3];for(int b=0;b<B;b++)for(int j=0;j<3;j++){lo[b][j]=1e9;hi[b][j]=-1e9;}
  for(int i=s;i<e;i++){auto&q=t[id[i]];int b=std::min(B-1,int(((ax(q.a,k)+ax(q.b,k)+ax(q.c,k))/3-cl[k])/w*B));c[b]++;for(int j=0;j<3;j++){lo[b][j]=std::min({lo[b][j],ax(q.a,j),ax(q.b,j),ax(q.c,j)});hi[b][j]=std::max({hi[b][j],ax(q.a,j),ax(q.b,j),ax(q.c,j)});}}
  auto area=[&](int a,int z,int&cnt){float l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};cnt=0;for(int b=a;b<z;b++){cnt+=c[b];for(int j=0;j<3;j++){l[j]=std::min(l[j],lo[b][j]);h[j]=std::max(h[j],hi[b][j]);}}if(!cnt)return 0.f;float x=h[0]-l[0],y=h[1]-l[1],z_=h[2]-l[2];return x*y+y*z_+z_*x;};
  for(int b=1;b<B;b++){int c0,c1;float a0=area(0,b,c0),a1=area(b,B,c1);if(!c0||!c1)continue;float f=a0*c0+a1*c1;if(f<best){best=f;bk=k;bb=b;}}}
 int m;if(bk<0)m=(s+e)/2;else{float w=ch[bk]-cl[bk];m=std::partition(id.begin()+s,id.begin()+e,[&](int i){auto&q=t[i];return std::min(B-1,int(((ax(q.a,bk)+ax(q.b,bk)+ax(q.c,bk))/3-cl[bk])/w*B))<bb;})-id.begin();}
 int l=build(s,m),r=build(m,e);nd[me].l=l;nd[me].r=r;return me;}
static int hit(V o,V d,float&best,bool&back){ V iv={1/d.x,1/d.y,1/d.z};int st[96],n=0,h=-1;st[n++]=0;best=1e9;
 while(n){const N&b=nd[st[--n]];float t0=0,t1=best;for(int k=0;k<3;k++){float a=(b.lo[k]-ax(o,k))*ax(iv,k),c=(b.hi[k]-ax(o,k))*ax(iv,k);if(a>c)std::swap(a,c);t0=std::max(t0,a);t1=std::min(t1,c);}if(t0>t1)continue;
  if(b.r<0){for(int i=b.l;i<b.l-b.r;i++){const T&q=t[id[i]];V e1=q.b-q.a,e2=q.c-q.a,p=cross(d,e2);float det=dot(e1,p);if(fabsf(det)<1e-14f)continue;float f=1/det;V s=o-q.a;float u=dot(s,p)*f;if(u<0||u>1)continue;V r=cross(s,e1);float v=dot(d,r)*f;if(v<0||u+v>1)continue;float w=dot(e2,r)*f;if(w>1e-5f&&w<best){best=w;h=id[i];back=det<0;}}}
  else{st[n++]=b.l;st[n++]=b.r;}} return h;}
int main(int c,char**a){auto rd=[](const char*f,auto&v){FILE*p=fopen(f,"rb");fseek(p,0,2);long n=ftell(p);rewind(p);v.resize(n/sizeof(v[0]));if(fread(v.data(),sizeof(v[0]),v.size(),p)!=v.size())exit(1);fclose(p);};
 std::vector<Q> q;rd(a[1],t);rd(a[2],q);int R=atoi(a[4]);const float E=c>6?atof(a[6]):.004f;id.resize(t.size());for(size_t i=0;i<id.size();i++)id[i]=i;nd.reserve(t.size()*2);build(0,t.size());fprintf(stderr,"tris %zu queries %zu\n",t.size(),q.size());
 const int K=10;std::vector<float> o(q.size()*K);std::atomic<size_t> nx{0};auto work=[&]{for(;;){size_t s=nx.fetch_add(256);if(s>=q.size())break;for(size_t i=s;i<std::min(s+256,q.size());i++){
  V n=norm(q[i].n),x=norm(fabsf(n.z)<.9f?cross(n,V{0,0,1}):cross(n,V{1,0,0})),y=cross(n,x);unsigned h=(unsigned)i*2654435761u;h^=h>>15;float ph=(h&65535)/65536.f,r2=((h>>16)&65535)/65536.f;bool sp=q[i].mode>.5f;
  V bn{0,0,0},nc{0,0,0};float sky=0,g=0,bk=0,gw=0;V o0=sp?q[i].p:q[i].p+n*E;
  for(int j=0;j<R;j++){float u=(j+.5f)/R,v=fmodf(j*.61803399f+ph,1.f);u=fmodf(u+r2/R,1.f);V d;if(sp){float z=1-2*u,r=sqrtf(std::max(0.f,1-z*z)),f=v*6.2831853f;d={r*cosf(f),r*sinf(f),z};}else{float r=sqrtf(u),f=v*6.2831853f,z=sqrtf(std::max(0.f,1-u));d=x*(r*cosf(f))+y*(r*sinf(f))+n*z;}
   float ds;bool back=false;int k=hit(sp?q[i].p+d*E:o0,d,ds,back);float dn=sp?std::max(0.f,-d.z):0;gw+=dn;
   if(k<0){if(d.z>0){sky++;bn=bn+d;}else{if(sp)g+=dn;else g++;}}
   else{const T&w=t[k];if(back&&((int)w.cls&2)){bk++;continue;}if((int)w.cls&1){if(sp)g+=dn;else g++;}else nc=nc+w.col;}}
  float*z=&o[i*K];if(sp){V b=bn*(2.f/R);z[0]=b.x;z[1]=b.y;z[2]=b.z;z[4]=g/std::max(gw,1e-6f);}else{V b=norm(bn);if(sky==0)b=n;z[0]=b.x;z[1]=b.y;z[2]=b.z;z[4]=g/R;}
  z[3]=sky/R;z[5]=nc.x/R;z[6]=nc.y/R;z[7]=nc.z/R;z[8]=bk/R;z[9]=0;}}};
 std::vector<std::thread> th;int nt=c>5?atoi(a[5]):3;for(int i=0;i<nt;i++)th.emplace_back(work);for(auto&x:th)x.join();FILE*f=fopen(a[3],"wb");fwrite(o.data(),4,o.size(),f);fclose(f);}
