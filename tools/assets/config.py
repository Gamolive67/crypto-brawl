NAMES="bg_menu_raw ref_pause_screen ref_menu_screen sheet_boss_king ui_panels ground_tiles parallax_far ui_menu_buttons ref_gameover_screen logos ui_hud sheet_fx_status sheet_bear sheet_obstacles sheet_phantom sheet_mine icons parallax_near sheet_fx_combat ref_loading_screen banners sheet_pickups sheet_mascot bg_loading_raw parallax_mid props_neon sheet_ghost sheet_goblin".split()
def R(s):  # "name frames fps loop(1/0) [height]"
    out=[]
    for r in s.split(','):
        p=r.split(); out.append(dict(name=p[0],n=int(p[1]),fps=int(p[2]),loop=p[3]=='1',h=int(p[4]) if len(p)>4 else None))
    return out
def S(cols,rows,h,pivot,spec,up=2,ref=0,tol=18): return dict(cols=cols,nrows=rows,h=h,pivot=pivot,rows=R(spec),up=up,ref=ref,tol=tol)
SHEETS={
'mascot':S(6,8,150,'feet','idle 6 8 1,run 6 14 1,jump 6 12 0,punch 6 18 0,power_punch 6 16 0,hit 6 12 0,defeated 6 8 0,victory 6 10 1'),
'ghost':S(6,5,130,'center','float 6 8 1,swoop 6 14 0,hit 6 12 0,ko 6 10 0,taunt 6 8 1',tol=7),
'goblin':S(6,5,145,'feet','run 6 12 1,attack 6 14 0,hit 6 12 0,ko 6 10 0,taunt 6 8 1'),
'bear':S(6,5,190,'feet','run 6 10 1,attack 6 12 0,hit 6 12 0,ko 6 10 0,taunt 6 8 1'),
'phantom':S(6,6,165,'feet','run 6 12 1,teleport_out 6 14 0,teleport_in 6 14 0,attack 6 14 0,hit 6 12 0,ko 6 10 0',tol=12),
'mine':S(6,3,80,'bottom','roll 6 12 1,warning 6 8 1,destroyed 6 14 0'),
'boss_king':S(6,7,340,'feet','idle 6 8 1,walk 6 8 1,slam 6 12 0,carpet_throw 6 12 0,charge 6 14 1,hit 6 12 0,defeat 6 8 0',up=4),
'obstacles':S(6,7,None,'bottom','barrier 6 14 0 85,crate 6 14 0 80,barrel 6 14 0 90,sign 6 8 1 80,spikes 6 12 1 45,hover 6 8 1 40,debris 6 1 0 30'),
'pickups':S(8,6,None,'center','coin 8 14 1 38,gem 8 12 1 44,powerups 6 1 0 60,glove_bob 8 10 1 60,mystery 8 12 0 70,piles 4 1 0 60'),
'fx_combat':S(6,8,None,'center','impact 6 20 0 140,shockwave 6 18 0 380,ko_popup 6 14 0 130,combo 6 1 0 90,dizzy 6 10 1 70,hit_spark 6 24 0 80,poof 6 16 0 110,explosion 6 16 0 240',tol=4),
'fx_status':S(6,12,None,'center','magnet 6 10 1 520,shield 6 10 1 200,shield_break 6 16 0 220,speed 6 14 1 150,glove_flame 6 12 1 110,life_burst 6 14 0 150,run_dust 6 14 0 50,jump_dust 6 14 0 60,landing 6 16 0 70,sparkle 6 18 0 50,glitch 6 16 0 160,confetti 6 14 0 260',up=4,tol=5),
}
PILES_H=[40,55,75,60]
UI={
'ui_hud':('ui_hud',"coin_pill distance_pill heart_full heart_empty pause_btn pause_btn_pressed jump_btn jump_btn_pressed jump_btn_disabled punch_btn punch_btn_pressed punch_btn_cooldown punch_btn_power meter_frame meter_empty meter_40 meter_70 meter_full boss_bar_100 boss_bar_60 boss_bar_30 timer_ring_full timer_ring_50 timer_ring_10 timer_ring_empty toast_frame"),
'ui_menu':('ui_menu_buttons'," ".join(f"{a}_{b}" for a in "play modes characters shop resume restart mainmenu".split() for b in "normal pressed disabled".split())+" nav_trophy nav_target nav_gift nav_gift_notify nav_gear nav_sound_on nav_sound_off nav_music_on nav_music_off back_normal back_pressed back_disabled plus_normal plus_pressed plus_disabled currency_coin currency_gem profile_frame tab_global_selected tab_friends tab_me"),
'ui_panels':('ui_panels',"pause_badge pause_panel gameover_panel stat_box highscore_ribbon leaderboard_frame row_gold row_silver row_bronze row_normal row_player medal_1 medal_2 medal_3 rewards_panel gems_s gems_m gems_l settings_panel toggle_on toggle_off close_btn slider toast_frame"),
}
ICONS="coin gem heart star runner pin trophy crown pause play restart home back close check info sound_on sound_off music_on music_off vibration_on vibration_off settings help cart gift gift_notify target controller people person globe lock unlock share podium clock bolt magnet shield glove medal flame level_badge plus minus arrow_up arrow_down".split()
BANNERS="game_over game_paused high_scores leaderboard top_rewards new_high_score ready go boss_incoming level_up mission_complete perfect loading tagline".split()
PROPS="sign_crypto_district sign_coin sign_diamond billboard_chart sign_arrow sign_brawl palm_a palm_b lamp_gold lamp_cyan drone moon spectators trash_can bench hydrant".split()
PROP_H=[150,150,150,130,150,150,260,200,200,200,60,140,80,40,40,36]
GROUND="neon_road road_underside platform_left platform_mid platform_right support_pillar hover_platform curb reflection_overlay".split()
EMBLEMS={'bg_menu':{'coin':[.781,.170,.864,.320],'diamond':[.897,.200,.975,.385]},
         'bg_loading':{'coin':[.826,.255,.895,.415],'diamond':[.905,.213,.974,.395]}}
# emblem boxes for the two sign props, as fractions of the prop's own cell
PROP_EMBLEM={'sign_coin':('coin',[.30,.20,.70,.80]),'sign_diamond':('diamond',[.27,.22,.73,.72])}
RINGS={'player':'#FFD21F','ghost':'#B9A6FF','goblin':'#6CFF4D','bear':'#FF5A36','phantom':'#35D8FF'}
AVATAR_SRC={'player':'mascot.idle_00','ghost':'ghost.float_00','goblin':'goblin.run_00','bear':'bear.run_00','phantom':'phantom.run_00'}
# hand-verified slice boxes [x0,y0,x1,y1] in source pixels (auto component detection merged/split pieces)
BOXES={'ground_tiles': [[11, 43, 1520, 247], [18, 265, 1525, 430], [53, 450, 471, 590], [485, 450, 1052, 590], [1070, 450, 1486, 590], [103, 622, 306, 850], [462, 665, 880, 844], [933, 706, 1513, 789], [11, 871, 1525, 1006]], 'ui_menu': [[92, 9, 537, 153], [549, 9, 997, 153], [1008, 9, 1450, 153], [25, 162, 277, 277], [277, 162, 521, 277], [521, 162, 759, 277], [784, 165, 1031, 274], [1031, 165, 1273, 274], [1273, 165, 1511, 274], [25, 281, 277, 393], [277, 281, 521, 393], [521, 281, 759, 393], [784, 288, 1027, 389], [1027, 288, 1271, 389], [1271, 288, 1511, 389], [23, 405, 277, 503], [277, 405, 521, 503], [521, 405, 757, 503], [787, 402, 1027, 503], [1027, 402, 1271, 503], [1271, 402, 1514, 503], [25, 521, 195, 690], [197, 521, 366, 690], [368, 521, 533, 690], [535, 517, 695, 690], [695, 521, 860, 690], [862, 521, 1027, 690], [1029, 521, 1191, 690], [1193, 521, 1356, 690], [1358, 521, 1518, 690], [16, 706, 181, 807], [181, 706, 336, 807], [336, 706, 485, 807], [499, 706, 592, 805], [592, 706, 686, 805], [686, 706, 782, 805], [798, 702, 1150, 812], [1152, 702, 1514, 812], [44, 812, 624, 1013], [668, 846, 949, 981], [949, 846, 1228, 981], [1228, 846, 1514, 981]], 'ui_panels': [[137, 8, 320, 116], [30, 8, 423, 264], [439, 4, 830, 271], [837, 33, 1148, 264], [1152, 15, 1518, 255], [14, 280, 610, 689], [615, 296, 1008, 367], [615, 369, 1008, 440], [615, 443, 1008, 516], [615, 516, 1008, 584], [615, 584, 1008, 660], [1020, 292, 1168, 408], [1020, 411, 1168, 529], [1020, 532, 1173, 660], [1164, 255, 1525, 678], [23, 786, 178, 900], [187, 763, 352, 900], [359, 728, 599, 914], [613, 667, 1077, 998], [1104, 694, 1246, 776], [1255, 694, 1392, 776], [1410, 692, 1495, 776], [1102, 776, 1502, 836], [1074, 836, 1522, 984]], 'ui_hud': [[30, 22, 439, 168], [455, 22, 864, 168], [892, 31, 1038, 161], [1038, 31, 1182, 161], [1205, 22, 1349, 168], [1365, 22, 1514, 168], [23, 191, 236, 404], [236, 191, 448, 404], [448, 191, 661, 404], [688, 191, 894, 401], [894, 191, 1097, 401], [1097, 173, 1305, 420], [1305, 173, 1527, 420], [18, 420, 531, 589], [551, 470, 780, 536], [793, 470, 1022, 536], [1036, 470, 1262, 536], [1273, 452, 1518, 557], [18, 596, 517, 738], [533, 596, 1020, 738], [1038, 596, 1527, 738], [23, 760, 256, 998], [256, 760, 485, 998], [494, 760, 723, 998], [727, 760, 956, 998], [988, 776, 1520, 978]]}
