#!/usr/bin/env python3
"""Builds the 7 promo videos from the recorded gameplay clips in /tmp/v/<mode>/clip.mp4.
Each segment: (clip, src_from, src_to, speed, captions); captions use clip (source) times and are
converted to the segment's output time. Overlays are HTML rendered to PNG by shoot.js."""
import json, os, subprocess, sys, html, shutil
V = '/tmp/v'; OUT = '/home/claude/vid/out'; OV = '/home/claude/vid/ov'
R = '/home/claude/redlinetrivia'
FPS = 30
ENC = ['-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS)]
M = {m: json.load(open(f'{V}/{m}/marks.json')) for m in ['stair', 'flag', 'brake', 'radar', 'pole', 'pit', 'time', 'chess', 'sudoku', 'hub']}

CSS = f"""@font-face{{font-family:Lilita;src:url(file://{R}/fonts/lilita-one-latin.woff2) format('woff2')}}
@font-face{{font-family:Rubik;font-weight:300 900;src:url(file://{R}/fonts/rubik-latin.woff2) format('woff2')}}
*{{box-sizing:border-box;margin:0}} html,body{{width:1080px;height:1920px;background:transparent;overflow:hidden}}
body{{font-family:Rubik,'Noto Color Emoji',sans-serif;color:#fff}}
.url{{position:absolute;top:150px;left:50%;transform:translateX(-50%);font:700 34px Rubik,sans-serif;letter-spacing:.5px;color:#1a1033;background:#ffd23f;padding:10px 26px;border-radius:40px;box-shadow:0 6px 0 #b8901a,0 10px 24px rgba(0,0,0,.35)}}
.cap{{position:absolute;top:250px;left:70px;right:70px;text-align:center}}
.cap span{{display:inline;font:68px/1.22 Lilita,'Noto Color Emoji',sans-serif;background:rgba(19,10,42,.9);padding:14px 30px;border-radius:26px;-webkit-box-decoration-break:clone;box-decoration-break:clone;box-shadow:0 10px 30px rgba(0,0,0,.35)}}
.cap em,.hook em{{font-style:normal;color:#ffd23f}}
.hook{{position:absolute;top:250px;left:56px;right:56px;text-align:center}}
.hook .t{{display:inline-block;font:104px/1.05 Lilita,'Noto Color Emoji',sans-serif;background:#ff3b3b;color:#fff;padding:26px 40px 30px;border-radius:30px;transform:rotate(-2.5deg);box-shadow:0 14px 0 #a3171d,0 24px 50px rgba(0,0,0,.45);text-shadow:0 4px 0 rgba(0,0,0,.18)}}
.hook .s{{display:inline-block;margin-top:46px;font:600 50px/1.25 Rubik,'Noto Color Emoji',sans-serif;background:rgba(19,10,42,.92);padding:16px 30px;border-radius:22px}}
.end{{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 30%,#3a1f6e 0%,#1a1033 55%,#0f0a22 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 80px}}
.end:before{{content:'';position:absolute;top:0;left:0;right:0;height:26px;background:repeating-linear-gradient(90deg,#ff3b3b 0 60px,#fff 60px 120px)}}
.end:after{{content:'';position:absolute;bottom:0;left:0;right:0;height:26px;background:repeating-linear-gradient(90deg,#ff3b3b 0 60px,#fff 60px 120px)}}
.logo{{font:168px/0.9 Lilita,sans-serif;font-style:italic;letter-spacing:2px}} .logo b{{color:#ff3b3b;font-weight:400}}
.tri{{font:700 46px Rubik,sans-serif;letter-spacing:22px;color:#b9a8e6;margin:18px 0 0 22px}}
.cta{{margin-top:90px;font:64px/1.2 Lilita,'Noto Color Emoji',sans-serif;color:#fff}}
.big{{margin-top:44px;font:700 74px Rubik,sans-serif;color:#1a1033;background:#ffd23f;padding:22px 46px;border-radius:60px;box-shadow:0 10px 0 #b8901a,0 20px 40px rgba(0,0,0,.4)}}
.pts{{margin-top:70px;font:500 44px/1.6 Rubik,'Noto Color Emoji',sans-serif;color:#e6defa}}
.modes{{margin-top:56px;font:600 34px/1.7 Rubik,sans-serif;color:#b9a8e6;max-width:900px}}"""

def esc(s):  # allow *word* for a yellow highlight
    s = html.escape(s); out = ''; on = False
    for part in s.split('*'):
        out += part if not on else f'<em>{part}</em>'; on = not on
    return out.replace('\n', '<br>')

def page(name, body):
    open(f'{OV}/{name}.html', 'w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>')
    return f'{OV}/{name}.png'

ALL_MODES = ' · '.join(m.replace(' ', '\u00a0') for m in ['Brake Point', 'Staircase', 'Red Flag', 'Pit Board', 'Radar Trap', 'Time Trial', 'Pole Position', 'Daily chess', 'Daily sudoku'])
def endcard(name, cta):
    return page(name, f'<div class="end"><div class="logo">RED<b>LINE</b></div><div class="tri">TRIVIA</div><div class="cta">{esc(cta)}</div>'
                      f'<div class="big">redlinetrivia.com</div><div class="pts">Free · no app · no sign-up<br>New puzzles every day at midnight</div><div class="modes">{ALL_MODES}</div></div>')

VIDEOS = {
 '1_big_update': dict(cta='Everything is new. *Go play.*', segs=[
   ('hub', 1.3, 7.6, 1.25, [('hook', 1.3, 4.6, 'BIG UPDATE 🚨', '9 daily games. One website.'), ('cap', 4.6, 7.6, 'All *free*, all *new*, every day')]),
   ('brake', 17.4, 21.2, 1.1, [('cap', 17.4, 21.2, '*Brake Point:* get close,\ndon\'t cross the line')]),
   ('stair', 17.6, 21.4, 1.1, [('cap', 17.6, 21.4, '*Staircase:* every answer\none letter longer')]),
   ('flag', 22.6, 26.4, 1.1, [('cap', 22.6, 26.4, '*Red Flag:* 2 are true,\n1 is fake')]),
   ('radar', 8.1, 12.4, 1.15, [('cap', 8.1, 12.4, '*Radar Trap:* drop it\non the map')]),
   ('pole', 14.6, 19.4, 1.25, [('cap', 14.6, 19.4, '*Pole Position:*\nrank them, biggest first')]),
   ('pit', 9.6, 15.6, 1.5, [('cap', 9.6, 15.6, '*Pit Board:* higher or lower,\n6 guesses')]),
   ('time', 15.0, 20.4, 1.35, [('cap', 15.0, 20.4, '*Time Trial:* put history\nin order, 60 seconds')]),
   ('chess', 3.9, 8.6, 1.15, [('cap', 3.9, 8.6, '+ a daily *mate in 2* ♟️')]),
   ('sudoku', 1.6, 6.0, 1.3, [('cap', 1.6, 6.0, '+ a daily *sudoku*')]),
 ]),
 '2_staircase': dict(cta='Can you climb *all 8*? 🪜', segs=[
   ('stair', 1.0, 12.4, 1.15, [('hook', 1.0, 4.4, 'Bored? 🪜\nClimb this.', '8 questions. 30 seconds each.'), ('cap', 4.6, 8.9, 'Step 1 = *1 letter*.\nStep 2 = *2 letters*…'), ('cap', 8.9, 12.4, 'Every step gets\n*one letter longer*')]),
   ('stair', 13.0, 21.8, 1.15, [('cap', 13.0, 19.2, 'Fast answer = *more points* ⚡'), ('cap', 19.3, 21.8, 'Wrong answer?\nThe step *crumbles* 😬')]),
   ('stair', 22.0, 35.2, 1.6, [('cap', 22.0, 35.2, 'Sierra ✅ Arsenal ✅\nVictoria ✅')]),
   ('stair', 36.2, 40.6, 1.0, [('cap', 36.2, 40.6, '*7,000* points. Your turn.')]),
 ]),
 '3_red_flag': dict(cta='5 rounds a day. *Spot the fakes.* 🚩', segs=[
   ('flag', 1.0, 31.0, 1.25, [('hook', 1.0, 4.5, '2 are true.\n1 is FAKE. 🚩', 'Can you spot it in 20 seconds?'), ('cap', 4.6, 8.4, 'Right! The streak starts ✅'),
                            ('cap', 8.5, 15.7, 'Every right answer\n*doubles* your points'), ('cap', 15.8, 22.9, '×2… ×4… *×8* 🔥'), ('cap', 23.0, 26.7, 'Which one is the fake? 🤔'), ('cap', 26.8, 31.0, 'One wrong pick and\nthe streak is *gone* 💀')]),
 ]),
 '4_brake_point': dict(cta='Today\'s race is waiting 🏁', segs=[
   ('brake', 5.0, 24.2, 1.2, [('hook', 5.0, 8.6, 'Get close.\nDon\'t go over. 🏎️', 'The trivia game where too much = zero'),
                             ('cap', 8.7, 12.0, 'Name a capital less than\n*1,000 km* from Athens'), ('cap', 12.6, 18.5, 'Belgrade: *805 km*. Safe…\nbut can I get closer?'),
                             ('cap', 18.6, 24.2, 'Budapest: *1,125 km*\nENGINE BLOWN 💥')]),
   ('brake', 26.4, 39.6, 1.25, [('cap', 32.8, 39.6, 'The Princess and the Frog:\n*2009*. PERFECT 🏁')]),
 ]),
 '5_radar_trap': dict(cta='5 new places every day 🌍', segs=[
   ('radar', 1.0, 30.6, 1.2, [('hook', 1.0, 4.8, 'Think you know\nyour map? 🌍', 'Drop the trap. Smaller = more points'),
                             ('cap', 4.9, 8.3, 'United Kingdom: *caught it* ✅'), ('cap', 8.4, 11.5, 'Cappadocia, with the\n*tight* trap… 😬'), ('cap', 11.6, 14.8, '*BULLSEYE* 🎯 48 km off'),
                             ('cap', 14.9, 19.5, 'Hollywood? Drag the map…'), ('cap', 19.6, 22.8, '*476 km* off 😅 so close'), ('cap', 22.9, 26.7, 'Lake Malawi?'), ('cap', 26.8, 30.6, '*Caught it* ✅')]),
 ]),
 '6_pole_pit_board': dict(cta='3 grids + 3 numbers every day 🏁', segs=[
   ('pole', 1.0, 21.0, 1.4, [('hook', 1.0, 5.0, 'Rank these.\nBiggest first. 🏁', 'Most World Cup goals?'), ('cap', 5.1, 12.6, 'Mbappé, Messi, Villa…\n*Perfect grid* ✅'),
                            ('cap', 12.7, 21.0, 'Titanic or Barbie:\nwhich made *more*? 🎬')]),
   ('pit', 1.0, 16.8, 1.55, [('cap', 1.0, 6.5, 'Or guess the number:\nhigher or lower?'), ('cap', 6.6, 13.7, 'How wide is *Saturn*? 🪐'), ('cap', 13.8, 16.8, '116,460 km: *got it* ✅')]),
   ('pit', 18.0, 27.4, 1.5, [('cap', 18.0, 24.1, 'When did *Bolt* come out? 🐶'), ('cap', 24.2, 27.4, '2008: *nailed it* ✅')]),
 ]),
 '7_time_trial_chess_sudoku': dict(cta='Your daily 5 minutes, *sorted* ✅', segs=[
   ('time', 1.0, 22.0, 1.45, [('hook', 1.0, 5.4, '60 seconds.\nPut history in order. ⏱️', 'Tesla, Inception, Beat It…'), ('cap', 5.5, 18.6, 'Tap an event, tap\nwhere it goes on the road'), ('cap', 19.4, 22.0, '*2,898* of 3,000. Purple lap 🟣')]),
   ('chess', 1.8, 10.6, 1.0, [('cap', 1.8, 10.6, 'Plus a daily\n*mate in 2* ♟️')]),
   ('sudoku', 1.4, 9.6, 1.25, [('cap', 1.4, 9.6, '…and a daily *sudoku*')]),
 ]),
}

def run(cmd): subprocess.run(cmd, check=True)

def build(only=None):
    os.makedirs(OUT, exist_ok=True); shutil.rmtree(OV, ignore_errors=True); os.makedirs(OV)
    url = page('url', '<div class="url">redlinetrivia.com</div>')
    plan = {}
    for v, spec in VIDEOS.items():
        if only and v not in only: continue
        segs = []
        for si, (clip, a, b, sp, caps) in enumerate(spec['segs']):
            ovs = []
            for ci, c in enumerate(caps):
                kind, t0, t1 = c[0], c[1], c[2]
                if kind == 'hook': body = f'<div class="hook"><div class="t">{esc(c[3])}</div><br><div class="s">{esc(c[4])}</div></div>'
                else: body = f'<div class="cap"><span>{esc(c[3])}</span></div>'
                png = page(f'{v}_{si}_{ci}', body)
                ovs.append((png, max(0, (t0 - a) / sp), (t1 - a) / sp, kind))
            segs.append((clip, a, b, sp, ovs))
        plan[v] = (segs, endcard(f'{v}_end', spec['cta']))
    run(['node', '/home/claude/vid/shoot.js', OV])
    for v, (segs, end) in plan.items():
        parts = []
        for si, (clip, a, b, sp, ovs) in enumerate(segs):
            dur = (b - a) / sp; tmp = f'{OUT}/{v}_s{si}.tmp.mp4'; fin = f'{OUT}/{v}_s{si}.mp4'
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(a), '-to', str(b), '-i', f'{V}/{clip}/clip.mp4', '-loop', '1', '-i', url]
            for png, *_ in ovs: cmd += ['-loop', '1', '-i', png]
            fc = f'[0:v]setpts=(PTS-STARTPTS)/{sp},fps={FPS},format=yuv420p[b0];[1:v]format=rgba[u];[b0][u]overlay=0:0:shortest=1[b1]'
            last = 'b1'
            for k, (png, t0, t1, kind) in enumerate(ovs):
                t1 = min(t1, dur); fi = 0.18 if kind == 'cap' else 0.25
                fc += f';[{k + 2}:v]format=rgba,fade=in:st={t0:.3f}:d={fi}:alpha=1,fade=out:st={max(t0, t1 - 0.15):.3f}:d=0.15:alpha=1[o{k}];[{last}][o{k}]overlay=0:0:enable=\'between(t,{t0:.3f},{t1:.3f})\':shortest=1[b{k + 2}]'
                last = f'b{k + 2}'
            cmd += ['-filter_complex', fc, '-map', f'[{last}]', '-t', f'{dur:.3f}'] + ENC + [tmp]
            run(cmd); os.replace(tmp, fin); parts.append(fin)
        # end card: 3 s, quick fade in from black
        tmp = f'{OUT}/{v}_end.tmp.mp4'; fin = f'{OUT}/{v}_end.mp4'
        run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', end, '-vf', 'format=yuv420p,loop=-1:1,trim=duration=3.2,fade=in:st=0:d=0.35'] + ENC + [tmp])
        os.replace(tmp, fin); parts.append(fin)
        lst = f'{OUT}/{v}.txt'; open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
        tmp = f'{OUT}/{v}.tmp.mp4'
        # silent AAC track: some platforms reject video-only uploads; the person adds a trending sound in the app
        run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '64k', '-shortest', '-movflags', '+faststart', tmp])
        os.replace(tmp, f'{OUT}/Redline Trivia {v.replace("_", " ")}.mp4')
        for p in parts: os.remove(p)
        os.remove(lst)
        d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{OUT}/Redline Trivia {v.replace("_", " ")}.mp4'], capture_output=True, text=True).stdout.strip()
        print(v, d + 's')

if __name__ == '__main__':
    build(sys.argv[1:] or None)
