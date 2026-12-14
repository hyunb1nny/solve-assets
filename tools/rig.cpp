// Orthographic relief rig. Input RGBA, 724x724. Pose units are 310 per side.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <string>
using namespace std;
constexpr int N=512,S=724,G=124;
constexpr double PI=3.141592653589793;
struct Pixel{unsigned char c[4];};
Pixel original[S][S],tex[S][S],out[N][N];
struct Vertex{float x,y;};
Vertex v[G+1][G+1];
double sq(double x){return x*x;}
double smooth(double x){x=clamp(x,0.,1.);return x*x*(3-2*x);}
double fall(double x,double y){return exp(-x*x-y*y);}
double cx,cy,dx,lip,px,py,rx,ry;
void triangle(Vertex a,Vertex b,Vertex c,double u,double t,int sign){
 double bx=b.x-a.x,by=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=bx*ey-by*ex;
 if(abs(det)<.001)return;
 int x1=max(0,(int)ceil(min({a.x,b.x,c.x}))),x2=min(N-1,(int)max({a.x,b.x,c.x}));
 int y1=max(0,(int)ceil(min({a.y,b.y,c.y}))),y2=min(N-1,(int)max({a.y,b.y,c.y}));
 for(int y=y1;y<=y2;y++)for(int x=x1;x<=x2;x++){
  double h=((x-a.x)*ey-(y-a.y)*ex)/det,k=((y-a.y)*bx-(x-a.x)*by)/det;
  if(h<-.00001||k<-.00001||h+k>1.00001)continue;
  double X=clamp((u+sign*h)*S/G-.5,0.,S-1.001),Y=clamp((t+sign*k)*S/G-.5,0.,S-1.001);
  int i=X,j=Y; X-=i;Y-=j;
  for(int m=0;m<4;m++)out[y][x].c[m]=((1-Y)*((1-X)*tex[j][i].c[m]+X*tex[j][i+1].c[m])+Y*((1-X)*tex[j+1][i].c[m]+X*tex[j+1][i+1].c[m]))+.5;
 }
}
int main(int argc,char**argv){
 if(argc!=12||fread(tex,1,sizeof tex,stdin)!=sizeof tex)return 2;
 string name=argv[1];int n=atoi(argv[2]);
 cx=atof(argv[3]);cy=atof(argv[4]);dx=atof(argv[5]);lip=atof(argv[6]);px=atof(argv[7]);py=atof(argv[8]);rx=atof(argv[9]);ry=atof(argv[10]);bool glasses=atoi(argv[11]);
 copy_n(&tex[0][0],S*S,&original[0][0]);
 if(!(cx-dx>=34&&cx+dx<=276&&cy>=23&&cy<=287&&dx>0&&rx>0&&ry>0))return 4;
 for(int f=0;f<n;f++){
  double t=double(f)/n,r=2*PI*t,w=sq(sin(r/2)),wave=sin(r),blink=smooth(1-abs(t-.71)*n/3);
  double nod=0,yaw=0,roll=0,lift=0,breath=3*w,paw=0,swing=0,mouth=0,tail=sin(r-.3)*.09;
  if(name=="poster")blink=0;
  if(name=="idle_look"){yaw=.28*wave*w;roll=.07*wave*w;}
  if(name=="idle_yawn"){blink=smooth(w*1.65);mouth=5*w;nod=-.13*w;breath=7*w;}
  if(name=="thinking"){roll=.125*w;yaw=-.135*w;nod=-.08*w;paw=4*w;}
  if(name=="listening"){roll=-.095*w;nod=.09*sq(sin(r));breath=5*w;}
  if(name=="greeting"){swing=12*w*sin(3*r);paw=10*w;roll=-.09*w;nod=.14*w;}
  if(name=="speaking"){mouth=3.3*(.65*sq(sin(r*3))+.35*sq(sin(r*5)));nod=.07*wave;roll=.045*wave;}
  if(name=="working"){paw=10*sq(sin(r));swing=7*wave;nod=.11*w;roll=.055*sin(2*r);yaw=(px-cx)*.0018*w;}
  if(name=="success"){lift=21*max(0.,1-sq((t-.5)/.31));paw=12*w;roll=.08*sin(2*r)*w;tail*=2;mouth=2*w;}
  if(name=="error"){yaw=.25*sin(3*r)*w;roll=.1*sin(3*r)*w;nod=.12*w;breath=-4*w;}
  if(name=="sleeping"||name=="waking"){
   double nap=name=="sleeping"?1:1-smooth(t*2.4);
   blink=nap;nod=.14*nap;roll=.115*nap;breath=nap*(-6+3*w)+(1-nap)*8*w;tail*=.25;
  }
  for(int side:{-1,1}){
   double center=cx+dx*side;
   for(int j=int((cy-21)*S/310);j<(cy+21)*S/310;j++)for(int i=int((center-24)*S/310);i<(center+24)*S/310;i++){
    double ex=i*310./S-center,ey=j*310./S-cy;
    double radius=hypot(ex/(glasses?15.5:18),ey/15);
    double cover=smooth((1.22-radius)*5)*smooth((blink-.08)*1.35);
    double line=smooth((1.55-abs(ey-2.5+ex*ex*.018))*1.3)*smooth((15-abs(ex))*.35);
    int above=(cy-15)*S/310+((i*23+j*11)%4),below=(cy+15)*S/310+((i*13+j*19)%4);
    for(int m=0;m<3;m++){
     double q=smooth((ey+9)/19),fur=0; for(int l=-18;l<=18;l++)fur+=(original[above][i+l].c[m]*(1-q)+original[below][i+l].c[m]*q)/37;
     tex[j][i].c[m]=round(original[j][i].c[m]*(1-cover)+cover*(fur*(1-line)+line*33));
    }
   }
  }
  for(int j=0;j<=G;j++)for(int i=0;i<=G;i++){
   double x=i*310./G,y=j*310./G,X=x-cx,Y=y-cy;
   double hand=fall((x-px)/rx,(y-py)/ry),head=smooth((192-y)/42)*(1-hand*.96);
   double bush=smooth((x-208)/24)*smooth((y-175)/35);
   double z=78*sqrt(max(.0,1-sq(X/105)-sq(Y/100)))+14*fall(X/17,(Y-20)/14);
   double A=X*cos(yaw)+z*sin(yaw),B=Y*cos(nod)+(z*cos(yaw)-X*sin(yaw))*sin(nod);
   double u=x+head*(A*cos(roll)-B*sin(roll)-X)+hand*swing-bush*tail*(y-255);
   double d=y+head*(A*sin(roll)+B*cos(roll)-Y)-breath*smooth((295-y)/106)-hand*paw+bush*tail*(x-204);

   d+=mouth*fall(X/14,(y-lip)/8)*tanh((y-lip)/3);
   v[j][i]={float((155+(u-155)*.89)*N/310-.5),float((160+(d-155)*.89-lift)*N/310-.5)};
  }
  fill(&out[0][0],&out[0][0]+N*N,Pixel{});
  for(int j=0;j<G;j++)for(int i=0;i<G;i++){
   triangle(v[j][i],v[j][i+1],v[j+1][i],i,j,1);
   triangle(v[j+1][i+1],v[j+1][i],v[j][i+1],i+1,j+1,-1);
  }
  if(fwrite(out,1,sizeof out,stdout)!=sizeof out)return 3;
 }
}
