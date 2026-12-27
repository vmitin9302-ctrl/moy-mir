"""Shape language and motion accents for the eight subject guides.
All dimensions are metres in the same Z-up studio used by build.py.
"""
from math import sin, cos, pi, tau, sqrt

# Coat, trim, accessory, outer head width, cheek patch, iris, gesture strength.
PROFILES = {
    'sonya': ('8565aa','513964','26afad',.969,'fff0ce','e5a441',.84),
    'plyusha': ('c37543','894632','5887c5',.91,'ffe0b0','b05a29',.89),
    'pryg': ('c1dbea','7798bf','ec6961',.798,'fffbef','67acdd',1.13),
    'bip': ('fffbef','234563','0cb6a4',.865,'fffbef','20cdd4',.94),
    'murchik': ('9e8bd2','67559e','4794cd',.856,'fff4dd','2db6a2',1.05),
    'shurshik': ('efc794','68404a','619b51',.812,'ffe5b6','d89632',.84),
    'iskorka': ('ce5428','8d3430','26afad',.848,'ffdda0','cf6128',1.065),
    'ponya': ('fff9ee','373951','75cba6',.953,'fff9ee','ae89db',.72),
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

    def blossom(x,y,z,r,color,joint):
        for k in range(5):
            t=tau*k/5+.32
            oval((x+r*.58*sin(t),y,z+r*.58*cos(t)),(.343*r,.22*r,.53*r),
                 color,joint,t,-.16,12)
        oval((x,y-r*.162,z),(.387*r,.277*r,.387*r),gold,joint,n=14)
        oval((x-r*.127,y-r*.399,z+r*.144),(.105*r,.067*r,.087*r),cream,joint,n=8)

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
        for i in [-1,0,1]:
            oval((i*.073,-.367,.634),(.021,.018,.021),gold if i==0 else cloth,'chest',n=10)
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
            box((0,-.481,.652),(.204,.042,.09),cloth,.042,'chest')
            a.stitch([(i*.055,-.524,.65+.004*i*i) for i in range(-3,4)],patch,'chest')
            for s in [-1,1]:
                feather([(s*.278,.474,.825,.064),(s*.174,.478,1.037,.06),
                         (s*.048,.434,1.294,.056),(s*.018,.322,1.417,.049)],cloth,'chest',.83,10)
                a.stitch([(s*(.124+.036*i),-.526,1.044) for i in range(5)],patch,'chest')
        elif panda:
            for s in [-1,1]:
                sweep([(s*.37,-.244,1.398,.149),(s*.288,-.425,1.251,.148),
                       (s*.105,-.467,1.132,.135)],cloth,'chest',.75)
                feather([(s*.115,-.463,1.127,.061),(s*.28,-.486,1.041,.082),
                         (s*.341,-.414,.97,.02)],cloth,'chest',.47,10)
                feather([(s*.091,-.509,1.157,.017),(s*.248,-.539,1.259,.021),
                         (s*.39,-.381,1.381,.009)],patch,'chest',.72,8)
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
            oval((.308,-.618,.772),(.054,.03,.054),gold,'chest')
            a.stitch([(.324+i*.062,-.61,.821+.007*i*i) for i in range(-4,5)],patch,'chest')
            for s in [-1,1]:
                box((.311+s*.177,-.574,.672),(.038,.017,.056),trim,.017,'chest',steps=2)
            feather([(-.178,-.414,1.156,.043),(-.232,-.45,1.234,.037),(-.267,-.492,1.296,.026)],
                    trim,'scarf',1,8)
            leaf(-.256,-.49,1.274,.75,-.87,cloth,'scarf')
        elif bear or cat:
            for s in [-1,1]:
                oval((s*.147,-.479,1.336),(.171,.075,.124),cloth if cat else 'ec6961','scarf',s*.181)
                oval((s*.187,-.549,1.361),(.032,.011,.031),cream,'scarf',n=10)
            oval((0,-.517,1.335),(.091,.083,.096),gold,'scarf')
            a.enamel_star(0,-.603,1.337,.061,patch,'scarf')
        elif not panda:
            oval((0,-.007,1.374),(.578,.522,.155),cloth,'chest',.037,n=20)
            if owl:
                for s in [-1,1]:
                    box((s*.082,-.552,1.345),(.084,.031,.114),gold,.016,'scarf',(0,-s*.28,0),2)
                    box((s*.075,-.584,1.362),(.069,.01,.092),cream,.007,'scarf',(0,-s*.28,0),1)
                    for j in [-1,0,1]:
                        box((s*.075,-.596,1.361+j*.035),(.042,.008,.006),trim,.004,
                            'scarf',(0,-s*.28,0),1)
            elif hare:
                for s in [-1,1]:
                    sweep([(s*.29,-.454,1.36,.039),(s*.358,-.414,1.191,.038),
                           (s*.371,-.377,.811,.053),(s*.269,-.381,.576,.049)],cloth,'chest',1)
                for i in range(2):
                    box((0,-.508,.836+i*.081),(.215,.02,.021),cloth,.018,'scarf')
            else:
                oval((0,-.523,1.336),(.076,.061,.087),trim,'scarf',n=12)
                for i in [-1,1]: leaf(i*.075,-.544,1.304,.77,i*.92,'8cbd45','scarf')
                oval((0,-.605,1.262),(.094,.055,.126),'8f4731','scarf')
                oval((0,-.617,1.33),(.111,.058,.071),gold,'scarf')
                for j in [-1,0,1]:
                    oval((.043*j,-.656,1.249),(.007,.009,.044),gold,'scarf',.093*j,n=8)

    # The tail is a single curved skin for the two long-tailed species.
    if cat:
        a.banded(lambda:feather([(-.22,.26,.581,.134),(-.791,.439,.44,.143),(-1.128,.558,.661,.156),
                 (-1.14,.579,1.066,.149),(-1.151,.523,1.334,.163),(-1.303,.432,1.449,.156),
                 (-1.431,.369,1.382,.115),(-1.476,.313,1.266,.013)],
                fur,lambda v:blend('tail','tail_tip',(v.z-.96)/.28),1,18),
                trim,lambda z:.695<z<.829 or .964<z<1.078 or z>1.356)
        for s in [-1,1]:
            for i in range(2):
                feather([(s*.328,.337,1.112-.163*i,.049),(s*.436,.276,1.029-.168*i,.066),
                         (s*.516,.052,.981-.172*i,.021)],trim,'chest',.83,10)
    elif squirrel:
        path=[(-.179,.36,.491,.107),(-.692,.635,.579,.259),(-1.164,.693,.796,.372),
              (-1.463,.755,1.191,.444),(-1.497,.707,1.768,.477),(-1.322,.66,2.148,.421),
              (-1.043,.603,2.216,.263),(-1.018,.58,2.037,.165),(-1.147,.569,1.955,.051)]
        tail=lambda v:blend('tail','tail_tip',(v.z-.927)/.663)
        feather(path,fur,tail,.985,22)
        feather([(-.543,.39,.61,.055),(-1.037,.328,.785,.159),(-1.386,.313,1.186,.196),
                 (-1.411,.276,1.701,.178),(-1.307,.271,2.076,.124),(-1.118,.323,2.281,.018)],patch,tail,.6)
        for k in range(3):
            feather([(-1.358,.697,1.372+.287*k,.174),(-1.68+.046*k,.638,1.601+.281*k,.207),
                     (-1.842+.035*k,.586,1.775+.266*k,.064),
                     (-1.941+.072*k,.572,1.823+.265*k,.009)],fur,tail,1.14,14)
    elif not bot and not hog:
        oval((0,.483,.661),(.242,.226,.239),patch if hare else trim,'body',n=18)
        if owl:
            for i in [-1,0,1]:
                oval((i*.224,.499,.708),(.162,.098,.351),fur,'body',i*-.291,-.217,16)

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
            for i in range(-1,2):
                box((s*(.741+.072*i),-.287,.606+.014*abs(i)),(.031,.028,.056),cloth,.024,paw,steps=2)
            oval((s*.749,-.183,.962),(.064,.021,.064),gold,elbow,n=14)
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
                    x=s*(.626+i*.113)
                    oval((x,-.252,.726+.069*i),(.105,.119,.224),
                         fur if i%2==0 else 'b391d8',paw,s*.13,taper=-.265,n=16)
                    feather([(x-.039,-.364,.757+.067*i,.008),
                             (x,-.373,.714+.067*i,.014),(x+.039,-.364,.757+.067*i,.008)],
                            patch,paw,.76,8)
            else:
                color=trim if panda else fur
                feather([(s*.457,-.006,1.268,.092),(s*.574,-.023,1.17,.164),
                         (s*.654,-.055,.997,.163),(s*.721,-.132,.784,.142)],color,sleeve,1.09)
                glove=trim if panda or hog else patch if cat or hare else fur
                oval((s*.731,-.146,.706),(.188,.181,.211),glove,paw,n=18)
                oval((s*.597,-.244,.754),(.079,.094,.103),glove,paw,n=12)
                a.pads(s,.736,-.309,.699,paw,peach if hare or cat or panda else 'df9073' if bear else patch)
                if hare or cat:
                    oval((s*.71,-.112,.849),(.189,.202,.091),cloth,elbow,s*.036,n=14)
                elif panda or squirrel:
                    oval((s*.696,-.106,.857),(.181,.183,.076),cloth,elbow,s*.096,n=16)
                    oval((s*.685,-.094,.896),(.167,.178,.033),patch,elbow,s*.096,n=14)
            color=gold if owl else trim if panda else fur
            oval((s*.26,0,.4),(.194,.21,.288),color,leg,n=16)
            shoe=gold if owl else trim if panda or hog else patch if cat or hare else fur
            oval((s*.267,-.065,.165),(.228,.319,.163),shoe,foot,n=20)
            for i in ([] if hare else [-1,0,1]):
                oval((s*(.267+.118*i),-.294,.124),(.096,.128-.024*abs(i),.106),shoe,foot,n=12)
            if hare:
                oval((s*.266,-.091,.079),(.238,.351,.073),cloth,foot,n=18)
                for j in range(2):
                    for d in (-1,1):
                        oval((s*.267,-.305+j*.063,.243+j*.035),(.132,.046,.018),cloth,foot,d*.226,n=12)
                oval((s*.455,-.132,.194),(.035,.052,.052),gold,foot,n=12)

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
        for s in [-1,1]:
            for z in (1.773,2.638):
                oval((s*.714,-.596,z),(.044,.041,.044),gold,'head',n=12)
                box((s*.714,-.636,z),(.024,.006,.008),trim,.006,'head',(0,.64,0),1)
            box((s*.323,-.519,2.812),(.101,.019,.022),cloth,.017,'head',steps=2)
        a.enamel_star(.036,-.079,3.195,.057,cream,'head')
    else:
        a.portrait(width,.824 if not hare else .756,fur,.052 if bear or panda else .093)
    if hog:
        # A fan of swept tufts, with alternating cinnamon and chestnut layers.
        for row,count in enumerate([15,13,11,8]):
            for j in range(count):
                t=(j/(count-1)-.5)*4.08 + .071*(row%2)
                def spike(d,offset,y,r):
                    return ((d*sin(t)+offset*cos(t)),y,2.194+d*cos(t)-offset*sin(t),r)
                length=1.055+.087*cos(5*t+row)-.039*row
                sweep([spike(.485,0,row*.205,.166),spike(.767,.013,row*.219+.034,.225),
                       spike(length-.121,.056,row*.22+.091,.118),
                       spike(length,.124,row*.225+.143,.043)],
                      trim if (row+j)%3 else '8f5446','head',1.025,n=10)
        oval((0,.454,2.152),(.902,.499,.821),trim,'head',n=20)
        feather([(-.243,-.199,2.849,.033),(-.264,-.268,2.982,.042),
                 (-.286,-.341,3.047,.023)],cloth,'head',1.12,10)
        for i in [-1,1]:leaf(-.285+i*.089,-.309,3.061,1.13,i*.94,cloth,'head')
        for i in range(2):
            oval((-.307+.112*i,-.358,2.963+.051*i),(.093,.089,.095),'d44f45','head',n=14)
            oval((-.322+.112*i,-.442,2.989+.051*i),(.024,.01,.019),patch,'head',n=10)
        for i in range(4):
            for j in range(5-i):
                x=(j-(4-i)/2)*.313
                z=1.821+i*.292
                y=.454+.499*max(.01,1-((z-2.152)/.821)**2-(x/.902)**2)**.5
                sweep([(x,y-.12,z-.13,.121),(x,y,z,.176),
                       (x+.033,y+.176,z+.174,.023)],trim if (i+j)%2 else '8f5446','head',.93,n=10)
    if hare:
        oval((0,-.032,2.732),(.706,.565,.103),cloth,'head',-.053,n=28)
        feather([(x,-.603+.6*x*x,2.748+.055*x,.018) for x in [-.45,-.267,0,.293,.45]],
                patch,'head',.78,8)
        leaf(.475,-.453,2.799,.641,.94,'91c64f','head')
        oval((.438,-.497,2.777),(.082,.041,.08),gold,'head')
    if owl:
        for i in [-1,1]:
            oval((i*.353,-.461,2.203),(.529,.296,.602),patch,'head',i*.11,n=24)
        for i in [-1,0,1]:
            oval((i*.118,-.506,2.754+.074*abs(i)),(.073,.043,.144),'c1a0dd','head',i*.31,.15,n=12)
            feather([(i*.116,.044,2.846,.091),(i*.125,.027,3.021,.069),
                     (i*.126+.059,.044,3.102-.051*abs(i),.012)],fur,'head',1.12,12)
        oval((0,-.619,1.919),(.304,.145,.177),patch,'head',taper=.14,n=20)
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
            oval((s*.632,-.866,2.34),(.036,.026,.035),gold,'head',n=12)
            oval((s*.493,-.731,1.953),(.103,.044,.049),peach,'head',n=14)
        elif bear or panda or hog:
            x,z,r=(.643,2.764,.312) if not hog else (.735,2.525,.207)
            oval((s*x,0,z),(r,.164,r),trim if panda else fur,ear,n=20)
            oval((s*x,-.107,z),(r*.687,.096,r*.685),'554b62' if panda else 'df9073',ear,n=16)
            feather([(s*(x-r*.485),-.172,z,.012),(s*(x-r*.261),-.185,z+r*.335,.029),
                     (s*(x+r*.127),-.188,z+r*.406,.023),(s*(x+r*.443),-.174,z+r*.167,.009)],
                    trim if panda else patch,ear,.813,8)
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
            else:
                for j in [0,1]:
                    feather([(s*.539,-.146,2.744,.045),(s*(.569+.051*j),-.184,2.806,.061),
                             (s*(.592+.091*j),-.167,2.961-.058*j,.009)],patch,ear,.89,10)
        if not owl and not bot:
            if cat or hare or squirrel:
                oval((s*.272,-.483,1.989),(.371,.235,.261),patch,'head',-s*.114,n=20)
            if cat or squirrel:
                for j in (0,1):
                    feather([(s*.389,-.459,1.944,.153),(s*.605,-.394,1.907+.11*j,.161),
                             (s*(.794+.064*j),-.281,1.986+.123*j,.009)],patch,'head',1.1,12)
            if cat:
                for j in [-1,0,1]:
                    sweep([(s*.423,-.692,2.005+j*.044,.012),(s*.727,-.636,2.01+j*.082,.011),
                           (s*.988,-.536,2.024+j*.151,.004)],trim,'head',n=6)
            else:
                cheek=-.615 if hare or squirrel else -.543 if hog else -.564
                oval((s*.523,cheek,1.992),(.126,.065,.062),peach,'head',-s*.11,n=14)
            for j in range(3):
                x=.211+.037*j
                z=2.013+.023*(j%2)
                depth=.612+.203*sqrt(1-((z-1.959)/.248)**2-(x/(.344 if hog else .397))**2)
                oval((s*x,-depth,z),(.015,.014,.015),trim if hog else peach,'head',n=10)
    # Each keeps a recognisable silhouette in profile as well as from the front.
    if panda:
        leaf(.773,-.203,2.753,.94,.82,'57a886','ear1')
        leaf(.498,-.215,2.858,.93,-.528,'75cba6','ear1')
        blossom(.638,-.265,2.692,.193,'f98aa1','ear1')
    elif squirrel:
        leaf(-.684,-.234,2.775,.91,-1.06,'81b843','ear-1')
        blossom(-.566,-.287,2.803,.146,cream,'ear-1')
        blossom(-.382,-.353,2.881,.097,'ffd589','head')
    elif bear:
        # A denim cap with a turned-up brim and a stitched badge.
        oval((-.058,.035,2.872),(.655,.556,.315),cloth,'head',-.116,n=28)
        oval((-.085,-.347,2.861),(.659,.39,.077),'425f9c','head',-.116,n=24)
        oval((-.094,-.338,2.882),(.664,.402,.071),cloth,'head',-.116,n=24)
        oval((-.103,.026,3.178),(.079,.076,.044),'425f9c','head',n=14)
        for s in (-1,1):
            feather([(-.103,.021,3.17,.01),(-.094+s*.231,-.251,3.112,.011),
                     (-.093+s*.437,-.396,2.96+s*.052,.009)],'425f9c','head',2,8)
        oval((-.089,-.482,3.019),(.119,.047,.118),'425f9c','head',n=16)
        a.enamel_star(-.089,-.527,3.019,.099,gold,'head')
    elif cat:
        oval((.609,-.217,2.849),(.151,.076,.149),cloth,'ear1',n=18)
        a.enamel_star(.609,-.296,2.849,.128,gold,'ear1')
        for j in [-1,1]:
            feather([(.606,-.255,2.814,.033),(.612+j*.068,-.272,2.707,.061),
                     (.636+j*.092,-.256,2.634+.033*j,.027)],cloth,'ear1',.55,10)
    elif owl:
        for s in [-1,1]:
            a.enamel_star(s*.617,-.887,2.39,.055,gold,'head')
            for j in [-1,0,1]:
                feather([(s*(.627+.029*j),-.086,2.561,.053),
                         (s*(.797+.038*j),-.159,2.662+.063*j,.068),
                         (s*(.974+.043*j),-.084,2.749+.11*j,.009)],fur if j else 'b297d9',f'ear{s}',.91,10)
    elif hare:
        oval((.002,-.351,2.717),(.638,.375,.058),cloth,'head',-.053,n=22)
        a.stitch([(i*.084,-.727+.53*(i*.084)**2,2.722+.004*i) for i in range(-5,6)],patch,'head')
    elif hog:
        leaf(.385,-.595,.969,.66,.672,'89b34c','chest')
        a.enamel_star(.308,-.65,.772,.046,cream,'chest')
    elif bot:
        for s in [-1,1]:
            oval((s*.597,-.661,1.892),(.095,.016,.038),'f58c83','head',n=14)
            box((s*.515,-.522,2.783),(.047,.026,.038),gold,.022,'head',steps=2)
        a.enamel_star(0,-.405,1.278,.069,cream,'scarf')
    if cat:
        for i in [-1,0,1]:
            feather([(i*.183,-.19,2.989-.043*abs(i),.055),(i*.162,-.453,2.823,.082),
                     (i*.12,-.569,2.65+.076*abs(i),.016)],trim,'head',.53)
    if owl:
        sweep([(-.095,-.871,2.319,.022),(0,-.88,2.342,.023),(.095,-.871,2.319,.022)],teal,'head',n=8)
        oval((0,-.771,2.126),(.122,.147,.121),gold,'head',taper=-.421,n=18)
        oval((-.028,-.902,2.153),(.052,.022,.027),sun,'head',n=10)
    elif not bot:
        oval((0,-.813,2.077),(.114 if not hog else .151,.081,.077 if not hog else .108),
             'ca617a' if cat or hare else ink,'head',taper=-.25,n=18)
        oval((-.03,-.889,2.103),(.039,.01,.014),white,'head',n=12)
    if squirrel:
        for j in [-1,0,1]:
            feather([(j*.103,-.248,2.842,.085),(j*.117,-.164,2.963,.088),
                     (j*.13+.113,-.115,3.046-.049*abs(j),.024)],fur,'head',.93)
    y=-.736 if owl else -.667 if panda else -.624 if bot else -.599
    eyes=(.354 if owl else .348,y,2.292 if owl else 2.307,.197 if owl else .204 if bot else .199)
    mouth=(-.666,1.906,.208) if bot else (-.771,1.902,.137) if owl else (-.819,1.892,.179)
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
        clips['wave']['arm1 rz']=[0,.388,.965,1.119,1.023,.931,.459,0]
        clips['wave']['elbow1 rz']=[0,.231,.363,.212,.381,.181,0]
        clips['wave']['hand1 rz']=[0,-.141,.077,-.101,.036,0]
        clips['think']['elbow1 rx']=[0,-.174,-.22,-.162,0]
        clips['think']['arm1 rx']=[0,-.366,-.827,-.615,0]
        clips['goodbye']['arm-1 rz']=[0,-.51,-1.029,-.961,-1.068,-.554,0]
        clips['celebrate']['arm1 rz']=[0,.893,1.225,1.043,.91,0]
        clips['celebrate']['arm-1 rz']=[0,-.717,-1.088,-1.225,-.82,0]
    elif name=='plyusha':
        clips['happy']['chest sy']=[1,.926,1.081,.976,1.05,1]
        clips['idle']['chest rz']=[0,.043,0,-.043,0]
        clips['talk']['arm-1 rx']=[0,-.153,-.448,-.51,-.198,0]
        clips['celebrate']['elbow-1 rz']=[0,-.084,-.346,-.178,-.288,0]
    elif name=='pryg':
        clips['idle']['ear-1 rz']=[0,-.105,.171,.02,0]
        clips['happy']['ear1 rx']=[0,.224,-.161,.115,-.023,0]
        clips['wave']['hand1 rz']=[0,-.166,.27,-.194,.218,-.114,.21,0]
    elif name=='bip':
        clips['idle']['ear1 rx']=[0,.152,0,-.127,0]
        clips['wave']['arm1 rz']=[0,.32,1.15,1.15,1.18,1.15,.25,0]
        clips['celebrate']['arm1 rz']=[0,.914,1.257,1.222,1.223,.633,0]
        clips['celebrate']['arm-1 rz']=[0,-.713,-1.087,-1.248,-1.199,-.487,0]
        clips['goodbye']['arm-1 rz']=[0,-.631,-1.129,-1.066,-1.136,-.536,0]
        clips['think']['head ry']=[0,-.203,-.198,.096,.095,0]
    elif name=='murchik':
        clips['idle']['tail rz']=[0,.262,.031,-.143,0]
        clips['talk']['ear-1 rz']=[0,.171,-.13,.099,-.079,0]
        clips['give_hint']['tail_tip rx']=[0,-.057,.191,-.122,.097,0]
    elif name=='shurshik':
        clips['idle']['head rx']=[0,.093,.077,-.037,0]
        clips['wave']['elbow1 rz']=[0,.24,.41,.34,.5,.41,0]
        clips['think']['head rx']=[0,.061,.1,-.014,0]
    elif name=='iskorka':
        clips['idle']['tail_tip rx']=[0,.136,-.049,.074,0]
        clips['happy']['tail rz']=[0,.265,-.084,.201,0]
        clips['wave']['elbow1 rz']=[0,.214,.604,.21,.63,.18,.58,0]
        clips['goodbye']['tail_tip rx']=[0,.053,.089,-.029,.123,0]
    elif name=='ponya':
        clips['idle']['head rz']=[0,.061,0,-.061,0]
        clips['wave']['arm1 rz']=[0,.713,1.21,1.23,.76,0]
        clips['wave']['elbow1 rz']=[0,.151,.381,.276,.438,.202,0]
        clips['happy']['chest sy']=[1,.978,1.029,1.023,1]
        clips['give_hint']['arm-1 rz']=[0,-.114,-.311,-.264,0]
        clips['celebrate']['chest sy']=[1,.99,1.037,1.021,1]
    return clips
