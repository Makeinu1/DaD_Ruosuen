from PIL import Image, ImageDraw, ImageFont, ImageOps
import sys
B=sys.argv[1]; OUT=sys.argv[2]
F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
P=[('C1','0–6','湖に何か巨大なものがいる','岸の岩の上 24mm 固定。月の道の上を水中の黒い影が右→左','暗い。明るいのは月の道だけ'),
 ('C2','6–12','それが鯨だ','水面すれすれ 35mm。柱の足を背に潮と背の弧、潜りかけ','暗い。柱の足と柱が背後に'),
 ('C3a','12–22','こちらへ来る','冒険者の目 18mm 手持ち一続き：迫る頭','暗い。柱の光を背に影'),
 ('C3b','〃','襲わずに頭上を抜けた','〃 見上げて腹、レンズに水滴','暗い'),
 ('C3c','〃','左へ戻っていく','〃 約125°振り返り、左へ傾いて去る','暗い。足元の月光の溜まり'),
 ('C5','22–30','月光に触れた瞬間、鯨が光った','岸 50mm 固定。月光の幕の中で頭から尾へ灯る途中','暗い。月光の幕と鯨'),
 ('C6','30–36','光が通った所から花が咲く','花の原 24mm。手前は開いた花、奥は蕾、鯨は上の縁の光','暗い。花と鯨の光'),
 ('C7','36–42','花弁が離れ、舞い上がる','一輪のそば 50mm。離れた花弁が一瞬止まる','暗い。奥に鯨の光のボケ'),
 ('C8a','42–50','決め：光る鯨が月光の射す花吹雪を泳ぐ','岸から見上げ 70mm。柱を横切る全身、手前に明るいボケ','暗い。月光の柱'),
 ('C8b','50–56','一漕ぎで花吹雪が波打つ','やや引き 55mm。尾の一打の輪の波','暗い。月光の柱'),
 ('C9','56–60','鯨が上へ抜けていく','花吹雪の中から見上げ 24mm。柱の中を腹を見せて下→上','暗い。月光の柱'),
 ('C10','60–70','鯨が月へ帰った','柱の足から軸を見上げ 100mm。月の円盤に鯨（見かけ4.5°）','柱の中。月が一番明るい'),
 ('C11','70–80','花と雪だけが残った','C1 と同じ岸の画。降る花弁と波紋','暗い。月の道')]
tw,th=480,270; cap=100; cols=4; pad=12; head=70
rows=(len(P)+cols-1)//cols
W=cols*tw+(cols+1)*pad; H=head+rows*(th+cap+pad)+pad+ 250
S=Image.new('RGB',(W,H),(18,18,22)); d=ImageDraw.Draw(S)
f1=ImageFont.truetype(F,30); f2=ImageFont.truetype(F,19); f3=ImageFont.truetype(F,15)
d.text((pad,16),'エンディング 正本 v17 絵コンテ v2（粘土・狙いの一枚）　11カット・80秒',font=f1,fill=(235,235,235))
for i,(n,t,a,b,bg) in enumerate(P):
    r,c=divmod(i,cols); x=pad+c*(tw+pad); y=head+r*(th+cap+pad)
    im=Image.open(f'{B}/{n}.webp').resize((tw,th),Image.LANCZOS); S.paste(im,(x,y))
    d.text((x+2,y+th+6),f'{n}  {t}秒　{a}',font=f2,fill=(240,240,240))
    d.text((x+2,y+th+36),b,font=f3,fill=(170,170,175))
    d.text((x+2,y+th+60),'背景：'+bg,font=f3,fill=(140,170,200))
# 160 px grey check strip
y0=H-240; d.text((pad,y0-4),'自己確認：幅160画素・白黒',font=f3,fill=(170,170,175)); x=pad; y=y0+18
for n,*_ in P:
    g=ImageOps.grayscale(Image.open(f'{B}/{n}.webp')).resize((160,90),Image.LANCZOS)
    if x+160>W: x=pad; y+=96
    S.paste(g.convert('RGB'),(x,y)); d.text((x+3,y+2),n,font=f3,fill=(255,200,0)); x+=166
S.save(OUT,quality=90); print(S.size)
