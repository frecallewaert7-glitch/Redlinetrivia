import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:8765/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name,vp,mob in [('desk',{'width':1280,'height':900},False),('mob',{'width':390,'height':844},True)]:
            ctx=await b.new_context(viewport=vp,is_mobile=mob,has_touch=mob); pg=await ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
            pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-help.png')
            await pg.click('#mClose'); await pg.wait_for_timeout(3500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-home.png', full_page=True)
            await pg.click('#dailyBtn'); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-lights.png')
            await pg.wait_for_timeout(3500)
            n=await pg.evaluate('RL.dayNumber()')
            plan=await pg.evaluate(f'RL.dailyPlan({n}).then(p=>p.map(r=>({{u:r.under.slice(0,8).map(i=>RL.ents(r.ds)[i].name),o:r.over.slice(0,3).map(i=>RL.ents(r.ds)[i].name)}})))')
            await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-lap1.png', full_page=True)
            strat=[[5,1],['typo',0],[3,'o'],[6,2,1],[0]]
            for li,st in enumerate(strat):
                for k,s in enumerate(st):
                    if s=='typo': ans=plan[li]['u'][4][:-1] if len(plan[li]['u'][4])>8 else plan[li]['u'][4]
                    elif s=='o': ans=plan[li]['o'][0]
                    else: ans=plan[li]['u'][min(s,len(plan[li]['u'])-1)]
                    await pg.fill('#ans',ans); await pg.press('#ans','Enter'); await pg.wait_for_timeout(400)
                    if await pg.is_visible('#ask'):
                        await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-ask.png')
                        await pg.click('#ask button >> nth=0'); await pg.wait_for_timeout(200)
                    await pg.wait_for_timeout(2600)
                    if li==0 and k==0: await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-ans1.png', full_page=True)
                    if await pg.is_visible('#lapres'): break
                if not await pg.is_visible('#lapres'):
                    await pg.click('#bankBtn'); await pg.wait_for_timeout(1500)
                await pg.wait_for_timeout(300)
                if li in (0,2): await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-lapres{li}.png', full_page=True)
                await pg.click('#nextBtn'); await pg.wait_for_timeout(1800)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'/home/claude/tests/shots/v2-{name}-results.png', full_page=True)
            print(name, 'errors:', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
