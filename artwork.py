"""Generate Arcadia's low-resolution pixel landscapes and game tiles with Pillow."""
from PIL import Image,ImageDraw,ImageColor
from math import sin,cos,pi
import random as r
r.seed(85)
R=r.randint
def color(c):return ImageColor.getrgb('#'+c) if type(c)==str else c
def mix(a,b,t):return tuple(round(u+(v-u)*min(1,max(0,t))) for u,v in zip(color(a),color(b)))
def rect(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),color(c))
def dot(x,y,s,c):d.ellipse((x-s,y-s,x+s,y+s),color(c))
def star(x,y,c):
 rect(x-1,y,3,1,c);rect(x,y-2,1,5,c)
def pine(x,y,h,c):
 rect(x,y-h,1,h,c)
 for j in range(1,h-1):
  w=int((j%max(3,h//5)*.42+j*.13))
  rect(x-w,y-h+j,2*w+1,1,c)
im=Image.new('RGB',(500,140));d=ImageDraw.Draw(im)
for y in range(140):
 for x in range(500):
  c=mix('192044','7254aa',y/62)
  dist=abs(x-366)
  c=mix(c,mix('ff796d','ffe799',(y-52)/40),(y-21)/59-dist/290)
  im.putpixel((x,y),mix(c,'171e40',(310-x)/155))
for j in range(190):
 x,y=R(0,499),R(0,62)
 if j%17==0:star(x,y,'fff4ce')
 else:rect(x,y,1,1,r.choice(['ffc0ad','aba5ea','ffffff']))
for x,y in [(299,15),(448,8),(250,50)]:
 for i in range(23):rect(x-i,y+i//2,2,1,mix('fff6d9',im.getpixel((x-i,y+i//2)),i/23))
for s in range(44,19,-1):
 for y in range(60-s,61+s):
  dx=int((s*s-(y-60)**2)**.5)
  for x in range(366-dx,367+dx):im.putpixel((x,y),mix(im.getpixel((x,y)),'ffc978',.038))
dot(366,60,20,'fff8b8')
for x,y,w in [(288,51,43),(419,38,41),(336,68,16),(392,63,19),(256,29,17),(462,23,25)]:
 for j in range(w):
  a=R(-w,w);h=int((w-abs(a))*.22)+1
  rect(x+a,y-R(0,h),R(4,14),2,mix('fa807e','ffc08f',j/w))
 rect(x-w,y+2,2*w,1,'ffd5a3')
for k,c in enumerate(['c16488','804e89','493d79','292b59']):
 for x in range(500):
  yy=int(84+4*k-min(1,abs(366-x)/90)*(27+10*sin(x*.05+k*4)+4*sin(x*.17+k*2))-3*sin(x*.12)+R(-1,1))
  if yy<94:rect(x,yy,1,94-yy,c)
  if k==3 and R(0,2)==1:pine(x,yy+3,R(5,14),c)
for y in range(94,140):
 for x in range(500):
  v=y-94
  c=mix(im.getpixel((max(0,min(x+R(-5,5),499)),93-v)), '393c8b',.24+v/70)
  if abs(x-366)<R(6,19)+v*.25:c=mix('fff3ad','fc718c',R(0,10)/10)
  im.putpixel((x,y),c)
 for j in range(24):
  x=R(200,499);rect(x,y,R(3,15),1,mix(im.getpixel((x,y)),'ffb3a4',.32))
for k,c in enumerate(['192346','101831']):
 for x in range(500):
  dist=abs(x-365)
  yy=int(139+k*20-dist*.43+6*sin(x*.06+k*2))
  if yy<140:
   rect(x,yy,1,140-yy,c)
   if R(0,4)==1:pine(x,yy+2,R(6,17)+int((max(0,dist-80))*.4),c)
for x,y,h in [(455,114,64),(475,110,90),(494,114,71),(281,124,45),(268,121,70),(239,100,47),(295,132,28)]:pine(x,y,h,'0d162d')
im.save('public/dusk.png')
sprites=[
"""
      wwwww
    wwwwwwwww
   wwwwwwwwwww
  wwwwwwwwwwwwa
  wwwwwwwwwwwwa
 wwwkkwwwkkwwwaa
 wwwkkwwwkkwwwaa
 wwwkkwwwkkwwwaa
 wpwwwkkkwwwppaa
 wwwwwkkkwwwwwaa
 wwwwwwwwwwwwwaa
 wwwwwwwwwwwwaaa
 wwwawwwawwwawaa
 awa awa awa  aa
  a   a   a
""",
"""
         y
        yy   y
     y  yoo yy
     yo oooyy
   y yooooooy y
   yyooooooooy
  yoooaaaaaoooy
  yooawwwaaaooy
 yooawwaakkaaooy
 yooawaaakkaaooy
 yooaakaaaaaaooy
 yooaakakakaaoy
  yoaaaakkabboy
   yoaaaaabboy
    yybbbbbyy
""",
"""
             pp
            pwwp
           pwwppp
          aapppp
         awwaap
        yyawwa
       yyyooa
      yyyooo
     yyyooo
    yyyooo
   yyyooo
  yyyooo
  wwwoo
 wwwww
 kkw
kk
""",
"""
     wwwwwww
  wwwwwwwwwwwww
 wwwwwkkkwwwwwwa
 awwwwwwwwwwwwaa
 aawwwwwwwwwaaab
 aaaawwwwwaabbbb
 aaaaaawaaabbbwb
 awaaaaaaabbbwwb
 awwaaaaaabbbwwb
 aaaaaawaabbbbbb
 aaaaaawaabwwbbb
 aawaaaaaabwwbbb
  awwaaaaabbbbbb
    aaaaaabbbb
      aaaabb
""",
"""
       gggg
     ggwwgggg
    ggwgggggag
    gwggggggag
    ggkkggkkag
    ggkkggkkag
   aagggkkgggaa
 awwwaaaaaaaawwaa
wwaaaaaaaaaaaaaaaw
aabbyybbbyybbbyyba
  bbbbbbbbbbbbbb
     gggggggg
""",
"""
        w
       yyy
 y      y      y
yyy    yyy    yyy
 yy   yyyyy   yy
 ywyyyywyyyyyyyy
 ywyyyypyyyyyyyy
 yyyoopp pooyyyy
 yyyyooppooyyyyy
  yooooyooyoooy
  ooooooooooooo
  ywwyyyyyyyyyy
  ooooooooooooo
""".replace('pp p','pppp')]
for i,(a,b,f) in enumerate([('44328b','c78cff','392469'),('b02e42','ff9060','a3203d'),('08767e','59f7c9','14697a'),('323fa6','77baff','313980'),('302373','b378fa','332065'),('a43866','ffae55','8e3353')]):
 im=Image.new('RGB',(144,84));d=ImageDraw.Draw(im)
 for y in range(84):
  for x in range(144):
   im.putpixel((x,y),mix(a,b,1.26-((x-72)**2+(y-52)**2)**.5/68))
 for j in range(46):
  x,y=R(0,143),R(0,80)
  if j%5==0:star(x,y,'fff8bd')
  else:rect(x,y,1,1,mix(b,'ffffff',.5))
 for x in range(144):
  y=int(64+7*sin(x/10+i)+4*sin(x/4))
  rect(x,y,1,85-y,f)
  if i in [0,4] and R(0,4)==0:pine(x,y+2,R(5,24),f)
  if i in [1,5] and x%17==0:
   h=R(10,29);rect(x,72-h,10,h,f)
   for j in range(3):rect(x+4*j,70-h,2,4,f)
 if i==2:
  for x,y in [(15,34),(110,51),(87,14)]:rect(x,y,10,3,'ffd380')
 if i==4:
  dot(28,23,9,'ec87ca');d.line((13,29,43,17),fill='#ffcf97',width=2)
 palette=dict(k='201938',w='fff9f3',a=['c4baff','eda555','96a7d5','bcdafc','8196de','ffffab'][i],b=['958acc','b85529','194797','767dea','434384','fd7147'][i],o='ff783c',y='ffdc57',p='ff8091',g='80ffba')
 lines=sprites[i].strip('\n').splitlines()
 pixels=[(72-len(max(lines,key=len))+x*2,39-len(lines)+y*2,palette[ch]) for y,line in enumerate(lines) for x,ch in enumerate(line) if ch!=' ']
 for x,y,c in pixels:rect(x-2,y-2,6,8,'251940')
 for x,y,c in pixels:rect(x,y,2,2,c)
 for x,y in [(43,29),(97,46),(91,17)]:star(x,y,'fffdd6')
 im.save(f'public/tile{i}.png')
