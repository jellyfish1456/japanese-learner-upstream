"""Step 1: log-mel features + expected phonetic kana for every clip."""
import json,sys,os,re,subprocess,numpy as np,fugashi,warnings
warnings.filterwarnings('ignore')
from labels import label
from concurrent.futures import ProcessPoolExecutor
def mel(f):
    import librosa
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    y=np.frombuffer(raw,dtype=np.float32)
    m=librosa.feature.melspectrogram(y=y,sr=16000,n_fft=400,hop_length=160,n_mels=64,fmin=60)
    m=np.log(m+1e-5); return ((m-m.mean())/(m.std()+1e-5)).T.astype(np.float16)
if __name__=='__main__':
    T=fugashi.Tagger(); m=json.load(open('src/lib/furigana-map.json')); d='public/audio/ja'; out='node_modules/.ja-check/A'; os.makedirs('node_modules/.ja-check',exist_ok=True)
    rows=[];skip=[]
    for j in json.load(open('scripts/ja-audio/jobs.json')):
        s=re.sub(r'\s+',' ',j['src']).strip(); h=m.get(j['src'],j['src'])
        h=re.sub(r'\s+',' ',h).strip()
        l=label(s,h,T)
        if not l or not l[0]: skip.append(j['src']); continue
        rows.append([j['file'],j['src'],l[0],l[1]])
    print(len(rows),'skip',len(skip))
    with ProcessPoolExecutor(8) as ex: M=list(ex.map(mel,[d+'/'+r[0] for r in rows],chunksize=50))
    np.savez(out+'.npz',x=np.concatenate(M),n=[len(a) for a in M]); json.dump([rows,skip],open(out+'.json','w'),ensure_ascii=False)
    print(sum(len(a) for a in M)/360000,'hours')
