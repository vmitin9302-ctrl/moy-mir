"""Gesture timing for the ten rigs. All curves share the 48-frame action span."""

# How deeply each guide bows, shifts weight and follows the wrists with the head.
# Timing stays independent of speaking speed and foot contact.
TRAITS = {
    'luchik': (1, 1, 1),
    'sonya': (.72, .57, 1.38),
    'plyusha': (1.18, 1.26, .71),
    'pryg': (1.22, .72, .83),
    'bip': (.48, .51, .51),
    'murchik': (.82, 1.13, 1.08),
    'shurshik': (1.13, .58, .89),
    'iskorka': (.96, 1.16, 1.07),
    'ponya': (.71, .86, 1.24),
}


def direct(actor, clips):
    # The jaw opens from the centre while the corners rise. The two peaks of
    # laughter are separated by a catch of breath, followed by a gentle close.
    for key,values in {
        'wave': [1,1,2.6,3.2,2.8,2,1],
        'goodbye': [1,1,2.1,2.6,1.8,1.2,1],
        'smile': [1,1.2,2.6,3,2.9,1.8,1],
        'happy': [1,1,2.1,5.4,4.5,3,4.8,3.4,2.2,1.5,1],
        'celebrate': [1,1,2.2,4.8,5.7,3.7,4.5,3,1.6,1],
        'clap': [1,1.6,3.6,2.9,4.2,2.8,1],
    }.items():
        if key in clips:
            clips[key]['jaw sy']=values

    if actor=='tosha':
        # Spring travel is on the cab, never on the wheel hubs.
        clips['happy']['body py']=[0,-.029,.048,-.014,.031,-.006,0]
        clips['wave'].update({
            'body rx':[0,.031,-.042,.012,-.022,.008,0],
            'body py':[0,-.018,.031,.009,.033,.014,0],
            'pipe rz':[0,-.043,.206,.347,.088,.322,.116,.255,.053,-.022,0]})
        clips['surprise'].update({'body rx':[0,.021,-.054,-.021,.009,0],
                                  'pipe rx':[0,0,.153,-.044,.024,0]})
        clips['talk']['body rx']=[0,.014,-.014,.023,-.008,.018,-.003,0]
        clips['smile']['body rz']=[0,-.015,.032,.021,0]
        for side,s in [('left',-1),('right',1)]:
            clips['look_'+side]['body ry']=[0,0,.065*s,.054*s,.057*s,.031*s,0]
        return

    bow,sway,tilt=TRAITS[actor]
    def scaled(factor,values):
        return [v*factor for v in values]

    # Lead with the eyes, settle the rib cage, then let the head and the
    # fingers catch up. The elbow opens before the hand changes direction.
    for key,s in [('wave',1),('goodbye',-1)]:
        gesture=clips[key]
        gesture.update({
            'chest py':scaled(bow,[0,-.043,.026,.013,.021,.009,.02,-.006,0]),
            'chest rz':scaled(sway*s,[0,-.044,.065,.057,.082,.061,.035,-.02,0]),
            'chest ry':scaled(sway*s,[0,.045,-.125,-.091,-.122,-.096,-.033,.012,0]),
            'head rx':scaled(bow,[0,.076,-.056,-.021,.025,-.018,.055,.014,0]),
            'head rz':scaled(tilt*s,[0,.036,-.077,-.135,-.116,-.092,-.109,-.055,0]),
            'head ry':scaled(sway*s,[0,-.037,.094,.072,.093,.088,.033,-.011,0]),
            'ear-1 rz':scaled(bow,[0,.037,-.104,.038,-.026,.011,0]),
            'brow-1 py':[0,.004,.018,.008,.011,0]})
        if actor not in ('sonya','ponya','bip'):
            gesture[f'arm{s} rz']=scaled(s,[0,-.047,.61,1.204,1.084,1.217,1.134,1.21,1.128,.658,.121,0])
            gesture[f'elbow{s} rz']=scaled(s,[0,-.13,.084,.518,.128,.474,.091,.521,.18,.022,-.12,0])
        if actor not in ('pryg','sonya'):
            gesture[f'hand{s} rz']=scaled(s,[0,0,-.14,.037,.311,-.28,.35,-.311,.261,-.14,.06,0])
        gesture[f'arm{s} px']=scaled(s,[0,0,.068,.079,.075,.061,0])
        gesture[f'hand{s} ry']=scaled(s,[0,.091,-.23,.16,-.18,.151,-.106,0])
        if actor=='sonya':
            gesture[f'arm{s} rz']=scaled(s,[0,.251,.84,.947,.876,.788,.415,0])
        if actor=='luchik':
            gesture['scarf rx']=[0,0,-.13,.103,-.093,.072,-.039,0]
        if actor in ('luchik','iskorka','murchik'):
            gesture['tail rz']=scaled(sway,[0,-.098,.153,-.059,.141,-.074,0])
            gesture['tail_tip rx']=[0,.052,-.11,.166,-.074,.127,-.018,0]

    clips['happy'].update({
        'chest py':scaled(bow,[0,-.054,.054,-.023,.037,-.007,0]),
        'head rx':scaled(bow,[0,.121,-.094,.095,-.043,.026,0]),
        'head rz':scaled(tilt,[0,-.051,.089,.018,-.084,-.045,0]),
        'arm1 rz':scaled(sway,[0,-.027,.424,.234,.388,.129,0]),
        'arm-1 rz':scaled(sway,[0,.016,-.322,-.191,-.407,-.147,0]),
        'elbow1 rx':[0,-.101,-.429,-.298,-.34,0],
        'elbow-1 rx':[0,-.073,-.35,-.427,-.297,0]})
    clips['smile'].update({'head rz':scaled(tilt,[0,.016,-.125,-.091,0]),
                           'head rx':scaled(bow,[0,.077,-.059,-.011,0])})
    clips['celebrate']['chest py']=scaled(bow,[0,-.052,.069,.006,.041,.014,0])
    clips['celebrate']['head rz']=scaled(tilt,[0,-.022,.068,-.035,-.072,.011,0])
    clips['idle'].update({'chest sy':[1,1+.021*bow,1],
                          'gaze px':[0,0,.021,.019,.019,-.004,0,0,0],
                          'arm1 rx':[0,-.052,-.041,0],'arm-1 rx':[0,.029,-.053,0]})
    clips['breathing']['head rx']=scaled(bow,[0,-.024,-.041,.019,0])
    for key,s in [('point_left',-1),('point_right',1),('give_hint',1)]:
        clips[key].update({
            'chest ry':scaled(sway*s,[0,-.039,.078,.134,.103,.065,0]),
            'chest py':scaled(bow,[0,-.023,.012,.014,.009,-.017,0]),
            'head rx':scaled(bow,[0,-.039,.081,.057,.083,.019,0]),
            f'hand{s} rx':[0,.071,-.204,-.134,-.168,.046,0]})
    if actor=='luchik':
        for key,lean in [('walk',.091),('run',.218)]:
            gait=clips[key]
            gait['chest rx']=[lean]*49
            gait['head rx']=[-.52*lean+v*.44 for v in gait['ear1 rx']]
            for s in (-1,1):
                gait[f'elbow{s} rx']=[-lean*2.1-v*.38 for v in gait[f'arm{s} rx']]
                gait[f'hand{s} rx']=[v*.35 for v in gait[f'arm{s} rx']]
