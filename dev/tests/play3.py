import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:8765/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name,vp,mob in [('desk',{'width':1280,'height':900},False),('mob',{'width':390,'height':844},True)]:
            ctx=await b.new_context(viewport=vp,is_mobile=mob,has_touch=mob); pg=await ctx.new_page(); errs=[]
            M={'222463407b7116355271315d2c48163e':'mountains','5a829a1b3d4634734234264da217c42a':'people','11f7e27f0a16a918e41dda58d7503b38':'films','3ad85b73533b9baa649d1a5c04927df9':'lakes','66b0f4b05279c6acaa95b025017a18f0':'rivers','a92a4c0059c03bf8dedbd0219b9fbb68':'islands','64e8fe4f28e1d953a103f13dc9b4bd39':'buildings','078098ae153dd0623a369fc03b19d8d1':'cities','648116f21a8f1bb15483148ea3bdef45':'clubs','822cf7bb60d81ca7cc7abacc057093a5':'albums','312f5a952e45392ea5ca5b4201f4bb59':'games','ab4ea813d4571b9baa60b95de00cdbbe':'bands','5631d197eeb4b10283b19102cda1a30b':'spacecraft','33dc5c724818142796530e1fc93fd089':'companies','9e60275b084238523d80e9258dfa202f':'stadiums'}
            async def blob(route):
                bid=route.request.url.rsplit('/',1)[-1]
                await route.fulfill(path='/home/claude/redline/data/'+M.get(bid,'films')+'.json', content_type='application/json')
            await pg.route('**/_blob/**', blob)
            pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
            pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-help.png')
            await pg.click('#mClose'); await pg.wait_for_timeout(3500)
            pass
            await pg.wait_for_timeout(2500); await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-peek.png')
            pass
            errs.append('CD '+(await pg.evaluate("RL.dayNumber()+' '+Math.round(RL.msToReset()/1000)")))
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-home.png', full_page=True)
            await pg.click('#dailyBtn'); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-lights.png')
            await pg.wait_for_timeout(3500)
            n=await pg.evaluate('RL.dayNumber()')
            plan=await pg.evaluate(f'RL.dailyPlan({n}).then(p=>p.map(r=>({{u:r.under.slice(0,8).map(i=>RL.ents(r.ds)[i].name),o:r.over.slice(0,3).map(i=>RL.ents(r.ds)[i].name)}})))')
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-lap1.png', full_page=True)
            strat=[[5,1],['typo',0],[3,'o'],[6,2,1],[0]]
            for li,st in enumerate(strat):
                for k,s in enumerate(st):
                    if s=='typo': ans=plan[li]['u'][4][:-1] if len(plan[li]['u'][4])>8 else plan[li]['u'][4]
                    elif s=='o': ans=plan[li]['o'][0]
                    else: ans=plan[li]['u'][min(s,len(plan[li]['u'])-1)]
                    await pg.fill('#ans',ans); await pg.press('#ans','Enter'); await pg.wait_for_timeout(400)
                    if await pg.is_visible('#ask'):
                        await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-ask.png')
                        await pg.click('#ask button >> nth=0'); await pg.wait_for_timeout(200)
                    await pg.wait_for_timeout(2600)
                    if li==0 and k==0: await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-ans1.png', full_page=True)
                    if await pg.is_visible('#lapres'): break
                if not await pg.is_visible('#lapres'):
                    await pg.click('#bankBtn'); await pg.wait_for_timeout(1500)
                await pg.wait_for_timeout(300)
                if li in (0,2): await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-lapres{li}.png', full_page=True)
                await pg.click('#nextBtn'); await pg.wait_for_timeout(1800)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-results.png', full_page=True)
            await pg.click('#openBook'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-book.png')
            await pg.fill('#bookSearch','la'); await pg.wait_for_timeout(300)
            await pg.click('[data-lap="2"]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'/home/claude/tests/shots/v3-{name}-book2.png')
            await pg.click('#mClose')
            print(name, 'errors:', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
