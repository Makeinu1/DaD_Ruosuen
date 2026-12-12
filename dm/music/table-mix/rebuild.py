"""Offline rehearsal loop build; keep the six original recordings intact."""
from pathlib import Path
import numpy as np,json,hashlib,subprocess,re,sys
from scipy.signal import find_peaks
root=Path(sys.argv[1]);source=root/'dm/music/episode-01'
dest=root/'dm/music/table-mix';dest.mkdir(exist_ok=True)
rate=48000
def run(args,data=None):
 return subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y']+args,input=data,stdout=subprocess.PIPE,check=True).stdout
def level(path):
 p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','ebur128=peak=true:framelog=verbose','-f','null','-'],capture_output=True,check=True)
 msg=p.stderr.decode().split('Summary:')[-1]
 return [float(re.search(r'\s'+k+r':\s+([\-\d.]+)',msg).group(1)) for k in ['I','Peak']]
def loop(x):
 # Find matching rhythmic and harmonic material in the first and final phrases.
 mono=x.mean(axis=1);hop=2400
 frames=mono[:len(mono)//hop*hop].reshape(-1,hop)
 features=[]
 for b in np.array_split(frames,12):
  band=abs(np.fft.rfft(b*np.hanning(hop)))[:,1:241]
  f=np.log1p(band.reshape(len(b),60,4).mean(axis=2))
  features.append(f)
 f=np.concatenate(features); f/=np.maximum(1,np.linalg.norm(f,axis=1,keepdims=True))
 n=54;best=(1e6,None,None)
 for i in range(4,200,3):
  if np.mean(f[i:i+n])<.038:continue
  ends=np.arange(int(len(f)*.74),len(f)-n-5,1)
  diff=sum(1-f[ends+k]@f[i+k] for k in range(0,n,3))
  # favour a longer cycle
  k=np.argmin(diff+(len(f)-ends)*.00034)
  best=min(best,(diff[k]+(len(f)-ends[k])*.00034,i,ends[k]))
 _,a,b=best;a=int(a*hop);b=int(b*hop);w=n*hop
 # Match transients to within one 50 ms frame; vary weights smoothly at both ends.
 from scipy.signal import correlate
 lag=np.argmax(correlate(mono[b-hop:b+w+hop],mono[a:a+w],mode='valid',method='fft'))-hop
 b+=int(lag)
 theta=np.linspace(0,np.pi/2,w,dtype=np.float32);theta=(theta-np.sin(4*theta)/4)
 overlap=x[b:b+w]*np.cos(theta[:,None])+x[a:a+w]*np.sin(theta[:,None])
 return np.concatenate([x[a+w:b],overlap]),[round(a/rate,4),round(b/rate,4),w/rate]
results={}
for id,tr in zip(['waltz','theme','plaza','underfield','dungeon','duel'],json.loads((source/'manifest.json').read_text())['tracks']):
 parts=sorted((source/'audio').glob(tr['stored_name']+'.part*'));data=b''.join(p.read_bytes() for p in parts)
 assert hashlib.sha256(data).hexdigest()==tr['sha256']
 raw=run(['-i','pipe:0','-ar','48000','-ac','2','-f','f32le','pipe:1'],data)
 audio,cut=loop(np.frombuffer(raw,'<f4').reshape(-1,2))
 import tempfile
 with tempfile.TemporaryDirectory() as d:
  path=Path(d)/'base.wav';args=['-f','f32le','-ar','48000','-ac','2','-i','pipe:0']
  run(args+['-c:a','pcm_f32le',str(path)],audio.tobytes())
  l,p=level(path);gain=-18-l
  target=dest/(id+'.mp3')
  for _ in range(3):
   run(['-i',str(path),'-af',f'volume={gain}dB,alimiter=limit=0.83:level=false:latency=1','-c:a','libmp3lame','-q:a','2',str(target)])
   lu,pk=level(target)
   if abs(lu+18)<.15:break
   gain+=-18-lu
  results[id]=dict(source=tr['stored_name'],seconds=round(len(audio)/rate,4),splice=cut,lufs=lu,truePeak=pk,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
  print(id,results[id],flush=True)
  (dest/'mix.json').write_text(json.dumps(results,indent=2)+'\n')
