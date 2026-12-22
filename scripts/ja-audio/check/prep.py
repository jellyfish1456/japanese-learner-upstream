"""Step 1: log-mel features + expected phonetic kana for every clip. args: [set name=A] [json list of mp3 names: only these]"""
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
    T=fugashi.Tagger(); m=json.load(open('src/lib/furigana-map.json')); d='public/audio/ja'; name=(sys.argv+['A'])[1] if len(sys.argv)>1 else 'A'; only=set(json.load(open(sys.argv[2]))) if len(sys.argv)>2 else None; out='node_modules/.ja-check/'+name; os.makedirs('node_modules/.ja-check',exist_ok=True)
    # J button sentences carry their readings as [漢字|かな] in de-ja.json, not in the furigana map
    R=re.compile(r'\[([^|\]]+)\|([^\]]+)\]')
    for v in json.load(open('src/data/trans/de-ja.json')).values(): m.setdefault(R.sub(r'\1',v),R.sub(r'<ruby>\1<rt>\2</rt></ruby>',v))
    NOTE=re.compile(r'（(?!＝|人・物|兄・弟|姉・妹|男性|笑|\d+分)[^）ぁ-んァ-ヶ]*[一-鿿][^）ぁ-んァ-ヶ]*）|\s*(?:vs|≒|≈)\s*')
    rows=[];skip=[]
    for j in json.load(open('scripts/ja-audio/jobs.json')):
        if only is not None and j['file'] not in only: continue
        s=re.sub(r'\s+',' ',j['src']).strip(); h=m.get(j['src'],j['src'])
        h=re.sub(r'\s+',' ',h).strip()
        s,h=NOTE.sub('',s),NOTE.sub('',h)  # Chinese notes are not spoken
        l=label(s,h,T)
        if not l or not l[0]: skip.append(j['src']); continue
        rows.append([j['file'],j['src'],l[0],l[1]])
    print(len(rows),'skip',len(skip))
    with ProcessPoolExecutor(8) as ex: M=list(ex.map(mel,[d+'/'+r[0] for r in rows],chunksize=50))
    np.savez(out+'.npz',x=np.concatenate(M),n=[len(a) for a in M]); json.dump([rows,skip],open(out+'.json','w'),ensure_ascii=False)
    print(sum(len(a) for a in M)/360000,'hours')
