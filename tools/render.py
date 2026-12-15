"""Build one or more character packs from transparent three-column source sheets."""
import re, math, json, sys, tempfile, subprocess as sp, concurrent.futures as cf
from pathlib import Path
poses=json.loads(Path('tools/poses.json').read_text())
folder=Path(sys.argv[1])
ids=sys.argv[2:] or list(poses)
for key in ids:
    if not re.fullmatch('[a-z][a-z0-9_]*',key) or key=='solve':
        raise ValueError('Invalid preset ID')
    group,col,cx,cy,dx,lip,px,py,rx,ry=poses[key]
    if not re.fullmatch('[a-z0-9]+',group) or col not in (0,1,2):
        raise ValueError('Invalid sheet or column')
    if not (all(math.isfinite(x) and 0<x<310 for x in (cx,cy,dx,lip,px,py,rx,ry))
            and cx-dx>=34 and cx+dx<=276 and 23<=cy<=287):
        raise ValueError('Check pose bounds for '+key)
frames={k:len(v) for k,v in json.loads(Path('assets/solve/tracks.json').read_text()).items()}
ff=['ffmpeg','-loglevel','error','-threads','1','-filter_threads','1','-y']
def render(job):
    key,clip,count=job
    dest=Path('assets')/key
    args=[exe,clip,str(count),*map(str,poses[key][2:]),str(int(key=='scholar')),key]
    with sp.Popen(args,stdin=sp.PIPE,stdout=sp.PIPE) as rig:
        rig.stdin.write(images[key])
        rig.stdin.close()
        opts=ff+['-f','rawvideo','-pixel_format','rgba','-video_size','512x512','-framerate','24','-i','-']
        if clip=='poster':
            opts+=['-frames:v','1',str(dest/'poster.png')]
        else:
            opts+=['-filter_complex_threads','1','-filter_complex','[0:v]split=2[a][b];[a]format=yuva420p[t];color=c=0xEAF1FC:s=512x512:r=24[bg];[bg][b]overlay=shortest=1:format=auto,format=yuv420p[m]',
                   '-map','[t]','-c:v','libvpx-vp9','-auto-alt-ref','0','-threads','1','-deadline','realtime','-cpu-used','5','-crf','29','-b:v','0','-g','96',str(dest/(clip+'.webm')),
                   '-map','[m]','-c:v','libx264','-crf','20','-preset','veryfast','-threads','1','-movflags','+faststart',str(dest/(clip+'.mp4'))]
        sp.run(opts,stdin=rig.stdout,check=True)
        if rig.wait():raise RuntimeError(job)
    print(key,clip,flush=True)
with tempfile.TemporaryDirectory() as tmp:
    exe=tmp+'/rig'
    sp.run(['g++','-std=c++17','-O3','tools/rig.cpp','-o',exe],check=True)
    images={}
    for key in ids:
        group,col,*_=poses[key]
        dest=Path('assets')/key
        dest.mkdir(exist_ok=True)
        images[key]=sp.check_output(ff+['-i',str(folder/f'collection_{group}.png'),'-vf',f'crop=724:724:{724*col}:0','-pix_fmt','rgba','-f','rawvideo','-'])
        if len(images[key])!=724*724*4:
            raise ValueError('Expected one 724x724 RGBA tile')
    with cf.ThreadPoolExecutor(6) as pool:
        list(pool.map(render,[(k,c,n) for k in ids for c,n in {'poster':1,**frames}.items()]))
