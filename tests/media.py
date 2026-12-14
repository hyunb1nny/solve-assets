"""Run at repository root with Python 3, ffmpeg and ffprobe."""
import concurrent.futures, subprocess as sp
import json
from pathlib import Path
roots=['solve',*json.loads(Path('tools/poses.json').read_text())]
tracks=json.loads(Path('assets/solve/tracks.json').read_text())
assert len(tracks)==12
def check(job):
    key,name=job
    frames=tracks[name]
    root=Path('assets')/key
    size=768 if key=='solve' else 512
    assert (root/'poster.png').is_file()
    assert all(len(f)==3 and all(len(p)==3 for p in f) for f in frames)
    for ext,codec in [('mp4','h264'),('webm','vp9')]:
        path=str(root/(name+'.'+ext))
        stream=json.loads(sp.check_output(['ffprobe','-v','error','-threads','1','-count_frames','-show_streams','-of','json',path]))['streams']
        assert len(stream)==1
        s=stream[0]
        assert s['codec_name']==codec and s['width']==s['height']==size,path
        assert s['avg_frame_rate']=='24/1' and int(s['nb_read_frames'])==len(frames),path
        if ext=='webm':
            alpha=sp.check_output(['ffmpeg','-v','error','-threads','1','-filter_threads','1','-c:v','libvpx-vp9','-i',path,'-vf','alphaextract','-frames:v','1','-f','rawvideo','-'])
            assert alpha[0]<=5 and alpha[(size+1)*size//2]>=250,path
    print(key,name,len(frames),flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(check,[(key,name) for key in roots for name in tracks]))
