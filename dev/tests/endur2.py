import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await (await b.new_context(viewport={'width':1280,'height':900})).new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1200); await pg.click('#mClose')
        await pg.click('#endBtn'); await pg.wait_for_timeout(5500)
        for i in range(7):
            info=await pg.evaluate("""(async()=>{const run=JSON.parse(localStorage.getItem('redline3:erun'));let prev=null,r;for(let k=0;k<=run.cur;k++){r=await RL.enduranceLap(run.seed,k,prev);prev=r.tid}return {u:r.under.slice(0,5).map(i=>RL.ents(r.ds)[i].name),o:r.over.map(i=>RL.ents(r.ds)[i].name),p:r.prompt,cur:run.cur}})()""")
            ans = info['o'][0] if i%3==2 else info['u'][2]
            await pg.fill('#ans',ans); await pg.press('#ans','Enter'); await pg.wait_for_timeout(500)
            if await pg.is_visible('#ask'): await pg.click('#ask button >> nth=0')
            await pg.wait_for_timeout(2700)
            if not await pg.is_visible('#lapres'): await pg.click('#bankBtn'); await pg.wait_for_timeout(1200)
            print(i, info['cur'], info['p'][:60], '->', ans)
            await pg.click('#nextBtn'); await pg.wait_for_timeout(1900)
            if await pg.is_visible('#results'): print('run over'); break
        laps=await pg.evaluate("JSON.parse(localStorage.getItem('redline3:erun')).laps.length")
        await pg.screenshot(path='/home/claude/tests/shots/v2-endur.png', full_page=True)
        print('laps stored', laps, 'errors', errs); await b.close()
asyncio.run(main())
