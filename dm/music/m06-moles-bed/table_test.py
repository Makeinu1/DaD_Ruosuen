from pathlib import Path
import numpy as np, scipy.signal as sig, scipy.fft as fft, soundfile as sf, pyloudnorm as pyln
import subprocess as sp, json, shutil, hashlib, re
P=Path(__file__).resolve().parent
SRC=P.parent/'M1_S13'
W=SRC/'S13_Natural_Tone_loop.wav'; M=SRC/'S13_Natural_Tone.mid'
x,sr=sf.read(W,dtype='float32'); n=len(x); assert sr==44100 and x.shape==(2646000,2)
meter=pyln.Meter(sr)
def db(v):return float(20*np.log10(max(float(v),1e-12)))
def norm(x,lufs):return x*10**((lufs-meter.integrated_loudness(x))/20)
def wav(name,z):sf.write(P/name,z,sr,subtype='PCM_24')
def mp3(name,z):
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','192k',str(P/name)],input=z.astype('<f4').tobytes(),check=True)
def metrics(path):
 z,s=sf.read(path,dtype='float32'); assert s==sr
 q=sp.run(['ffmpeg','-hide_banner','-nostats','-i',str(path),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr.split('Summary:')[-1]
 freq,pow= sig.welch(z,fs=sr,nperseg=8192,axis=0); power=pow.mean(axis=1)
 return {'samples':len(z),'seconds':len(z)/sr,'lufs':float(re.search(r'I:\s+(-?[\d.]+) LUFS',q)[1]),'lra_lu':float(re.search(r'LRA:\s+([\d.]+) LU',q)[1]),'true_peak_dbtp':float(re.search(r'Peak:\s+(-?[\d.]+) dBFS',q)[1]),'clip_samples':int((np.abs(z)>=1).sum()),'seam_delta':float(np.max(np.abs(z[0]-z[-1]))),'adjacent_diff_p95':float(np.percentile(np.abs(np.diff(z,axis=0)),95)),'speech_band_rms_dbfs':db(np.sqrt(np.sum(power[(freq>=1000)&(freq<4000)])*(freq[1]-freq[0]))),'mono_loss_db':db(np.sqrt(np.mean(z.mean(axis=1)**2))/np.sqrt(np.mean(z**2)))}
# Periodic zero-phase EQ: only small, broad cut in the speech band; no new notes.
f=fft.rfftfreq(n,1/sr); f=np.maximum(f,1); eq=-2.2*np.exp(-.5*(np.log2(f/1800)/.85)**2)-.65*np.exp(-.5*(np.log2(f/3500)/.75)**2)
y=fft.irfft(fft.rfft(x,axis=0)*10**(eq[:,None]/20),n=n,axis=0).astype(np.float32); y=norm(y,-26).astype(np.float32)
shutil.copyfile(W,P/'S14_Listening_loop.wav');shutil.copyfile(M,P/'S14_Moles_Bed.mid'); wav('S14_Table_loop.wav',y)
for typ in ['Listening','Table']:
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-stream_loop','9','-i',str(P/f'S14_{typ}_loop.wav'),'-c:a','libmp3lame','-b:a','192k',str(P/f'S14_{typ}_10min.mp3')],check=True)
# A/B English synthetic speech over the exact same 24 seconds, same narration level.
lines=[('en-us',44,'The room is warm. A small fire crackles beside the door. You notice three travellers at the table.'),('en-gb',55,'Is this seat free? I have a map, but I could use a little help finding the way.'),('en-us',44,'Of course. Sit down. Tell us where you have come from.')]
voice=np.zeros(sr*24,np.float32); cursor=int(.7*sr)
for lang,pitch,txt in lines:
 temp=P/'temp_speech.wav';sp.run(['espeak','-v',lang,'-p',str(pitch),'-s','158','-w',str(temp),txt],check=True)
 a,s=sf.read(temp,dtype='float32');a=sig.resample_poly(a,sr//np.gcd(s,sr),s//np.gcd(s,sr)).astype(np.float32); k=min(len(a),len(voice)-cursor);assert k>0;voice[cursor:cursor+k]=a[:k];cursor+=k+int(.45*sr)
 temp.unlink()
v=norm(np.repeat(voice[:,None],2,axis=1),-18).astype(np.float32)
start=round(16*n/28); idx=(start+np.arange(sr*24))%n
# Shared gain applied only if required for mix clipping, same for both versions.
a=x[idx]+v; b=y[idx]+v; gain=min(1,.97/max(np.max(np.abs(a)),np.max(np.abs(b)))); a*=gain;b*=gain
for z in [a,b]:z[:441]*=np.linspace(0,1,441)[:,None];z[-882:]*=np.linspace(1,0,882)[:,None]
mp3('S14_Dialogue_AB.mp3',np.concatenate([a,np.zeros((sr,2),np.float32),b]))
r={'source':str(W.name),'source_sha256':hashlib.sha256(W.read_bytes()).hexdigest(),'midi_sha256':hashlib.sha256(M.read_bytes()).hexdigest(),'midi_unchanged':(P/'S14_Moles_Bed.mid').read_bytes()==M.read_bytes(),'listening':metrics(P/'S14_Listening_loop.wav'),'table':metrics(P/'S14_Table_loop.wav'),'table_eq':{'1800_hz_db':-2.2,'3500_hz_db':-.65},'repeat_checks':{},'dialogue':{'language':'English synthetic eSpeak; not Japanese or human speech','duration_each':24,'offset':start/sr,'voice_lufs':float(meter.integrated_loudness(v)),'shared_gain_db':db(gain),'peak_dbfs_A':db(np.max(np.abs(a))),'peak_dbfs_B':db(np.max(np.abs(b))),'audition':'pending'}}
for typ in ['Listening','Table']:
 name=P/f'S14_{typ}_10min.mp3'; raw=sp.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(name),'-f','f32le','-acodec','pcm_f32le','pipe:1']); zz=np.frombuffer(raw,dtype='<f4').reshape(-1,2); seams=[float(np.max(np.abs(zz[i*n]-zz[i*n-1]))) for i in range(1,10)]; r['repeat_checks'][typ]={'decoded_samples':len(zz),'decoded_seconds':len(zz)/sr,'max_seam_delta':max(seams),'seam_deltas':seams,'clip_samples':int((np.abs(zz)>=1).sum())}; del raw,zz
(P/'report.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
