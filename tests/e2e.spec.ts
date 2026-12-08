import { test, expect } from '@playwright/test'
// NOTE: In this sandbox, Chromium cannot reach the host loopback server, so E2E runs against the built dist via file:// (same files the preview server serves). The preview URL is verified separately with curl.
const GAME='file:///home/hatch/workspace/clockwork-mansion/dist/index.html'
const VIEWER='file:///home/hatch/workspace/clockwork-mansion/dist/viewer.html'
test('title to both endings, no console errors', async ({ page }) => {
  const errors:string[]=[]; page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()) }); page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(GAME); await expect(page.locator('#title-screen')).toBeVisible()
  await page.screenshot({path:'screenshots/title.png'})
  await page.click('#btn-new'); await page.waitForTimeout(1200)
  await expect(page.locator('#hud')).toBeVisible()
  await page.screenshot({path:'screenshots/study.png'})
  await page.evaluate(()=>{ const g:any=(window as any).__game; g.completeAll(); g.setPos(15,2); g.setYaw(0.3) }); await page.waitForTimeout(900); await page.screenshot({path:'screenshots/workshop.png'})
  await page.evaluate(()=>{ const g:any=(window as any).__game; g.setPos(30,0); g.setYaw(-1.4) }); await page.waitForTimeout(900); await page.screenshot({path:'screenshots/tower.png'})
  await page.evaluate(()=>{ const g:any=(window as any).__game; g.state.inv=g.state.inv.filter((i:string)=>i!=='truthLetter'); g.showEnding(false) })
  await expect(page.locator('#ending')).toBeVisible(); await expect(page.locator('#ending-title')).toContainText('通常エンディング')
  await page.screenshot({path:'screenshots/ending-normal.png'})
  await page.evaluate(()=>{ const g:any=(window as any).__game; document.getElementById('ending')!.classList.add('hidden'); g.give('truthLetter'); g.showEnding(true) })
  await expect(page.locator('#ending-title')).toContainText('真相エンディング')
  await page.screenshot({path:'screenshots/ending-truth.png'})
  expect(errors, errors.join('\n')).toEqual([])
})
test('viewer loads', async ({ page }) => {
  const errors:string[]=[]; page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(VIEWER); await page.waitForTimeout(1500); await page.screenshot({path:'screenshots/viewer.png'}); expect(errors).toEqual([])
})
test('smartphone touch controls', async ({ browser }) => {
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'})
  const page=await ctx.newPage(); const errors:string[]=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(GAME); await page.tap('#btn-new'); await page.waitForTimeout(1000)
  await expect(page.locator('#mobile-controls')).toBeVisible()
  const isT=await page.evaluate(()=> (window as any).__game.isTouch()); expect(isT).toBe(true)
  const before=await page.evaluate(()=> (window as any).__game.getPos())
  await page.evaluate(()=>{ const j=document.getElementById('joystick')!; const r=j.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2
    j.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,clientX:cx,clientY:cy,bubbles:true}))
    j.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,clientX:cx,clientY:cy-38,bubbles:true})) })
  await page.waitForTimeout(1600)
  await page.evaluate(()=>{ const j=document.getElementById('joystick')!; j.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true})) })
  const after=await page.evaluate(()=> (window as any).__game.getPos())
  expect(Math.abs(after[0]-before[0])+Math.abs(after[1]-before[1])).toBeGreaterThan(.5)
  await page.screenshot({path:'screenshots/mobile.png'})
  expect(errors, errors.join('\n')).toEqual([])
  await ctx.close()
})
test('manual route: first puzzles via UI state', async ({ page }) => {
  await page.goto(GAME); await page.click('#btn-new'); await page.waitForTimeout(600)
  const ok=await page.evaluate(()=>{ const g:any=(window as any).__game; g.setPos(-2,0); return g.currentPuzzle() })
  expect(ok).toBe('p1')
})
