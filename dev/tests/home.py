import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); errs=[]
        pg=await b.new_page(viewport={'width':1280,'height':900}); pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8770/index.html'); await pg.wait_for_timeout(1200)
        if await pg.is_visible('#mClose'): await pg.click('#mClose')
        await pg.screenshot(path='/home/claude/tests/shots/home.png'); print('errs',errs)
        await b.close()
asyncio.run(main())
