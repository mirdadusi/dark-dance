// Device-side input to the frame containing the anticipatory pose, then
// authoritative receipt. Isolated production bundle, no real accounts.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { chromium, webkit } from 'playwright'
import { attachRooms } from '../src/rooms.js'
import { staticSite } from '../src/server/static-site.js'

const dataDir = mkdtempSync(join(tmpdir(), 'velthrain-input-'))
const assets = staticSite(resolve('dist'))
const http = createServer((req, res) => {
  if (req.url === '/realm-status') return res.end(JSON.stringify(http.realmStatus()))
  return assets(req,res)
})
const stop = attachRooms(http,{dataDir})
let browser
try {
  http.listen(0,'127.0.0.1')
  await once(http,'listening')
  browser = process.env.WEBKIT_BIN ? await webkit.launch({executablePath:process.env.WEBKIT_BIN}) :
    await chromium.launch(existsSync(chromium.executablePath()) ? {} : {channel:'chrome'})
  const page = await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1.5,hasTouch:true,isMobile:true})
  const errors = [], workers = []
  page.on('pageerror', e=>errors.push(e.message))
  page.on('worker', w=>workers.push(w.url()))
  await page.addInitScript(()=>{
    localStorage.setItem('dd.settings',JSON.stringify({quality:.75,adaptive:false}))
    window.rows = []
    window.delay = 0
    const Real = window.WebSocket
    let id, count=0, last=0
    addEventListener('pointerdown', e=>{
      if (e.target.closest('#actions .skill')) rows.push({start:performance.now(), confirmations:0})
    },true)
    const observe = new MutationObserver(()=>{
      const latest=rows.at(-1)
      if (latest && document.querySelector('.skill[data-preparing]')) latest.pose ??= performance.now()-latest.start
    })
    observe.observe(document,{subtree:true,attributes:true,attributeFilter:['data-preparing']})
    window.WebSocket=class extends Real {
      send(data){
        const m=JSON.parse(data)
        if(m.type==='input' && m.cast===0 && rows.length) rows.at(-1).seq ??= m.seq
        if(!delay)return super.send(data)
        setTimeout(()=> { if(this.readyState===1)super.send(data) }, delay)
      }
      set onmessage(handler) {
        super.onmessage=event=>{
          const receive=()=>{
            const m=JSON.parse(event.data)
            if(m.type==='welcome')id=m.id
            if(m.type==='state' && rows.length && m.events.some(e=>
              (e[0]===1&&e[1]===id)||(e.type==='cast'&&e.id===id))){
              const latest=rows.at(-1)
              latest.confirmations++
              latest.confirm=performance.now()-latest.start
              latest.ack=m.ack
            }
            handler.call(this,event)
          }
          if(!delay)return receive()
          // Small deterministic jitter, preserving WebSocket ordering.
          const now=performance.now()
          last=Math.max(last,now+delay+[-6,0,6,0][count++%4])
          setTimeout(receive,last-now)
        }
      }
    }
  })
  await page.goto('http://127.0.0.1:'+http.address().port+'/')
  await page.waitForSelector('.census.ready')
  const password=randomBytes(18).toString('base64url')
  await page.fill('#accountName','Willow')
  await page.fill('#pass',password)
  await page.fill('#passAgain',password)
  await page.check('#conduct')
  await page.click('#accountForm button')
  await page.waitForSelector('.scenic #heroName:has-text("Willow")')
  await page.waitForSelector('#loading',{state:'hidden'})
  await page.waitForTimeout(1500)
  const b=await page.locator('#actions .skill').first().boundingBox()
  for (const delay of [0,40,75]) {
    await page.evaluate(ms=>{window.delay=ms;window.rows=[]},delay)
    await page.waitForTimeout(300)
    for (let i=0;i<10;i++){
      await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      await page.waitForTimeout(625+(i*47)%120)
    }
    const rows=await page.evaluate(()=>window.rows)
    assert.equal(rows.length,10)
    assert.ok(rows.every(t=>t.confirmations===1 && t.ack>=t.seq),JSON.stringify(rows))
    const local=rows.filter(t=>t.pose!=null && t.pose<t.confirm)
    if (delay) assert.ok(local.length>=9, JSON.stringify(rows))
    const stats=a=>a.sort((x,y)=>x-y).filter((_,i)=>i===Math.ceil(a.length/2)-1||i===a.length-1)
      .map(x=>+x.toFixed(1))
    console.log(JSON.stringify({addedRttMs:2*delay,taps:rows.length,beforeConfirmation:local.length,
      poseMedianMaxMs:stats(local.map(t=>t.pose)),confirmedMedianMaxMs:stats(rows.map(t=>t.confirm))}))
    assert.equal(await page.locator('[data-preparing]').count(),0)
  }
  assert.ok(workers.some(w=>w.includes('world-worker-')),String(workers))
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  stop()
  http.close()
  rmSync(dataDir,{recursive:true,force:true})
}
