"""Pack approved Table masters as compact MP3s. Run with the master folder."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
RATE = 48000
# Keep the initial entrance and enough of the next pass for reverb to decay.
# Move the wrap into identical material, with additional encoder guard audio.
CUES = {'plaza': ('B', 1, -23), 'underfield': ('C1b', 6, -22),
        'dungeon': ('D2g', 3, -22), 'duel': ('RepriseA', 1, -21)}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pack(root, cue, meta, dest):
    version, tail, target = CUES[cue]
    src = root / cue / 'table.wav'
    if digest(src) != meta['sha256']:
        raise ValueError(f'{cue}: master hash mismatch')
    x, rate = sf.read(src)
    first = meta['loopStartFrame']
    period = meta['loopEndFrame'] - first
    end = first + RATE * tail
    start = end - period
    if (rate != RATE or rate != meta['sampleRate'] or len(x) != first+period
            or x.shape[1] != 2 or not 0 < start < end < len(x)-RATE
            or np.max(abs(x[start:-period]-x[end:])) > 0.00015):
        raise ValueError(f'{cue}: check loop length and tail')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(src),
                    '-af',f'atrim=end_sample={end+RATE//4}', '-map_metadata','-1',
                    '-c:a','libmp3lame','-q:a','3',str(dest)],check=True)
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(dest),
                                   '-f','f32le','pipe:1'])
    y = np.frombuffer(raw,'<f4').reshape(-1,2)
    if len(y) != end+RATE//4:
        raise ValueError(f'{cue}: padding mismatch')
    # Pick a quiet, phase-matched splice within 50 ms of the nominal point.
    offsets = np.arange(-2400,2401)
    cost = np.max(abs(y[start+offsets]-y[end+offsets]),axis=1)
    cost += np.max(abs(y[start+offsets]-y[end+offsets-1]),axis=1)
    shift = int(offsets[cost.argmin()])
    start += shift
    end += shift
    def measure(data):
        result = subprocess.run(['ffmpeg','-nostats','-hide_banner','-f','f32le',
            '-ar',str(RATE),'-ac','2','-i','pipe:0','-af','ebur128=peak=true:framelog=verbose',
            '-f','null','-'],input=data.tobytes(),capture_output=True,check=True)
        summary = result.stderr.decode().split('Summary:')[-1]
        return [float(re.search(key+r':\s*(-?[\d.]+)',summary)[1]) for key in ['I','Peak']]
    level, peak = measure(y[start:end])
    _, full_peak = measure(np.concatenate([y[:end],y[start:start+RATE]]))
    peak = max(peak,full_peak)
    if abs(level-target) > .25 or peak > -1.5 or cost.min() > .01:
        raise ValueError((cue,level,peak,cost.min()))
    print(cue,src.stat().st_size,dest.stat().st_size,level,peak,period/RATE,shift)
    return dict(version=version,masterSha256=meta['sha256'],sampleRate=RATE,
                loopStartFrame=start,loopEndFrame=end,seconds=len(y)/RATE,
                lufs=level,truePeak=peak,sha256=digest(dest))


def main(root):
    inputs = json.loads((root/'manifest.json').read_text())
    index = HERE/'mix.json'
    mix = json.loads(index.read_text())
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        for cue in CUES:
            info = pack(root,cue,inputs[cue],Path(tmp)/(cue+'.mp3'))
            mix[cue] = dict(source=mix[cue]['source'],**info)
        for cue in CUES:
            (Path(tmp)/(cue+'.mp3')).replace(HERE/(cue+'.mp3'))
        index.write_text(json.dumps(mix,indent=2)+'\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
