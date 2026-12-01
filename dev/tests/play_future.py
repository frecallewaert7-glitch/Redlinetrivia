import asyncio, sys
from playwright.async_api import async_playwright
DAY=int(sys.argv[1])
SHIFT="""(()=>{const target=Date.UTC(2026,10,28+%d,12);const off=target-Date.now();const D=Date;function F(...a){return a.length?new D(...a):new D(D.now()+off)}F.prototype=D.prototype;F.now=()=>D.now()+off;F.UTC=D.UTC;F.parse=D.parse;window.Date=F;})();""" % DAY
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name,vp,mob in [('desk',{'width':1280,'height':900},False),('mob',{'width':390,'height':844},True)]:
            ctx=await b.new_context(viewport=vp,is_mobile=mob,has_touch=mob); await ctx.add_init_script(SHIFT); pg=await ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
            pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
            await pg.goto('http://localhost:8770/index.html'); await pg.wait_for_timeout(1200)
            if await pg.is_visible('#mClose'): await pg.click('#mClose')
            await pg.wait_for_timeout(500)
            n=await pg.evaluate('RL.dayNumber()')
            plan=await pg.evaluate(f'RL.dailyPlan({n}).then(p=>p.map(r=>({{p:r.prompt.replace("{{R}}",r.Rtext),u:r.under.slice(0,8).map(i=>RL.ents(r.ds)[i].name),o:r.over.slice(0,3).map(i=>RL.ents(r.ds)[i].name)}})))')
            print(name,'day',n)
            await pg.click('#dailyBtn'); await pg.wait_for_timeout(5000)
            for li,r in enumerate(plan):
                await pg.screenshot(path=f'/home/claude/tests/shots/fut{DAY}-{name}-lap{li+1}.png')
                ans = r['o'][0] if li==1 else r['u'][min(2,len(r['u'])-1)]
                await pg.fill('#ans',ans); await pg.press('#ans','Enter'); await pg.wait_for_timeout(500)
                if await pg.is_visible('#ask'): await pg.click('#ask button >> nth=0'); await pg.wait_for_timeout(200)
                msg=(await pg.inner_text('#msg'))[:120].replace('\n',' ')
                print('  ',r['p'],'->',ans,'|',msg)
                await pg.wait_for_timeout(1200); await pg.evaluate("(()=>{const b=document.querySelector('#bankBtn'); if(b && b.offsetParent) b.click();})()")
                await pg.wait_for_timeout(2800)
                if await pg.is_visible('#lapres'): await pg.screenshot(path=f'/home/claude/tests/shots/fut{DAY}-{name}-res{li+1}.png')
                await pg.evaluate("(()=>{for(const s of ['#nextBtn','#goBtn']){const b=document.querySelector(s); if(b && b.offsetParent){b.click(); return;}}})()")
                await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f'/home/claude/tests/shots/fut{DAY}-{name}-end.png', full_page=True)
            print('  errors',errs[:4])
        await b.close()
asyncio.run(main())
