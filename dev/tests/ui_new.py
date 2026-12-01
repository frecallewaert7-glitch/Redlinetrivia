import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        for name,vw in [('desk',{'width':1200,'height':850}),('mob',{'width':390,'height':844})]:
            pg=await b.new_page(viewport=vw); pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:8770/'); await pg.wait_for_timeout(1500); await pg.click('#mClose'); await pg.wait_for_timeout(300)
            await pg.click('#sndBtn'); await pg.wait_for_timeout(300)
            await pg.fill('#sndVol','30'); await pg.dispatch_event('#sndVol','input'); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f'/home/claude/tests/shots/vol-{name}.png',clip={'x':0,'y':0,'width':vw['width'],'height':220})
            vol=await pg.evaluate("localStorage.getItem('redline4:vol')")
            await pg.mouse.click(10,400); await pg.wait_for_timeout(200)
            await pg.click('#dailyBtn'); await pg.wait_for_timeout(6500)
            await pg.fill('#ans','Blorptastic Wombats'); await pg.press('#ans','Enter'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'/home/claude/tests/shots/nr-{name}.png')
            print(name,'vol stored',vol,'msg:',(await pg.inner_text('#msg'))[:140])
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
