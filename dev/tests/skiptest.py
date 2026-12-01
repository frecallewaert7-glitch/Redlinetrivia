import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8770/index.html'); await pg.wait_for_timeout(1200)
        if await pg.is_visible('#mClose'): await pg.click('#mClose')
        await pg.click('#dailyBtn'); await pg.wait_for_timeout(4500)
        await pg.screenshot(path='/home/claude/tests/shots/skip0.png')
        await pg.click('#skipBtn'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/home/claude/tests/shots/skip1.png', full_page=True)
        print('lapres', (await pg.inner_text('#lapres'))[:300].replace('\n',' | '), errs)
        await b.close()
asyncio.run(main())
