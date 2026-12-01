import asyncio, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/redline/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        for name,vp,mob in [('desk',{'width':1280,'height':900},False),('mob',{'width':390,'height':844},True)]:
            ctx=await b.new_context(viewport=vp,device_scale_factor=1,is_mobile=mob,has_touch=mob)
            pg=await ctx.new_page(); errs=[]
            pg.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None)
            pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'/home/claude/tests/shots/{name}-help.png')
            await pg.click('#mClose'); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'/home/claude/tests/shots/{name}-home.png',full_page=True)
            await pg.click('#dailyBtn'); await pg.wait_for_timeout(600)
            n=await pg.evaluate('RL.dayNumber()')
            plan=await pg.evaluate(f'''RL.dailyPlan({n}).map(r=>({{u:r.under.map(i=>RL.DS[r.ds][i].name),o:r.over.map(i=>RL.DS[r.ds][i].name)}}))''')
            await pg.screenshot(path=f'/home/claude/tests/shots/{name}-lap1.png',full_page=True)
            strategies=[[3,1],[5,'o'],[2,0],[4,2,1],[0]]
            for li,strat in enumerate(strategies):
                for k,s in enumerate(strat):
                    ans = plan[li]['o'][0] if s=='o' else plan[li]['u'][min(s,len(plan[li]['u'])-1)]
                    await pg.fill('#ans',ans); await pg.wait_for_timeout(150)
                    if k==0 and li==0: await pg.screenshot(path=f'/home/claude/tests/shots/{name}-sugg.png')
                    await pg.press('#ans','Enter'); await pg.wait_for_timeout(2600)
                    if li==0 and k==0: await pg.screenshot(path=f'/home/claude/tests/shots/{name}-ans1.png',full_page=True)
                    if not await pg.is_visible('#lapres') and k==len(strat)-1:
                        await pg.click('#bankBtn'); await pg.wait_for_timeout(900)
                    if await pg.is_visible('#lapres'): break
                await pg.wait_for_timeout(400)
                if li in (1,2): await pg.screenshot(path=f'/home/claude/tests/shots/{name}-lapres{li}.png',full_page=True)
                await pg.click('#nextBtn'); await pg.wait_for_timeout(700)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'/home/claude/tests/shots/{name}-results.png',full_page=True)
            # stats/archive modals
            await pg.click('#statsBtn'); await pg.wait_for_timeout(400); await pg.screenshot(path=f'/home/claude/tests/shots/{name}-stats.png')
            await pg.click('#mClose')
            # challenge code
            await pg.fill('#drv','Tester')
            code=await pg.evaluate('''(()=>{const s=document.querySelector('#shareTxt').textContent;return s})()''')
            print(name,'SHARE:\n'+code)
            # endurance: read the run seed, compute each lap, play a mid answer then push for P1 or blow
            await pg.click('#rEnd'); await pg.wait_for_timeout(700)
            for i in range(6):
                info=await pg.evaluate(f"""(()=>{{const run=JSON.parse(localStorage.getItem('redline:erun'));let prev=null,r;for(let k=0;k<=run.cur;k++){{r=RL.enduranceLap(run.seed,k,prev);prev=r.tid}}return {{u:r.under.map(i=>RL.DS[r.ds][i].name),o:r.over.map(i=>RL.DS[r.ds][i].name),eng:run.engines}}}})()""")
                seq=[info['u'][2], info['o'][0]] if i%2==0 else [info['u'][1], info['u'][0]]
                for a in seq:
                    await pg.fill('#ans',a); await pg.press('#ans','Enter'); await pg.wait_for_timeout(2700)
                    if await pg.is_visible('#lapres'): break
                if i==0: await pg.screenshot(path=f'/home/claude/tests/shots/{name}-endur-lap.png',full_page=True)
                if not await pg.is_visible('#lapres'):
                    await pg.click('#bankBtn'); await pg.wait_for_timeout(900)
                await pg.click('#nextBtn'); await pg.wait_for_timeout(700)
                if await pg.is_visible('#results'): break
            await pg.screenshot(path=f'/home/claude/tests/shots/{name}-endur.png',full_page=True)
            # challenge link flow in a fresh page
            code=await pg.evaluate("RL.encode({t:'d',n:RL.dayNumber()-1,nm:'Max',s:4210,l:[[2,710,5],[0,0,3],[1,1650,2],[4,500,9],[1,2400,7]]})")
            pg2=await ctx.new_page(); pg2.on('pageerror',lambda e: errs.append('PG2 '+str(e)))
            await pg2.goto(URL+'#vs-'+code); await pg2.wait_for_timeout(900)
            await pg2.screenshot(path=f'/home/claude/tests/shots/{name}-vs.png')
            await pg2.click('#vsGo'); await pg2.wait_for_timeout(600)
            plan=await pg2.evaluate('RL.dailyPlan(RL.dayNumber()-1).map(r=>RL.DS[r.ds][r.under[1]].name)')
            await pg2.fill('#ans',plan[0]); await pg2.press('#ans','Enter'); await pg2.wait_for_timeout(2700)
            await pg2.click('#bankBtn'); await pg2.wait_for_timeout(1000)
            await pg2.screenshot(path=f'/home/claude/tests/shots/{name}-vs-lap.png',full_page=True)
            await pg2.click('#homeBtn'); await pg2.wait_for_timeout(300); await pg2.click('#archBtn'); await pg2.wait_for_timeout(300)
            await pg2.screenshot(path=f'/home/claude/tests/shots/{name}-archive.png')
            print(name,'errors:',errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
