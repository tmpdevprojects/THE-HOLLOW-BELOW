#!/usr/bin/env python3
"""Procedural audio asset generator for THE HOLLOW BELOW.
All audio is synthesized from noise and oscillators; no third-party samples."""
import numpy as np, os, subprocess, wave
from scipy import signal

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(90210)

def t(sec): return np.linspace(0, sec, int(sec*SR), endpoint=False)
def noise(n): return rng.standard_normal(n)
def pink(n):
    x = noise(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1, -2.494956002, 2.017265875, -0.522189400]
    return signal.lfilter(b, a, x)
def lowpass(x, fc, order=2):
    b,a = signal.butter(order, min(fc/(SR/2),0.99), 'low'); return signal.lfilter(b,a,x)
def highpass(x, fc, order=2):
    b,a = signal.butter(order, min(fc/(SR/2),0.99), 'high'); return signal.lfilter(b,a,x)
def bandpass(x, lo, hi, order=2):
    b,a = signal.butter(order, [max(lo/(SR/2),0.001), min(hi/(SR/2),0.99)], 'band'); return signal.lfilter(b,a,x)
def norm(x, peak=0.7):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak
def fade(x, fin=0.05, fout=0.05):
    n = len(x); a = min(int(fin*SR), n//2); b = min(int(fout*SR), n//2)
    x = x.copy()
    if a>0: x[:a] *= np.linspace(0,1,a)
    if b>0: x[-b:] *= np.linspace(1,0,b)
    return x
def pan(x, p):
    """p in [-1,1]; equal-power pan. Returns stereo."""
    th = (p+1)*np.pi/4
    return np.stack([x*np.cos(th), x*np.sin(th)], axis=1)
def loopify(x, xf=1.5):
    """Crossfade the tail into the head so the loop is seamless."""
    n = int(xf*SR)
    if len(x) <= 2*n: return x
    head = x[:n].copy(); tail = x[-n:].copy()
    w = np.linspace(0,1,n)[:,None] if x.ndim==2 else np.linspace(0,1,n)
    mixed = head*(1-w) + tail*w
    body = x[n:-n]
    return np.concatenate([mixed, body], axis=0)
def reverb(x, decay=0.45, mix=0.25, length=2.0):
    n = int(length*SR)
    ir = noise(n) * np.exp(-np.linspace(0,6,n))
    ir = lowpass(ir, 4500); ir /= np.max(np.abs(ir))+1e-9
    wet = signal.fftconvolve(x, ir, mode='full')[:len(x)]
    return (1-mix)*x + mix*wet*0.6

def write(name, data, loop=False, xfade=1.5):
    data = np.asarray(data, dtype=np.float64)
    if data.ndim == 1: data = np.stack([data,data],axis=1)
    if loop: data = loopify(data, xfade)
    data = np.tanh(data*1.1)
    data = norm(data, 0.72)
    # short fades (loops already crossfaded)
    if not loop: data = np.stack([fade(data[:,0],0.01,0.05), fade(data[:,1],0.01,0.05)],axis=1)
    pcm = np.clip(data, -1, 1)
    pcm = (pcm*32767).astype(np.int16)
    wav = os.path.join(OUT, name+'.wav')
    with wave.open(wav,'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    ogg = os.path.join(OUT, name+'.ogg')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wav,'-c:a','libvorbis','-q:a','4',ogg],check=True)
    os.remove(wav)
    print(name, f'{len(data)/SR:.1f}s')

def env_adsr(n, a=0.01, d=0.1, s=0.6, r=0.2):
    e = np.ones(n)*s; an=int(a*SR); dn=int(d*SR); rn=int(r*SR)
    an=min(an,n); dn=min(dn,n-an); rn=min(rn,n-an-dn)
    if an: e[:an]=np.linspace(0,1,an)
    if dn: e[an:an+dn]=np.linspace(1,s,dn)
    if rn: e[n-rn:]=np.linspace(s,0,rn)
    return e

def tone(freq, dur, kind='sine', detune=0.0, amp=1.0):
    x = t(dur); f = freq*(1+detune)
    if kind=='sine': y = np.sin(2*np.pi*f*x)
    elif kind=='saw':
        y = 2*((f*x)%1)-1
        y = lowpass(y, 5000)
    elif kind=='tri': y = 2*np.abs(2*((f*x)%1)-1)-1
    elif kind=='square': y = np.sign(np.sin(2*np.pi*f*x))
    return y*amp

# ---------- Ambience ----------
def amb_forest():
    dur=48; n=int(dur*SR); x=t(dur)
    wind = pink(n)*0.55
    lfo = 0.55+0.45*np.sin(2*np.pi*0.035*x+0.7)
    wind = bandpass(wind, 80, 900) * lfo
    leaves = bandpass(noise(n), 1800, 7000)*0.08*(0.4+0.6*np.sin(2*np.pi*0.07*x+2))
    # sparse night birds / insects
    ins = np.zeros(n)
    for _ in range(110):
        p = rng.integers(0,n-int(0.12*SR)); ln=int(rng.uniform(0.03,0.12)*SR)
        f = rng.uniform(3300,4800)
        ins[p:p+ln] += np.sin(2*np.pi*f*np.linspace(0,ln/SR,ln))*np.hanning(ln)*rng.uniform(0.01,0.035)
    # creaks
    creak = np.zeros(n)
    for _ in range(5):
        p = rng.integers(0,n-int(2.5*SR)); ln=int(2.5*SR)
        c = bandpass(noise(ln), 280, 900)*np.hanning(ln)*0.07
        creak[p:p+ln] += c
    L = pan(wind*0.55 + leaves*0.4 + ins + creak, -0.15)
    R = pan(wind*0.55 + leaves*0.4 + np.roll(ins, 900) + np.roll(creak, 2000), 0.15)
    st = np.stack([L[:,0]+R[:,0], L[:,1]+R[:,1]], axis=1)
    return st

def amb_rain():
    dur=36; n=int(dur*SR); x=t(dur)
    rain = bandpass(noise(n), 500, 9000)*0.5
    rain *= 0.8+0.2*np.sin(2*np.pi*0.09*x)
    low = lowpass(noise(n), 200)*0.3
    drops = np.zeros(n)
    for _ in range(400):
        p=rng.integers(0,n-800); ln=int(rng.uniform(0.01,0.05)*SR)
        drops[p:p+ln] += np.sin(2*np.pi*rng.uniform(1500,5000)*np.linspace(0,ln/SR,ln))*np.hanning(ln)*rng.uniform(0.01,0.05)
    wind = bandpass(pink(n),60,500)*0.25
    base = rain+low+drops+wind
    return np.stack([base*0.9+np.roll(base,400)*0.1, base*0.9+np.roll(base,-400)*0.1],axis=1)

def amb_town():
    dur=44; n=int(dur*SR); x=t(dur)
    wind=bandpass(pink(n),60,700)*0.45*(0.6+0.4*np.sin(2*np.pi*0.04*x))
    # metal sign banging
    metal=np.zeros(n)
    for p in rng.integers(0,n-int(2*SR),9):
        ln=int(1.2*SR)
        m=bandpass(noise(ln),700,2600)*np.exp(-np.linspace(0,5,ln))*0.08
        m+=np.sin(2*np.pi*180*np.linspace(0,ln/SR,ln))*np.exp(-np.linspace(0,4,ln))*0.05
        metal[p:p+ln]+=m
    # distant dog / crow
    crow=np.zeros(n)
    for p in rng.integers(0,n-int(1*SR),3):
        ln=int(0.5*SR)
        f=np.linspace(700,300,ln)
        c=np.sin(2*np.pi*np.cumsum(f)/SR)*np.hanning(ln)*0.025
        crow[p:p+ln]+=c
    base=wind+metal+crow
    st=np.stack([base+np.roll(base,800)*0.15, base+np.roll(base,-500)*0.12],axis=1)
    return st

def amb_facility():
    dur=32; n=int(dur*SR); x=t(dur)
    hum = np.sin(2*np.pi*50*x)*0.12 + np.sin(2*np.pi*100*x)*0.05 + np.sin(2*np.pi*150*x)*0.025
    hum *= 0.8+0.2*np.sin(2*np.pi*0.13*x)
    vent=bandpass(noise(n),180,1400)*0.12*(0.7+0.3*np.sin(2*np.pi*0.07*x))
    drips=np.zeros(n)
    for p in rng.integers(0,n-int(1*SR),16):
        ln=int(0.35*SR); f=rng.uniform(700,1500)
        d=np.sin(2*np.pi*f*np.linspace(0,ln/SR,ln)*np.exp(-np.linspace(0,3,ln)))*np.exp(-np.linspace(0,10,ln))*0.12
        drips[p:p+ln]+=d
    groan=np.zeros(n)
    for p in rng.integers(0,n-int(3*SR),3):
        ln=int(3*SR); f=np.linspace(60,90,ln)
        g=np.sin(2*np.pi*np.cumsum(f)/SR)*np.hanning(ln)*0.05
        groan[p:p+ln]+=g
    base=hum+vent+drips+groan
    return np.stack([base+np.roll(drips,400)*0.5, base+np.roll(drips,-300)*0.5],axis=1)

def amb_lower():
    dur=44; n=int(dur*SR); x=t(dur)
    sub = np.sin(2*np.pi*32*x)*0.22*(0.7+0.3*np.sin(2*np.pi*0.03*x))
    sub2= np.sin(2*np.pi*48*x+1.3)*0.1
    air = bandpass(pink(n),40,600)*0.18
    whisper=np.zeros(n)
    for p in rng.integers(0,n-int(5*SR),7):
        ln=int(4*SR)
        w=bandpass(noise(ln),400,2400)*np.hanning(ln)
        # formant wobble
        f=rng.uniform(0.6,1.8); w*=0.4+0.6*np.abs(np.sin(2*np.pi*f*np.linspace(0,ln/SR,ln)))
        whisper[p:p+ln]+=w*0.045
    swell=np.zeros(n)
    for p in rng.integers(0,n-int(6*SR),4):
        ln=int(6*SR)
        s=bandpass(noise(ln),100,800)*np.sin(np.linspace(0,np.pi,ln))*0.06
        swell[p:p+ln]+=s
    base=sub+sub2+air+whisper+swell
    return np.stack([base+np.roll(whisper,2200)*0.4, base+np.roll(whisper,-1800)*0.4],axis=1)

# ---------- Music ----------
def music_menu():
    dur=56; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    chords=[(73.42,110.0,146.83),(65.41,98.0,130.81),(87.31,130.81,174.61),(73.42,110.0,146.83)]
    seg=dur/len(chords)
    for i,(a,b,c) in enumerate(chords):
        st=int(i*seg*SR); ln=int((seg+3)*SR)
        if st>=n: break
        ln=min(ln,n-st); xx=np.linspace(0,ln/SR,ln)
        e=np.sin(np.linspace(0,np.pi,ln))**0.6
        for f,amp in [(a,0.13),(b,0.08),(c,0.05)]:
            out[st:st+ln]+=np.sin(2*np.pi*f*xx+np.sin(2*np.pi*0.07*xx)*0.2)*e*amp
    # sparse piano-ish notes
    notes=[293.66,349.23,440.0,293.66,261.63,392.0,349.23,220.0]
    for i,f in enumerate(notes):
        p=int((4+i*5.7)*SR); ln=int(3.5*SR)
        if p+ln>=n: continue
        xx=np.linspace(0,ln/SR,ln)
        tone=np.sin(2*np.pi*f*xx)*np.exp(-xx*1.2)*0.11
        tone+=np.sin(2*np.pi*f*2*xx)*np.exp(-xx*2.5)*0.03
        out[p:p+ln]+=tone
    out=reverb(out, mix=0.35, length=3.0)
    return np.stack([out*0.9+np.roll(out,700)*0.1,out*0.9+np.roll(out,-700)*0.1],axis=1)

def music_tension():
    dur=32; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    pulse=0.5+0.5*np.sin(2*np.pi*(60/60)*x*2)**8
    out += np.sin(2*np.pi*55*x)*0.1*pulse
    out += np.sin(2*np.pi*82.4*x)*0.05*(0.5+0.5*np.sin(2*np.pi*0.1*x))
    out += bandpass(noise(n),2000,7000)*0.012
    # dissonant high string swells
    for f in [311.13,329.63,466.16]:
        out += np.sin(2*np.pi*f*x + np.sin(2*np.pi*0.05*x)*3)*0.012*(0.5+0.5*np.sin(2*np.pi*0.033*x+1))
    out=reverb(out,mix=0.25)
    return np.stack([out,out],axis=1)

def music_chase():
    dur=24; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    # heartbeat kick pattern
    beat=0.5  # 120 bpm
    for i in range(int(dur/beat)):
        p=int(i*beat*SR)
        ln=min(int(0.28*SR),n-p)
        if ln<=0: break
        xx=np.linspace(0,ln/SR,ln)
        f=np.linspace(110,42,ln)
        out[p:p+ln]+=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-xx*18)*0.45
    # pulsing bass
    for i in range(int(dur/beat)):
        p=int(i*beat*SR); ln=min(int(0.22*SR),n-p)
        if ln<=0: break
        xx=np.linspace(0,ln/SR,ln)
        out[p:p+ln]+=np.sin(2*np.pi*55*xx)*np.exp(-xx*10)*0.18
    # screech drone
    out += np.sin(2*np.pi*1244.5*x)*0.012*(0.5+0.5*np.sin(2*np.pi*0.4*x))
    out += np.sin(2*np.pi*1318.5*x)*0.01
    out = highpass(out,30)
    out = np.tanh(out*1.3)
    return np.stack([out,out],axis=1)

def music_ending():
    dur=50; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    chords=[(110.0,164.81,220.0),(98.0,146.83,196.0),(130.81,196.0,261.63),(110.0,164.81,220.0)]
    seg=dur/len(chords)
    for i,(a,b,c) in enumerate(chords):
        st=int(i*seg*SR); ln=min(int((seg+4)*SR),n-st)
        xx=np.linspace(0,ln/SR,ln); e=np.sin(np.linspace(0,np.pi,ln))**0.7
        for f,amp in [(a,0.12),(b,0.06),(c,0.04)]:
            out[st:st+ln]+=np.sin(2*np.pi*f*xx)*e*amp
    for i,f in enumerate([440.0,392.0,523.25,329.63,440.0]):
        p=int((6+i*7.2)*SR); ln=min(int(4*SR),n-p)
        if ln<=0: continue
        xx=np.linspace(0,ln/SR,ln)
        out[p:p+ln]+=np.sin(2*np.pi*f*xx)*np.exp(-xx*0.9)*0.1
    out=reverb(out,mix=0.4,length=3.5)
    return np.stack([out,out],axis=1)

# ---------- SFX ----------
def heartbeat():
    dur=2.2; n=int(dur*SR); out=np.zeros(n)
    for p,amp in [(0.0,1.0),(0.28,0.65)]:
        st=int(p*SR); ln=int(0.3*SR); xx=np.linspace(0,ln/SR,ln)
        f=np.linspace(75,38,ln)
        out[st:st+ln]+=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-xx*13)*amp
    out=lowpass(out,180)
    return np.stack([out,out],axis=1)

def stinger():
    dur=3.2; n=int(dur*SR); x=t(dur)
    rise=bandpass(noise(n),300,5000)*np.linspace(0,1,n)**2*0.5
    hit=np.zeros(n); st=int(0.55*SR); ln=int(2.4*SR); xx=np.linspace(0,ln/SR,ln)
    hit[st:st+ln]+=np.sin(2*np.pi*np.linspace(1800,600,ln)*xx)*np.exp(-xx*2.2)*0.35
    hit[st:st+ln]+=bandpass(noise(ln),1000,8000)*np.exp(-xx*4)*0.25
    sub=np.sin(2*np.pi*38*x)*np.exp(-x*1.1)*0.4
    out=rise+hit+sub
    return np.stack([out,out],axis=1)

def whisper():
    dur=4.5; n=int(dur*SR); out=np.zeros(n)
    for k in range(3):
        p=int((0.3+k*1.2)*SR); ln=min(int(2.4*SR), n-p)
        if ln <= 0: continue
        xx=np.linspace(0,ln/SR,ln)
        w=bandpass(noise(ln),300+k*150,2200)
        mod=0.35+0.65*np.abs(np.sin(2*np.pi*(1.7+k*0.3)*xx))
        out[p:p+ln]+=w*mod*np.hanning(ln)*0.18
    out=reverb(out,mix=0.5,length=2.5)
    return np.stack([out,np.roll(out,700)],axis=1)

def door_open():
    dur=1.8; n=int(dur*SR); x=t(dur)
    creak=bandpass(noise(n),250,1800)*0.3
    f=np.linspace(220,120,n)+np.sin(2*np.pi*7*x)*18
    creak+=np.sin(2*np.pi*np.cumsum(f)/SR)*0.06
    env=np.minimum(1,x*8)*np.exp(-x*0.8)
    return np.stack([creak*env,creak*env],axis=1)

def door_close():
    dur=0.9; n=int(dur*SR); x=t(dur)
    thud=np.sin(2*np.pi*60*x)*np.exp(-x*18)*0.7
    rattle=bandpass(noise(n),900,4500)*np.exp(-x*30)*0.3
    return np.stack([thud+rattle,thud+rattle],axis=1)

def door_locked():
    dur=1.1; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    for p in [0,0.13,0.27]:
        st=int(p*SR); ln=min(int(0.18*SR),n-st)
        xx=np.linspace(0,ln/SR,ln)
        out[st:st+ln]+=bandpass(noise(ln),600,3500)*np.exp(-xx*22)*0.4
        out[st:st+ln]+=np.sin(2*np.pi*180*xx)*np.exp(-xx*30)*0.2
    return np.stack([out,out],axis=1)

def pickup():
    dur=0.9; n=int(dur*SR); x=t(dur)
    out=np.sin(2*np.pi*660*x)*np.exp(-x*5)*0.18+np.sin(2*np.pi*990*x)*np.exp(-x*7)*0.1
    out+=np.sin(2*np.pi*1320*x)*np.exp(-x*9)*0.05
    return np.stack([out,out],axis=1)

def click(freq=1800, dur=0.08):
    n=int(dur*SR); x=t(dur)
    out=np.sin(2*np.pi*freq*x)*np.exp(-x*80)*0.25
    out+=bandpass(noise(n),2000,9000)*np.exp(-x*90)*0.1
    return np.stack([out,out],axis=1)

def success():
    dur=2.0; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    for i,f in enumerate([392.0,523.25,659.25]):
        st=int(i*0.18*SR); ln=min(int(1.6*SR),n-st); xx=np.linspace(0,ln/SR,ln)
        out[st:st+ln]+=np.sin(2*np.pi*f*xx)*np.exp(-xx*2.5)*0.14
    return np.stack([out,out],axis=1)

def error():
    dur=0.6; n=int(dur*SR); x=t(dur)
    out=np.sin(2*np.pi*110*x)*np.exp(-x*4)*0.2+np.sin(2*np.pi*116*x)*np.exp(-x*4)*0.15
    return np.stack([out,out],axis=1)

def step(surface):
    dur=0.35; n=int(dur*SR); x=t(dur)
    nz=noise(n)
    if surface=='gravel': base=bandpass(nz,300,2800)
    elif surface=='wood': base=bandpass(nz,150,1400)+np.sin(2*np.pi*120*x)*np.exp(-x*20)*0.3
    elif surface=='metal': base=bandpass(nz,700,5000)+np.sin(2*np.pi*280*x)*np.exp(-x*30)*0.2
    else: base=bandpass(nz,200,2200)
    out=base*np.exp(-x*28)*0.35
    out+=np.sin(2*np.pi*70*x)*np.exp(-x*35)*0.15
    return np.stack([out,out],axis=1)

def flashlight():
    n=int(0.25*SR); x=t(0.25)
    out=np.zeros(n)
    for p,f in [(0.0,2400),(0.1,1600)]:
        st=int(p*SR); ln=min(int(0.08*SR),n-st); xx=np.linspace(0,ln/SR,ln)
        out[st:st+ln]+=np.sin(2*np.pi*f*xx)*np.exp(-xx*90)*0.25
    return np.stack([out,out],axis=1)

def locker():
    dur=1.4; n=int(dur*SR); x=t(dur)
    out=bandpass(noise(n),250,2600)*np.exp(-x*3)*0.2
    out+=np.sin(2*np.pi*95*x)*np.exp(-x*8)*0.3
    out+=np.sin(2*np.pi*880*x)*np.exp(-x*18)*0.1
    return np.stack([out,out],axis=1)

def radio_static():
    dur=8; n=int(dur*SR); x=t(dur)
    out=bandpass(noise(n),400,6000)*0.16
    out*=0.6+0.4*np.sin(2*np.pi*0.8*x)**2
    return np.stack([out,np.roll(out,300)],axis=1)

def generator():
    dur=5; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    rpm=np.linspace(0,1,n)
    out+=np.sin(2*np.pi*np.cumsum(20+40*rpm)/SR)*0.2*rpm
    out+=bandpass(noise(n),100,1500)*0.15*rpm
    out*=np.minimum(1,x*1.5)
    return np.stack([out,out],axis=1)

def alarm():
    dur=6; n=int(dur*SR); x=t(dur)
    gate=(np.sin(2*np.pi*1.6*x)>0).astype(float)
    out=np.sin(2*np.pi*760*x)*0.12*gate+np.sin(2*np.pi*570*x)*0.08*gate
    out+=bandpass(noise(n),300,3000)*0.02
    return np.stack([out,out],axis=1)

def elevator():
    dur=7; n=int(dur*SR); x=t(dur)
    out=np.sin(2*np.pi*48*x)*0.14+np.sin(2*np.pi*96*x)*0.05
    out+=bandpass(noise(n),100,900)*0.06
    ding=np.zeros(n); st=int(5.6*SR); ln=min(int(1.2*SR),n-st); xx=np.linspace(0,ln/SR,ln)
    ding[st:st+ln]+=np.sin(2*np.pi*880*xx)*np.exp(-xx*3)*0.18
    return np.stack([out+ding,out+ding],axis=1)

def drip():
    dur=1.8; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    for p,f in [(0.0,1200),(0.7,900)]:
        st=int(p*SR); ln=min(int(0.25*SR),n-st); xx=np.linspace(0,ln/SR,ln)
        out[st:st+ln]+=np.sin(2*np.pi*f*np.exp(-xx*2)*xx)*np.exp(-xx*16)*0.2
    out=reverb(out,mix=0.5,length=1.5)
    return np.stack([out,out],axis=1)

def breath():
    dur=3.5; n=int(dur*SR); x=t(dur)
    out=bandpass(noise(n),500,2200)*0.12
    env=np.minimum(1,x*2)*np.minimum(1,(dur-x)*2)
    out*=env*(0.6+0.4*np.sin(2*np.pi*0.5*x))
    return np.stack([out,np.roll(out,500)],axis=1)

def damage():
    dur=1.2; n=int(dur*SR); x=t(dur)
    out=np.sin(2*np.pi*np.linspace(90,40,n)*x)*np.exp(-x*3)*0.4
    out+=bandpass(noise(n),200,3000)*np.exp(-x*6)*0.25
    return np.stack([out,out],axis=1)

def save_sound():
    dur=1.5; n=int(dur*SR); x=t(dur)
    out=np.zeros(n)
    for i,f in enumerate([523.25,783.99]):
        st=int(i*0.16*SR); ln=min(int(1.2*SR),n-st); xx=np.linspace(0,ln/SR,ln)
        out[st:st+ln]+=np.sin(2*np.pi*f*xx)*np.exp(-xx*4)*0.1
    return np.stack([out,out],axis=1)

def tape():
    dur=9; n=int(dur*SR); x=t(dur)
    out=bandpass(noise(n),200,5000)*0.1
    out+=np.sin(2*np.pi*60*x)*0.03
    out*=0.6+0.4*np.sin(2*np.pi*3*x)**2
    return np.stack([out,np.roll(out,200)],axis=1)

def thunder():
    dur=6; n=int(dur*SR); x=t(dur)
    out=lowpass(noise(n),180)*np.exp(-x*0.6)*1.2
    out+=lowpass(noise(n),600)*np.exp(-x*1.4)*0.3
    out*=np.minimum(1,x*8)
    return np.stack([out,np.roll(out,900)],axis=1)

def presence():
    dur=3.5; n=int(dur*SR); x=t(dur)
    out=bandpass(noise(n),80,900)*0.2
    out*=0.4+0.6*np.sin(2*np.pi*0.7*x)**2
    out+=np.sin(2*np.pi*np.linspace(55,35,n)*x)*0.12
    out=reverb(out,mix=0.3)
    return np.stack([out,out],axis=1)

def gust():
    dur=3.2; n=int(dur*SR); x=t(dur)
    out=bandpass(pink(n),80,1400)*np.sin(np.linspace(0,np.pi,n))**1.4*0.5
    return np.stack([out,np.roll(out,400)],axis=1)

print("Generating audio...")
write('amb_forest', amb_forest(), loop=True, xfade=2.0)
write('amb_rain', amb_rain(), loop=True, xfade=2.0)
write('amb_town', amb_town(), loop=True, xfade=2.0)
write('amb_facility', amb_facility(), loop=True, xfade=2.0)
write('amb_lower', amb_lower(), loop=True, xfade=2.5)
write('music_menu', music_menu(), loop=True, xfade=2.0)
write('music_tension', music_tension(), loop=True, xfade=1.5)
write('music_chase', music_chase(), loop=True, xfade=1.0)
write('music_ending', music_ending(), loop=True, xfade=2.0)
write('heartbeat', heartbeat(), loop=True, xfade=0.2)
write('stinger', stinger())
write('whisper', whisper())
write('door_open', door_open())
write('door_close', door_close())
write('door_locked', door_locked())
write('pickup', pickup())
write('click', click())
write('success', success())
write('error', error())
write('ui_hover', click(2400,0.04))
for surf in ['gravel','wood','concrete','metal']:
    for i in range(2):
        write(f'step_{surf}_{i+1}', step(surf))
write('flashlight', flashlight())
write('locker', locker())
write('radio_static', radio_static(), loop=True, xfade=0.5)
write('generator', generator())
write('alarm', alarm(), loop=True, xfade=0.5)
write('elevator', elevator())
write('drip', drip())
write('breath', breath(), loop=True, xfade=0.5)
write('damage', damage())
write('save', save_sound())
write('tape', tape(), loop=True, xfade=0.5)
write('thunder', thunder())
write('presence', presence())
write('gust', gust())
print("Done.")
