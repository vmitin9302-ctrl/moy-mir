"""blender -b -t 6 -P packages/lesson-engine/custom-art.py"""
from pathlib import Path
import runpy, sys

# Reuse the workshop materials, camera and lights without rebuilding the sets.
sys.argv[:] = [sys.argv[0], "--", "custom"]
studio = runpy.run_path(str(Path(__file__).with_name("workshop.py")))
globals().update({k: v for k,v in studio.items() if not k.startswith("_")})
out = Path(__file__).with_name("custom-art")
out.mkdir(exist_ok=True)
bake.__globals__["out"] = out

def render(name):
    bake(name,3.8,0,.12)

for i in (-1,1):
    prism([(-.61,0),(0,1.11),(.62,0)],i*.898,0,.511,orange,.59,.15)
    prism([(-.31,0),(0,.55),(.32,0)],i*.898,-.32,.763,pink,.129,.073)
ball(0,0,-.196,orange,1.47,1,1.231)
for i in (-1,1):
    eye(i*.618,-.913,-.044,.197)
    ball(i*.248,-.966,-.566,cream,.39,.182,.274)
    for j in range(2):
        wire([(i*.763,-.926,-.443-.201*j),(i*1.57,-.9,-.359-.43*j)],wood,.042)
    ball(i*.327,-.69,.668,wood,.102,.147,.279,i*.202)
ball(0,-1.129,-.413,ink,.178,.119,.133)
render("cat")

ball(-.379,0,.127,oak,1.151,.745,1.154)
wire([(-.379+.068*i*sin(.733*i),-.757+.002*i*i,.127+.068*i*cos(.733*i)) for i in range(13)],wood,.099)
ball(0,0,-.954,leaf,1.548,.493,.429)
ball(1.056,0,-.36,leaf,.464,.471,.722)
for i in (-1,1):
    rod(1.072+i*.208,0,.628,jade,.065,.971,.156*i)
    ball(1.072+i*.301,0,1.143,leaf,.237)
    eye(1.072+i*.301,-.21,1.143,.091)
smile(1.04,-.49,-.316,.159)
render("snail")

rod(0,0,-.192,red,.279,2.453,t=1.373,e=.517)
ball(0,0,.503,red,1.224,1.19,.586)
for i in range(-2,3):
    ball(i*.347,0,1.14,jade,.21,.41,.592,i*.619)
for i in range(4):
    z=.583-i*.463
    a=1.172-i*.195
    for j in range(i%2,7,2):
        t=(j-3)*.343
        ball(a*sin(t),-a*cos(t),z,butter,.061,.073,.128)
render("berry")

for x,y,z in [(-.735,.03,.572),(.735,0,.542),(0,-.481,-.642)]:
    ball(x,y,z,"4754ac",.86)
    star(x,y-.773,z+.299,ink,.343)
ball(.424,.22,1.196,jade,.666,.233,.233,-.511)
render("blueberry")

ball(0,0,0,"ce884b",1.589,1,1.169,-.522)
for x,z in [(-.56,.321),(.44,.54),(.67,-.356),(-1,-.37),(-.17,-.699)]:
    ball(x,-.925+.141*(x*x+z*z),z,wood,.103,.089,.072)
render("potato")

disc(0,0,0,white,1.617,.326)
ring(0,-.14,0,blue,1.424,.111)
disc(0,-.161,0,"c7dfeb",1.13,.077)
disc(0,-.204,0,white,1.023,.062)
render("plate")

for i,c in [(-1,teal),(1,red)]:
    x=.746*i
    box(x,0,.273,c,.972,.86,2.227,.288)
    box(x,0,1.18,cream,1.122,.949,.552,.185)
    box(x-.174,0,-.881,c,1.371,.866,.914,.412)
    star(x,-.47,.274,butter,.331)
render("socks")

rod(0,0,-.423,butter,1.693,.267,e=.12)
ball(0,0,.169,butter,1.122,1.122,.921)
rod(0,0,-.126,red,1.164,.369)
blossom(.449,-1.126,-.126,white,.28)
render("hat")

ball(0,0,-.222,red,1.27,.869,1.359)
wire([(0,-.854,-1.073),(0,-.903,.68)],ink,.053)
for i in (-1,1):
    ball(i*.483,-.788,.095,ink,.232)
    ball(i*.673,-.684,-.69,ink,.193)
    for j in range(3):ball(1.177*i,0,.254-.59*j,ink,.409,.137,.117)
ball(0,0,1,ink,.789,.632,.568)
for i in (-1,1):ball(i*.29,-.593,1.035,white,.138)
render("ladybird")

ball(0,0,0,butter,1.44,1.02,1.097,-.482)
for i in (-1,1):ball(i*1.197,0,i*.655,butter,.245)
ball(.652,0,1.159,jade,.738,.256,.243,-.32)
render("lemon")

for i in (-1,0,1):ball(i*.568,0,-.312,oak,.663,.811,1.132,.27*i)
ball(0,0,.699,wood,1.281,.941,.589)
rod(.073,0,1.243,wood,.17,.619,.382)
render("nut")

star(0,0,0,butter,1.713)
render("star")
