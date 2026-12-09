import numpy as np, subprocess, wave, json
FF="C:/Users/FAVIAN/AppData/Roaming/Python/Python314/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
SR=44100; DUR=62.3

subprocess.run([FF,"-y","-loglevel","error","-i","voz_v1.mp3","-af","apad=whole_dur=%s,atrim=0:%s"%(DUR,DUR),"-ar","44100","-ac","1","voz_larga.wav"],check=True)
rng=np.random.default_rng(11)
N=int(SR*DUR); sfx=np.zeros(N); mus=np.zeros(N)
def add(buf,t,x,g=1.0):
    i=int(t*SR); x=x[:max(0,N-i)]; buf[i:i+len(x)]+=x*g
def env(n,a=0.005,d=0.2):
    t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def sine(f,n,ph=0): return np.sin(2*np.pi*f*np.arange(n)/SR+ph)
def hit(): # golpe grave
    n=int(.7*SR); t=np.arange(n)/SR; f=60+120*np.exp(-t*18)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*5)+0.15*rng.standard_normal(n)*np.exp(-t*30)
def whoosh(d=0.45,up=True):
    n=int(d*SR); x=rng.standard_normal(n); t=np.linspace(0,1,n)
    # filtro paso banda barrido (suma de medias móviles simplificada)
    y=np.zeros(n); k=np.cumsum(x)
    for w in (8,40,200):
        y+=np.convolve(x,np.ones(w)/w,'same')*(w**0.3)
    e=np.sin(np.pi*t)**2
    return y/np.max(np.abs(y))*e*0.9
def tick(f=1800): n=int(.06*SR); return sine(f,n)*env(n,0.001,0.02)*0.7
def ping(f=1320): n=int(.5*SR); return (sine(f,n)+0.4*sine(f*2,n)+0.2*sine(f*3,n))*env(n,0.003,0.18)*0.5
def click(): n=int(.05*SR); return rng.standard_normal(n)*env(n,0.0005,0.008)*0.8
def chime(): 
    n=int(.9*SR); return sum(sine(f,n)*env(n,0.004,0.35) for f in (880,1175,1568))*0.3
def riser(d=0.56):
    n=int(d*SR); t=np.linspace(0,1,n); f=300+2400*t**2
    return np.sin(2*np.pi*np.cumsum(f)/SR)*t**2*0.35
def pop(): n=int(.18*SR); t=np.arange(n)/SR; f=500+700*np.exp(-t*30); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*20)*0.6


import json
cues=json.load(open('cues.json'))
M={'hit':hit,'whoosh':whoosh,'tick':lambda:tick(2000),'pop':pop,'ping':ping,'click':click,'chime':chime,'riser':riser}
for t,k,g in cues:
    if g>0 and t<DUR-0.1: add(sfx,max(0,t),M[k](),g*(0.55 if k=='tick' else 1))
# música: bajo + acordes + hi-hat a 120 bpm (corchea=0.25s), La menor
bpm=120; beat=60/bpm
notes=[55.0,43.65,65.41,49.0]
for bar in range(32):
    f=notes[bar%4]
    for b in range(4):
        t=bar*2*beat*2/2*1.0 + b*beat  # cada beat 0.5s
        t=bar*2.0+b*beat
        if t>=DUR: break
        n=int(.45*SR); add(mus,t,sine(f*2,n)*env(n,0.004,0.22)*0.5)
        if b%2==0:
            n=int(.9*SR); add(mus,t,(sine(f*8,n)+sine(f*8*1.2,n)+sine(f*8*1.5,n))*env(n,0.01,0.5)*0.12)
for k in range(int(DUR/0.25)):
    t=k*0.25; n=int(.04*SR)
    add(mus,t,rng.standard_normal(n)*env(n,0.0005,0.01)*(0.35 if k%2 else 0.18))
mus*=0.8; mus*=np.clip((DUR-np.arange(N)/SR)/1.2,0,1)
def wr(name,x):
    x=np.clip(x,-1,1); 
    with wave.open(name,'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
sfx/=max(1e-9,np.max(np.abs(sfx)))*1.05; mus/=max(1e-9,np.max(np.abs(mus)))*1.2
wr('sfx_largo.wav',sfx); wr('music_largo.wav',mus)

# mezcla: música baja con la voz (sidechain), efectos encima, -14 LUFS
fc=("[0:a]asplit=2[v][vsc];"
    "[2:a]volume=0.42[m];[m][vsc]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=250[md];"
    "[1:a]volume=0.55[s];"
    "[v][md][s]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=7[a]")
subprocess.run([FF,"-y","-loglevel","error","-i","voz_larga.wav","-i","sfx_largo.wav","-i","music_largo.wav","-filter_complex",fc,"-map","[a]","-t",str(DUR),"-ar","44100","-ac","2","mix_largo.wav"],check=True)
print("audio ok")
