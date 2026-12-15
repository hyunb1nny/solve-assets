"""Regression test for foreground isolation. Run from the repository root."""
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

# Compile against the production vertex weights, without needing PNG sources.
fixture = r"""
#define main render_cli
#include "tools/rig.cpp"
#undef main
#include <cassert>
#include <iostream>
int main(){
 string id;
 while(std::cin >> id >> cx >> cy >> dx >> lip >> px >> py >> rx >> ry) {
  // On the face, neither a wave nor a tool lift may displace a vertex.
  for(int row=0;row<=G;row++)for(int col=0;col<=G;col++){
   double x=col*310./G,y=row*310./G;
   double skin=grip(id,x,y,false),object=grip(id,x,y,true);
   if(y<=166)assert(skin==0);
   if(y>=180)assert(abs(skin-object)<1e-10);
   assert(skin>=0 && skin<=1 && object>=0 && object<=1);
  }
  // A frozen animation should not be able to pass the isolation test.
  assert(grip(id,px,py,true)>.1);
  if(id=="detective" || id=="artist" || id=="gardener" || id=="explorer"){
   double x=id=="detective"?83:id=="artist"?61:id=="gardener"?122:220;
   double y=150;
   assert(frontEdge(id,x)<y && foregroundPixel(id,x,y));
   assert(grip(id,x,y,true)>.95);
   assert(grip(id,x,y,false)==0);
  }
  std::cout << id << " passed\n";
 }
}
"""
poses=json.loads(Path('tools/poses.json').read_text())
with TemporaryDirectory() as tmp:
    exe=tmp+'/check'
    run(['g++','-O2','-std=c++17','-x','c++','-','-o',exe],input=fixture,text=True,check=True)
    data=''.join(key+' '+' '.join(map(str,pose[2:]))+'\n' for key,pose in poses.items())
    run([exe],input=data,text=True,check=True)
