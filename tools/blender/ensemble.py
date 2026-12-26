"""Shape language and motion accents for the eight subject guides.
All dimensions are metres in the same Z-up studio used by build.py.
"""
from math import sin, cos, pi, tau

# Coat, trim, accessory, outer head width, cheek patch, iris, gesture strength.
PROFILES = {
    'sonya': ('8565aa','513964','26afad',.984,'fff0ce','c66b2b',.84),
    'plyusha': ('c37543','894632','5887c5',.918,'ffe0b0','844631',.89),
    'pryg': ('c1dbea','7798bf','ec6961',.803,'fffbef','39749e',1.13),
    'bip': ('fffbef','234563','0cb6a4',.865,'fffbef','20cdd4',.94),
    'murchik': ('9e8bd2','67559e','4794cd',.878,'fff4dd','268678',1.05),
    'shurshik': ('efc794','68404a','619b51',.824,'ffe5b6','a46030',.84),
    'iskorka': ('ce5428','8d3430','26afad',.854,'ffdda0','7c422d',1.065),
    'ponya': ('fff9ee','373951','75cba6',.95,'fff9ee','766496',.72),
}
CLIPS = ('idle','breathing','blink','wave','talk','happy','smile','give_hint','goodbye',
         'point_left','point_right','point_down','look_left','look_right','think','surprise','celebrate')


def build(a, name):
    oval, box, sweep, curve, blend = a.oval, a.box, a.sweep, a.curve, a.blend
    cream, peach, ink, white, gold, teal, sun = a.cream,a.peach,a.ink,a.white,a.gold,a.teal,a.sun
    fur,trim,cloth,width,patch,iris,_=PROFILES[name]
    owl,bot,panda,bear,cat,hare,squirrel,hog=[name==k for k in
        ('sonya','bip','ponya','plyusha','murchik','pryg','iskorka','shurshik')]
    bones={'body':((0,0,.29),None),'chest':((0,0,.526),'body'),
           'head':((0,0,1.49),'chest'),'scarf':((0,-.431,1.35),'chest')}
    if cat or squirrel:
        bones.update({'tail':((-.16,.26,.5),'body'),'tail_tip':((-1.05,.64,1.27),'tail')})
    for s in [-1,1]:
        ear,arm,elbow,paw,leg,foot=[f'{k}{s}' for k in ['ear','arm','elbow','hand','leg','foot']]
        bones.update({ear:((s*.474,0,2.637),'head'),arm:((s*.464,0,1.274),'chest'),
                      elbow:((s*.658,-.045,.979),arm),paw:((s*.723,-.132,.763),elbow),
                      leg:((s*.259,0,.552),'body'),foot:((s*.274,-.02,.216),'body')})

    def feather(path,color,joint,depth=.66,res=14):
        sweep(curve(path),color,joint,depth,res)

    def leaf(x,y,z,r,tilt,c,joint):
        oval((x,y,z),(.083*r,.04*r,.172*r),c,joint,tilt,.33,14)
        sweep([(x+t*sin(tilt)*r,y-.036*r,z+t*cos(tilt)*r,.011*r)
               for t in [-.136,-.023,.11]],cream,joint,n=6)

    # Form each torso as one continuous surface, with weight transfer above the pelvis.
    bulk=.635 if bear or panda or owl else .506 if not hare else .477
    skin=lambda v:blend('body','chest',(v.z-.415)/.46)
    if bot:
        box((0,0,.952),(.51,.373,.519),fur,.27,'chest',steps=6)
        box((0,-.334,.905),(.353,.083,.242),trim,.087,'chest')
        # Glowing signal bars and side lights echo the forehead antenna.
        for i,h in enumerate([.072,.126,.157,.103,.046]):
            box(((i-2)*.115,-.422,.897),(.035,.018,h),[gold,sun,teal,teal,'49ccec'][i],.017,'chest',steps=2)
        oval((0,0,1.475),(.286,.262,.239),trim,'chest')
        oval((0,-.358,1.279),(.087,.047,.087),gold,'scarf')
    else:
        if panda:
            a.banded(lambda:oval((0,.025,.955),(bulk,.486,.728),trim,skin,taper=.17,n=28),fur,
                     lambda z:.47<z<1.09)
        else:
            oval((0,.025,.955),(bulk,.486,.728),fur,skin,taper=.17,n=28)
        if owl:
            oval((0,-.325,.869),(.467,.197,.523),patch,'chest',taper=.13,n=22)
            for j in range(3):
                for i in range(3-j):
                    x=(i-1+j/2)*.212
                    z=1.139-.191*j
                    y=-.522+.41*(z-.872)**2+.52*x*x
                    sweep([(x-.08,y,z,.012),(x,y-.018,z-.064,.036),(x+.08,y,z,.012)],
                          'e1b586' if j%2 else 'ce976f','chest',.5,n=8)
        elif bear:
            oval((0,0,.66),(.647,.514,.363),cloth,skin,n=22)
            box((0,-.431,.963),(.344,.095,.275),cloth,.094,'chest',steps=4)
            for s in [-1,1]:
                sweep([(s*.29,-.455,1.057,.072),(s*.335,-.419,1.25,.082),(s*.365,-.149,1.498,.084)],cloth,'chest',.69)
                oval((s*.266,-.53,1.146),(.053,.019,.053),gold,'chest')
            # Three counting beads fixed to the bib.
            box((0,-.536,.911),(.24,.01,.018),cream,.009,'chest')
            for i,c in enumerate(['ec6961',sun,teal]):
                oval(((i-1)*.166,-.55,.911),(.067,.037,.076),c,'chest')
        elif panda:
            for s in [-1,1]:
                sweep([(s*.37,-.244,1.398,.149),(s*.288,-.425,1.251,.148),
                       (s*.105,-.467,1.132,.135)],cloth,'chest',.75)
            for i in range(-2,3):
                oval((i*.057,-.557,1.121+cos(i*.81)*.055),(.054,.044,.112),
                     'ed91a3' if i%2 else 'fdb5b3','scarf',i*.529,.17,14)
            oval((0,-.59,1.082),(.073,.036,.041),gold,'scarf')
        else:
            oval((0,-.343,.911),(.352,.161,.475),patch,'chest',taper=.13,n=22)
        if hog:
            sweep([(-.388,-.267,1.435,.059),(-.108,-.5,1.058,.061),(.306,-.482,.723,.064)],trim,'chest',.45)
            box((.311,-.439,.742),(.273,.136,.223),'b75c35',.106,'chest')
            box((.311,-.557,.837),(.276,.05,.114),'d98643',.05,'chest')
            oval((.308,-.627,.772),(.054,.016,.054),gold,'chest')
            leaf(-.256,-.49,1.274,.75,-.87,cloth,'scarf')
        elif bear or cat:
            for s in [-1,1]:
                oval((s*.147,-.479,1.336),(.171,.075,.124),cloth if cat else 'ec6961','scarf',s*.181)
                oval((s*.187,-.549,1.361),(.032,.011,.031),cream,'scarf',n=10)
            oval((0,-.517,1.335),(.091,.083,.096),gold,'scarf')
        elif not panda:
            oval((0,-.007,1.374),(.578,.522,.155),cloth,'chest',.037,n=20)
            if owl:
                for s in [-1,1]:
                    box((s*.082,-.552,1.345),(.084,.031,.114),gold,.016,'scarf',(0,-s*.28,0),2)
                    box((s*.075,-.584,1.362),(.069,.01,.092),cream,.007,'scarf',(0,-s*.28,0),1)
            elif hare:
                for s in [-1,1]:
                    sweep([(s*.29,-.454,1.36,.039),(s*.358,-.414,1.191,.038),
                           (s*.371,-.377,.811,.053),(s*.269,-.381,.576,.049)],cloth,'chest',1)
                for i in range(2):
                    box((0,-.508,.836+i*.081),(.215,.02,.021),cloth,.018,'scarf')
            else:
                for i in [-1,1]: leaf(i*.075,-.544,1.304,.77,i*.92,'8cbd45','scarf')
                oval((0,-.605,1.262),(.094,.055,.126),'8f4731','scarf')
                oval((0,-.617,1.33),(.111,.058,.071),gold,'scarf')

    # The tail is a single curved skin for the two long-tailed species.
    if cat:
        a.banded(lambda:feather([(-.22,.26,.581,.134),(-.791,.439,.44,.143),(-1.128,.558,.661,.156),
                 (-1.14,.579,1.066,.149),(-1.151,.523,1.334,.163),(-1.303,.432,1.449,.156),
                 (-1.431,.369,1.382,.115),(-1.476,.313,1.266,.013)],
                fur,lambda v:blend('tail','tail_tip',(v.z-.96)/.28),1,18),
                trim,lambda z:.695<z<.829 or .964<z<1.078)
    elif squirrel:
        path=[(-.179,.36,.491,.107),(-.692,.635,.579,.259),(-1.164,.693,.796,.372),
              (-1.463,.755,1.191,.444),(-1.497,.707,1.768,.477),(-1.322,.66,2.148,.421),
              (-1.043,.603,2.216,.263),(-1.018,.58,2.037,.165),(-1.147,.569,1.955,.051)]
        tail=lambda v:blend('tail','tail_tip',(v.z-.927)/.663)
        feather(path,fur,tail,.985,22)
        feather([(-.543,.39,.61,.055),(-1.037,.328,.785,.159),(-1.386,.313,1.186,.196),
                 (-1.411,.276,1.701,.178),(-1.307,.271,2.076,.124),(-1.118,.323,2.281,.018)],patch,tail,.6)
    elif not bot and not hog:
        oval((0,.483,.661),(.242,.226,.239),patch if hare else trim,'body',n=18)

    for s in [-1,1]:
        ear,arm,elbow,paw,leg,foot=[f'{k}{s}' for k in ['ear','arm','elbow','hand','leg','foot']]
        sleeve=lambda v:blend(arm,elbow,(1.143-v.z)/.286)
        if bot:
            oval((s*.457,-.005,1.217),(.142,.157,.14),trim,'chest',n=16)
            for z,x,y,b in [(1.21,.54,-.011,arm),(.989,.661,-.046,elbow),(.781,.716,-.128,paw)]:
                oval((s*x,y,z),(.136,.134,.136),trim,b,n=16)
            sweep([(s*.54,0,1.219,.157),(s*.611,-.029,1.12,.163),(s*.66,-.05,1.039,.151)],fur,arm)
            sweep([(s*.665,-.054,.971,.156),(s*.72,-.12,.839,.149)],cloth,elbow)
            box((s*.739,-.151,.662),(.148,.153,.157),fur,.114,paw,steps=4)
            oval((s*.602,-.244,.699),(.081,.082,.096),cloth,paw)
            box((s*.269,0,.433),(.155,.151,.167),trim,.084,leg)
            box((s*.27,-.066,.172),(.236,.275,.17),fur,.122,foot,steps=5)
            box((s*.27,-.076,.068),(.238,.279,.061),cloth,.059,foot)
            box((s*.27,-.334,.175),(.089,.029,.027),gold,.021,foot)
        else:
            oval((s*.442,-.006,1.208),(.153,.162,.173),trim if panda or owl else fur,'chest',n=14)
            if owl:
                feather([(s*.462,0,1.316,.133),(s*.657,-.038,1.121,.236),
                         (s*.757,-.109,.804,.208),(s*.773,-.194,.541,.018)],trim,sleeve,1.04)
                for i in range(3):
                    oval((s*(.598+i*.134),-.313,.754+.087*i),(.094,.111,.226),
                         fur if i%2==0 else 'b391d8',paw,s*.13,taper=-.265,n=14)
            else:
                color=trim if panda else fur
                feather([(s*.457,-.006,1.268,.092),(s*.574,-.023,1.17,.164),
                         (s*.654,-.055,.997,.163),(s*.721,-.132,.784,.142)],color,sleeve,1.09)
                glove=trim if panda or hog else patch if cat or hare else fur
                oval((s*.731,-.146,.706),(.188,.181,.211),glove,paw,n=18)
                oval((s*.597,-.244,.754),(.079,.094,.103),glove,paw,n=12)
                if hare or cat:
                    oval((s*.71,-.112,.849),(.189,.202,.091),cloth,elbow,s*.036,n=14)
            color=gold if owl else trim if panda else fur
            oval((s*.26,0,.4),(.194,.21,.288),color,leg,n=16)
            shoe=gold if owl else trim if panda or hog else patch if cat or hare else fur
            oval((s*.267,-.065,.165),(.228,.319,.163),shoe,foot,n=20)
            for i in ([] if hare else [-1,0,1]):
                oval((s*(.267+.118*i),-.294,.124),(.096,.128-.024*abs(i),.106),shoe,foot,n=12)
            if hare:
                oval((s*.266,-.091,.079),(.238,.351,.073),cloth,foot,n=18)
                for j in range(2):
                    oval((s*.267,-.283+j*.064,.262+j*.026),(.145,.043,.028),cloth,foot,n=12)

    # Profile-specific face discs, ears, muzzle and hair.
    if bot:
        box((0,.589,2.203),(.546,.054,.342),trim,.047,'head',steps=3)
        for i in range(4):
            box((0,.65,2.047+i*.105),(.347,.018,.024),cloth,.016,'head',steps=2)
        box((0,.363,.924),(.306,.032,.261),trim,.03,'chest')
        for i in range(3):
            box(((i-1)*.144,.398,.915),(.032,.013,.148),cloth,.011,'chest',steps=2)
        box((0,.047,2.236),(.884,.593,.721),fur,.306,'head',steps=7)
        box((0,-.426,2.236),(.816,.213,.597),trim,.196,'head',steps=7)
        box((0,-.551,2.204),(.742,.103,.497),'c8eff6',.103,'head',steps=5)
        sweep([(0,.054,2.933,.065),(.035,.043,3.171,.041)],trim,'head')
        oval((.035,.043,3.206),(.121,.118,.121),gold,'head')
        oval((.008,-.063,3.247),(.046,.019,.031),cream,'head',n=10)
        for i in range(3):
            box(((i-1)*.106,-.491,2.847),(.026,.022,.048),trim,.019,'head',steps=2)
    else:
        oval((0,0,2.212),(width,.691,.825 if not hare else .756),fur,'head',taper=.068,n=32)
    if hog:
        # A fan of swept tufts, with alternating cinnamon and chestnut layers.
        for row,count in enumerate([15,13,11,8]):
            for j in range(count):
                t=(j/(count-1)-.5)*4.08 + .071*(row%2)
                def spike(d,offset,y,r):
                    return ((d*sin(t)+offset*cos(t)),y,2.194+d*cos(t)-offset*sin(t),r)
                length=1.077+.097*cos(5*t+row)-.039*row
                sweep([spike(.485,0,row*.205,.166),spike(.767,.013,row*.219+.034,.225),
                       spike(length-.121,.056,row*.22+.091,.118),
                       spike(length,.124,row*.225+.143,.018)],
                      trim if (row+j)%3 else '8f5446','head',1.025,n=10)
        oval((0,.454,2.152),(.902,.499,.821),trim,'head',n=20)
        for i in [-1,1]:leaf(-.285+i*.089,-.309,3.061,1.13,i*.94,cloth,'head')
        for i in range(2):
            oval((-.307+.112*i,-.358,2.963+.051*i),(.093,.089,.095),'d44f45','head',n=14)
        for i in range(4):
            for j in range(5-i):
                x=(j-(4-i)/2)*.313
                z=1.821+i*.292
                y=.454+.499*max(.01,1-((z-2.152)/.821)**2-(x/.902)**2)**.5
                sweep([(x,y-.12,z-.13,.121),(x,y,z,.176),
                       (x+.033,y+.176,z+.174,.023)],trim if (i+j)%2 else '8f5446','head',.93,n=10)
    if hare:
        oval((0,-.032,2.688),(.699,.569,.103),cloth,'head',-.023,n=26)
        leaf(.475,-.453,2.799,.641,.94,'91c64f','head')
        oval((.438,-.497,2.69),(.082,.041,.08),gold,'head')
    if owl:
        for i in [-1,1]:
            oval((i*.353,-.461,2.203),(.529,.296,.602),patch,'head',i*.11,n=24)
        for i in [-1,0,1]:
            oval((i*.118,-.506,2.754+.074*abs(i)),(.073,.043,.144),'c1a0dd','head',i*.31,.15,n=12)
    elif not bot:
        oval((0,-.612,1.959),(.397 if not hog else .344,.203,.248),patch,'head',n=24)
    for s in [-1,1]:
        ear=f'ear{s}'
        if bot:
            oval((s*.883,.01,2.195),(.157,.269,.338),cloth,ear,n=20)
            oval((s*1.017,-.015,2.195),(.045,.166,.177),gold,ear,n=16)
            for j in range(3):
                box((s*(.473+.056*j),-.663,2.031),(.013,.014,.053),teal,.011,'head',(0,.28,0),1)
        elif owl:
            feather([(s*.429,.032,2.63,.19),(s*.616,.04,2.816,.191),
                     (s*.832,.029,2.951,.124),(s*.948,.053,3.151,.012)],trim,ear,1.18)
            feather([(s*.493,-.143,2.666,.134),(s*.708,-.127,2.802,.116),
                     (s*.91,-.083,2.935,.009)],fur,ear,.97)
            # Separate narrow rims leave the upper lid free to travel.
            sweep([(s*.354+.284*cos(t),-.864,2.281+.289*sin(t),.021)
                   for t in (tau*j/32 for j in range(33))],teal,'head',n=8)
            sweep([(s*.615,-.864,2.35,.024),(s*.873,-.344,2.395,.021),
                   (s*.941,-.048,2.408,.018)],teal,'head',n=8)
            oval((s*.508,-.61,1.988),(.123,.048,.054),peach,'head',n=12)
        elif bear or panda or hog:
            x,z,r=(.643,2.764,.312) if not hog else (.735,2.525,.207)
            oval((s*x,0,z),(r,.164,r),trim if panda else fur,ear,n=20)
            oval((s*x,-.107,z),(r*.687,.096,r*.685),'554b62' if panda else 'df9073',ear,n=16)
            if panda:
                oval((s*.381,-.553,2.249),(.268,.132,.351),trim,'head',-s*.438,n=24)
        elif hare:
            for layer,c in enumerate([fur,'f59c9c']):
                k=1 if layer==0 else .628
                d=-.159*layer
                path=[(s*.307,-.011+d,2.644,.15*k),(s*.381,.013+d,2.871,.208*k),
                      (s*.446,.038+d,3.21,.23*k),(s*.521,.009+d,3.502-.04*layer,.143*k)]
                if s==1:
                    path[-1]=(s*.567,-.012+d,3.408,.173*k)
                    path.append((.717,-.071+d,3.432-.037*layer,.119*k))
                    path.append((.831,-.165+d,3.323,.011))
                else:path.append((s*.604,-.027+d,3.616-.083*layer,.017))
                feather(path,c,ear,.881 if layer==0 else .374)
        else:
            for layer,c in enumerate([trim,fur,'ffae9d']):
                k=1-.137*layer
                d=-.086*layer
                feather([(s*.392,.015+d,2.578,.208*k),(s*.554,.039+d,2.758,.296*k),
                         (s*.684,.069+d,2.98-.024*layer,.172*k),
                         (s*.778,.037+d,3.205-.087*layer,.019)],c,ear,.643)
            if squirrel:
                for j in [0,1]:
                    feather([(s*.716,-.076,3.04,.081),(s*(.818-.143*j),-.074,3.224,.069),
                             (s*(.841-.192*j),-.066,3.364+.063*j,.009)],trim,ear,.93)
        if not owl and not bot:
            if cat or hare or squirrel:
                oval((s*.272,-.483,1.989),(.371,.235,.261),patch,'head',-s*.114,n=20)
            if cat:
                for j in [-1,0,1]:
                    sweep([(s*.423,-.692,2.005+j*.044,.012),(s*.727,-.636,2.01+j*.082,.011),
                           (s*.988,-.536,2.024+j*.151,.004)],trim,'head',n=6)
            else:
                oval((s*.521,-.594,2.009),(.113,.035,.057),peach,'head',-s*.11,n=14)
            for j in range(3):
                oval((s*(.243+.038*j),-.776+.022*j,2.022+.023*(j%2)),(.014,.015,.014),
                     trim if hog else peach,'head',n=8)
    if cat:
        for i in [-1,0,1]:
            feather([(i*.183,-.19,2.989-.043*abs(i),.055),(i*.162,-.453,2.823,.082),
                     (i*.12,-.569,2.65+.076*abs(i),.016)],trim,'head',.53)
    if owl:
        sweep([(-.095,-.871,2.319,.022),(0,-.88,2.342,.023),(.095,-.871,2.319,.022)],teal,'head',n=8)
        oval((0,-.771,2.122),(.137,.147,.146),gold,'head',taper=-.421,n=18)
        oval((-.028,-.902,2.153),(.052,.022,.027),sun,'head',n=10)
    elif not bot:
        oval((0,-.813,2.077),(.114 if not hog else .151,.081,.077 if not hog else .108),
             'ca617a' if cat or hare else ink,'head',taper=-.25,n=18)
        oval((-.03,-.889,2.103),(.039,.01,.014),white,'head',n=12)
    if bear or squirrel:
        for j in [-1,0,1]:
            feather([(j*.103,-.248,2.842,.085),(j*.117,-.164,2.963,.088),
                     (j*.13+.113,-.115,3.046-.049*abs(j),.024)],fur,'head',.93)
    y=-.749 if owl else -.682 if panda else -.633 if bot else -.603
    eyes=(.354 if owl else .342,y,2.283,.188 if owl or bot else .171)
    mouth=(-.661,1.928,.184) if bot else (-.675,1.917,.121) if owl else (-.806,1.895,.148)
    bones.update(a.face(True, eyes, mouth, patch if owl else trim if panda else 'c8eff6' if bot else fur,iris))
    return bones


def actions(a, name):
    base=a.library(True)
    clips={k:base[k] for k in CLIPS}
    strength=PROFILES[name][-1]
    # The feet remain planted. Move weight through the chest and shoulders.
    for key in ('wave','goodbye','happy','give_hint','point_right','point_left','think','talk'):
        turn=-1 if key in ('goodbye','point_left') else 1
        sway=.044*strength*turn
        clips[key]['chest px']=[0,-sway*.47,sway,sway*.59,0]
        clips[key]['chest rz']=[0,-sway,sway*1.24,sway*.85,0]
    for k in ('wave','happy','goodbye','think'):
        clips[k]['ear1 rz']=[0,-.079*strength,.122*strength,-.038*strength,0]
    if name not in ('murchik','iskorka'):
        for clip in clips.values():
            for key in list(clip):
                if key.startswith('tail'):del clip[key]
    # Distinct motion signatures, including a contrasting beat between the two arms.
    clips['wave']['arm-1 rz']=[0,-.047,-.198*strength,-.129,0]
    clips['wave']['head rz']=[0,.061,-.11*strength,-.122*strength,0]
    clips['breathing']['chest sy']=[1,1+.026*strength,1]
    if name=='sonya':
        clips['idle']['head ry']=[0,-.137,-.127,.073,0]
        clips['wave']['arm-1 rz']=[0,-.415,-.83,-.426,0]
        clips['give_hint']['head rz']=[0,.082,.17,.166,0]
    elif name=='plyusha':
        clips['happy']['chest sy']=[1,.926,1.081,.976,1.05,1]
        clips['idle']['chest rz']=[0,.043,0,-.043,0]
    elif name=='pryg':
        clips['idle']['ear-1 rz']=[0,-.105,.171,.02,0]
        clips['happy']['ear1 rx']=[0,.224,-.161,.115,-.023,0]
        clips['wave']['hand1 rz']=[0,-.166,.27,-.194,.218,-.114,.21,0]
    elif name=='bip':
        clips['idle']['ear1 rx']=[0,.152,0,-.127,0]
        clips['wave']['arm1 rz']=[0,.32,1.32,1.32,1.33,1.32,.25,0]
        clips['think']['head ry']=[0,-.203,-.198,.096,.095,0]
    elif name=='murchik':
        clips['idle']['tail rz']=[0,.262,.031,-.143,0]
        clips['talk']['ear-1 rz']=[0,.171,-.13,.099,-.079,0]
    elif name=='shurshik':
        clips['idle']['head rx']=[0,.093,.077,-.037,0]
        clips['wave']['elbow1 rz']=[0,.24,.41,.34,.5,.41,0]
    elif name=='iskorka':
        clips['idle']['tail_tip rx']=[0,.136,-.049,.074,0]
        clips['happy']['tail rz']=[0,.265,-.084,.201,0]
        clips['wave']['elbow1 rz']=[0,.214,.604,.21,.63,.18,.58,0]
    elif name=='ponya':
        clips['idle']['head rz']=[0,.061,0,-.061,0]
        clips['wave']['arm1 rz']=[0,.713,1.21,1.23,.76,0]
        clips['wave']['elbow1 rz']=[0,.151,.381,.276,.438,.202,0]
        clips['happy']['chest sy']=[1,.978,1.029,1.023,1]
    return clips
