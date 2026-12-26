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
im=Image.new('RGB',(256,128));d=ImageDraw.Draw(im)
for y in range(128):
 for x in range(256):
  c=mix('171849','ac5cd6',y/108)
  im.putpixel((x,y),mix(c,'50c9e4',(y/120)*(1-x/200)))
for j in range(125):
 x,y=R(0,255),R(0,98)
 if j%10==0:star(x,y,'fff2b7')
 else:rect(x,y,1,1,'e6ceff')
for i,c in enumerate(['ff779f','ff9851','ffe989','80ffac','5aedff','9085ff']):
 d.polygon([(138,52+i*2),(256,6+i*10),(256,16+i*10),(138,54+i*2)],fill=color(c))
for k,c in enumerate(['7151ae','463889','252054']):
 for x in range(256):
  y=int(108+k*12-abs(x-128)*.32+8*sin(x*.08+k*4)+R(-2,1))
  if y<128:rect(x,y,1,128-y,c)
  if k==2 and x%4==0:pine(x,y,R(4,22),c)
def facet(coords,c):d.polygon(coords,fill=color(c))
A,B,C,D,E=(126,21),(88,85),(168,85),(128,97),(125,66)
facet([A,B,E],'befbff');facet([A,C,E],'9c84ff');facet([B,D,E],'48cfeb');facet([C,D,E],'f385e5')
facet([A,(115,68),E],'faffff');facet([A,(142,72),E],'cdc6ff')
facet([B,(115,68),E],'83ecfc');facet([D,E,(142,72)],'8b81fe')
d.line([A,B,D,C,A],fill='#fff5ee',width=2)
d.line([(0,56),(105,56)],fill='#d7ffff',width=3)
for x,y in [(104,56),(125,22),(98,82),(161,81),(74,36),(177,32)]:star(x,y,'ffffff')
im.save('public/prism.png')
