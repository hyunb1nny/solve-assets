"""Run from repository root with Python 3, ffmpeg and ffprobe."""
import subprocess as sp
import json
from pathlib import Path
root=Path('assets/solve')
tracks=json.loads((root/'tracks.json').read_text())
assert len(tracks)==12
for name, frames in tracks.items():
    assert all(len(f)==3 and all(len(p)==3 for p in f) for f in frames)
    for ext,codec in [('mp4','h264'),('webm','vp9')]:
        path=str(root/(name+'.'+ext))
        stream=json.loads(sp.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-of','json',path]))['streams']
        assert len(stream)==1
        s=stream[0]
        assert s['codec_name']==codec and s['width']==s['height']==768
        assert s['avg_frame_rate']=='24/1' and int(s['nb_read_frames'])==len(frames),path
        if ext=='webm':
            alpha=sp.check_output(['ffmpeg','-v','error','-c:v','libvpx-vp9','-i',path,'-vf','alphaextract','-frames:v','1','-f','rawvideo','-'])
            assert alpha[0]==0 and alpha[384*768+384]==255
    print(name,len(frames))
