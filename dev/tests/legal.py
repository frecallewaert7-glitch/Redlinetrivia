import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':900,'height':1000})
        await pg.goto('http://localhost:8765/terms.html'); await pg.screenshot(path='/home/claude/tests/shots/terms.png')
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1500); await pg.click('#mClose'); await pg.wait_for_timeout(500)
        await pg.click('text=Privacy & cookies'); await pg.wait_for_timeout(800); print(pg.url)
        await b.close()
asyncio.run(main())
