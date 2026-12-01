import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1200,'height':900}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/test.html'); await pg.wait_for_timeout(6000)
        await pg.screenshot(path='/home/claude/tests/shots/sched.png')
        print(errs, await pg.inner_text('#stat'))
        await pg.select_option('#range','365'); await pg.wait_for_timeout(15000); print(await pg.inner_text('#stat'))
        await b.close()
asyncio.run(main())
