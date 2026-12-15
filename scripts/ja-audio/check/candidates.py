"""Step 5: keep only differences where the heard kana is another real reading of the word. arg: A"""
import json,re,collections,html as H
m=json.load(open('src/lib/furigana-map.json'))
import sys; from labels import SAME
def ph(s):
    o=''
    from labels import VOW
    for c in s:
        c=SAME.get(c,c); p=o[-1:] ; v=VOW.get(p,'') if p!='ー' else next((VOW.get(x) for x in reversed(o) if x!='ー'),'')
        if o and c in 'あいうえお' and (c==v or (c=='う' and v=='お') or (c=='い' and v=='え')): c='ー'
        o+=c
    return o
R=collections.defaultdict(set)
for h in list(m.values()):
    for b,r in re.findall(r'<ruby>([^<]*)<rt>([^<]*)',h): R[b].add(ph(r))
EX={'他':'ほか た','何時':'なんじ いつ なんどき','山':'さん やま ざん','人':'にん じん ひと びと','犬':'いぬ けん','物':'もの ぶつ もつ','中':'なか ちゅー じゅー','父':'ちち とー','母':'はは かー','兄':'にー あに','姉':'ねー あね','日':'ひ び にち か じつ','空':'あ す そら から くー','行':'い おこな ゆ こー ぎょー','大事':'だいじ おーごと','辛':'から つら','角':'かど かく つの','下':'した もと げ か','方':'かた ほー がた','店':'みせ てん','家':'いえ うち や か','米':'こめ べー まい','年':'とし ねん','車':'くるま しゃ ぐるま','着':'き つ ちゃく ぎ','間':'あいだ ま かん けん','抱':'だ いだ かか','初':'はつ しょ はじ','読':'よ どく よみ','御':'ご おん お','皆':'みな かい みんな','所':'ところ しょ じょ どころ','時':'とき じ どき','今':'いま こん','今日':'きょー こんにち','新':'しん あたら','生':'なま せー しょー い う','形':'かたち けー がた','上':'うえ じょー あ のぼ かみ','体':'からだ たい','温':'あたた ぬく おん','洗':'あら せん','巡':'まわ めぐ','失':'うしな な','描':'えが か','出':'で だ','入':'い はい','止':'と や ど','雨':'あめ あま','放':'はな ほー','船便':'ふなびん せんびん','台北':'たいぺー','十分':'じゅっぷん じゅーぶん','新竹':'しんたけ しんちく','口':'くち ぐち こー','秋':'あき しゅー','歩':'ほ ぽ っぽ ある','通':'とー どー つー かよ','小屋':'こや ごや','雪道':'ゆきみち せつどー','得':'え う とく','刃':'は やいば','鬼':'おに き','降':'ふ お','来':'き く こ','何':'なに なん','一人':'ひとり いちにん','君':'きみ くん','花':'はな か','後':'あと ご のち うし','開':'あ ひら','空き家':'あきや','不足':'ふそく ぶそく','飯':'はん めし','箱':'はこ ばこ','達':'たち だち たっ','２、３日':'','七時間':'ななじかん しちじかん','土':'ど つち','等':'とー など','一':'いち いっ はじめ ひと','引':'ひ び','間に合':'まにあ あいだにあ'}
for k,v in EX.items(): R[k]|=set(v.split())
dk=str.maketrans('かきくけこさしすせそたちつてとはひふへほ','がぎぐげござじずぜぞだじずでどばびぶべぼ'); pk=str.maketrans('はひふへほ','ぱぴぷぺぽ')
def fam(b):
    s=set(R[b]); 
    for r in list(s): s|={r[:1].translate(dk)+r[1:],r[:1].translate(pk)+r[1:]}
    return s
D=json.load(open('node_modules/.ja-check/'+(sys.argv+['B'])[1]+'_diff.json')); rows=[]
for w,r,t,v in D:
    f=fam(w)
    for g,src in v:
        if g!=r and (g in f or g.rstrip('ー') in f and g!=r.rstrip('ー')) : rows.append((w,r,g,src))
if __name__=='__main__': json.dump(rows,open('node_modules/.ja-check/rows.json','w'),ensure_ascii=False)
print(len(rows))
g=collections.defaultdict(list)
for w,r,h,s in rows:
    i=s.find(w[:1]); i=max([x.start() for x in re.finditer(re.escape(w),s)] or [0]) if s.count(w)==1 else i
    g[(w,r,h)].append(s if len(s)<24 else s[max(0,i-9):i+9])
for (w,r,h),v in sorted(g.items()): print(f'{w} {r}→{h} {len(v)}: '+' | '.join(v[:14]))
