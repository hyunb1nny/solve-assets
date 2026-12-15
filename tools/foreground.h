// Foreground cut lines in pose units. Points follow the upper contour
// of the prop/paw, or the transparent gap between prop and cheek.
#include <initializer_list>
#include <utility>
using Point=std::pair<double,double>;
double edge(double x,std::initializer_list<Point> line){
 auto a=line.begin();
 if(x<a->first)return 310;
 for(auto b=a+1;b!=line.end();a=b++)
  if(x<=b->first)return a->second+(x-a->first)*(b->second-a->second)/(b->first-a->first);
 return 310;
}
double frontEdge(const string& id,double x){
 if(id=="detective" && x>=56 && x<=108.3)
  return 150.6-sqrt(max(.0,25.15*25.15-sq(x-83.05)));
 if(id=="artist")return min(edge(x,{{45,120},{55,127},{64,134},{72,144},{83,160},{94,182}}),
                              edge(x,{{193,182},{205,158},{230,153},{269,153}}));
 if(id=="dreamer")return edge(x,{{134,182},{143,174},{150,170},{155,162},{160,159.5},{164,161},{171,170},{181,175},{186,182}});
 if(id=="chef")return min(edge(x,{{67,142},{82,145},{87,145},{95,148},{100,151},{105,157},{112,164},{112.5,182}}),
                            edge(x,{{187,182},{189,163},{200,158},{211,154},{232,152}}));
 if(id=="gardener")return edge(x,{{90,181},{98,164},{103,157},{104,151},{109,146},{117,141},{124,139},{134,142},{140,147},{141,155},{137,162},{144,167},{144.5,182}});
 if(id=="astronaut")return min(edge(x,{{60,141},{78,145},{92,151},{111,159},{116,182}}),
                                 edge(x,{{202,182},{203,160},{218,152},{250,150}}));
 if(id=="explorer")return edge(x,{{194,182},{202,164},{207.8,142},{211,139.8},{219,140.4},{231,144},{242,150}});
 if(id=="musician")return min(edge(x,{{79,145},{98,151},{106,152},{112,156},{116,163},{116.5,182}}),
                               edge(x,{{199,182},{200,160},{217,150},{248,148}}));
 return 310;
}
// An exact zero on the face avoids the unbounded influence of a Gaussian.
bool foregroundPixel(const string& id,double x,double y){
 if(id=="detective" && x>100 && y>154)
  return sq(x-83.05)+sq(y-150.6)<sq(25.6);
 return true;
}
double grip(const string& id,double x,double y,bool front){
 double g=fall((x-px)/rx,(y-py)/ry);
 double held=g+(1-g)*smooth((196-y)/20)*smooth((2.1-abs(x-px)/rx)/.85);
 // At the collar, restrict the sleeve motion to the side holding the prop.
 double side=smooth((abs(x-cx)-28)/30);
 if(id=="dreamer"||id=="scholar")side=.12;
 double weight=held*(side+(1-side)*smooth((y-177)/28));
 if(front)return weight+(held-weight)*smooth((178-y)/16);
 return weight*smooth((y-166)/11.5);
}
