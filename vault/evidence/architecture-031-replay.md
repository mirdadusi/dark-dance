---
type: note
project: '[[vault/projects/velthrain]]'
area: Engineering
status: active
---

# Reproduce the 0.31 architecture review

[Read the findings](../guide/review-031.md) and [compare the measured runs](architecture-031.json). Use the game root, installed dependencies, Python 3 and the versions recorded in the measurements. The browser probes expect the built site matching the audited revision. Use the existing [storage procedure](../../AGENTS.md) before rebuilding. Run one profiling process at a time. Never direct a generator at a public realm. The socket fixtures create disposable local worlds. A baseline Git checkout alone omits the tablet changes included in the audited working tree.

## Basic checks and fingerprints

```sh
node --version
npm test
npm run guide:check
npm run check:vault
shasum -a 256 dist/assets/index-DnSovcCx.js
```
The graph digest covers each source path in sorted order, a zero byte, its raw content and another zero byte. It omits generated files and test fixtures.

```sh
node --input-type=module <<'JS'
import {sourceGraph,runtimeAudit,reachable} from './tools/code-atlas.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const graph = sourceGraph(), audit = runtimeAudit(graph)
const digest = createHash('sha256')
const entries = [...graph].filter(([f])=>f.startsWith('src/'))
for (const [f] of entries) digest.update(f+'\0').update(readFileSync(f)).update('\0')
console.log(audit,digest.digest('hex'))
console.table(entries.sort((a,b)=>b[1].deps.size-a[1].deps.size)
  .slice(0,7).map(([name,v])=>({name,lines:v.lines,imports:v.deps.size})))
JS
```

## Movement and adaptive quality

The first probe calls production functions directly. Times are in thirds of a millisecond to avoid rounding a 30 Hz sample onto the wrong side of a 20 Hz tick. The keyboard sample at 33.3 ms and button action at 35 ms both arrive before the first tick. Each tuple contains tick time in ms, horizontal input and action.

```sh
node --input-type=module <<'JS'
import {controlChannel} from './src/net/control-channel.js'
import {acceptInput,inputForStep} from './src/server/realm-input.js'
for (const kind of ['held','touch','keyboard']) {
  const ch=controlChannel(), peer={input:{},actions:[]}, ticks=[]
  for (let t=0;t<=600;t++) {
    if (t%100===0 && t<=500) {
      const sample={x:1,z:0,cast:-1,action:kind==='keyboard'&&t===100?'ultimate':undefined}
      if(ch(sample,t/3)) acceptInput(peer,sample,t/3)
    }
    if(t===105 && kind==='touch') acceptInput(peer,{action:'ultimate'},t/3)
    if(t>0 && t%150===0) {
      const {x,action}=inputForStep(peer,t/3)
      ticks.push([t/3,x,action??null])
    }
  }
  console.log(JSON.stringify({kind,ticks}))
}
JS
```

The next probe uses seconds. The counter resets before each replay. The three preconditioning frames are excluded from elapsed time. The `changes` field records the frame number, elapsed time, new level and effective FPS through that point.

```sh
node --input-type=module <<'JS'
import { adaptiveGraphics } from './src/client/mobile-runtime.js'
for (const [quality,pre] of [[1,0],[1,3],[.75,0]] ) for (const stall of [.25, .251, .8]) {
  const g = adaptiveGraphics()
  let q = g.reset(quality), elapsed = 0
  for (let i=0; i<pre; i++) q = g.sample(.3) ?? q
  const initial = q, changes = []
  for (let i=1; i<=1800; i++) {
    const dt = i%15 ? 1/60 : stall
    elapsed += dt
    const next = g.sample(dt)
    if (next !== undefined) changes.push({i, elapsed, next, fps: i/elapsed})
    q = next ?? q
  }
  console.log(JSON.stringify({quality,pre,stall,initial,fps:1800/elapsed, final:q,changes}))
}
JS
```

## Combat, route and roster

```sh
for n in 200 1000; do
  for mode in travel crowd held; do node tests/combat-profile.mjs "$n" 20 "$mode"; done
done
node tests/roster-scale.mjs
```

The route probe uses the first castle and three [rift entrances](../../src/expeditions/rifts/rift-sites.js). Each route has five warm-ups and 30 timed calls. Times are milliseconds. p50 and p95 use nearest rank.

```sh
node --input-type=module <<'JS'
import { pathTo } from './src/world/paths.js'
import { CASTLES, entrance, WAYPOINTS } from './src/world/places.js'
import { riftSites } from './src/expeditions/rifts/rift-sites.js'
const pt = (x,z) => ({x: CASTLES[0].cx+x,z})
const cases = [
  ['wing', pt(25,0), pt(26,-30), 0.6],
  ['escape', pt(27,-70), entrance(0), 0.6],
  ...riftSites.map(site => ['rift'+site.waypoint,WAYPOINTS[site.waypoint],site,2.95])
]
for (const [name, a, b, r] of cases) {
  const ms=[]
  let length
  for (let i=0;i<35;i++) {
    const start=performance.now()
    const route=pathTo(a,b,r)
    const duration=performance.now()-start
    if (!route?.length) throw Error(name)
    length = route.length
    if (i>=5) ms.push(duration)
  }
  ms.sort((a,b)=>a-b)
  console.log(JSON.stringify({name,points:length,n:ms.length,p50:ms[14],p95:ms[28],max:ms[29]}))
}
JS
```

### Compare the grids with the scan fallback

The Node 26 module hook changes the three decisions that select the spatial grids only in this test process. No checkout files change. One switch also disables the dependent projectile lookup for mages. Each pair prints the profile and a digest of the final serialized world. Compare hashes within a workload. A change to the production source can invalidate the guarded replacements.

```sh
for mode in travel crowd; do
  for grid in on off off on on off; do
    GRID="$grid" node --input-type=module - 1000 20 "$mode" <<'JS'
import { registerHooks } from 'node:module'
import { strict as assert } from 'node:assert'
const grid = process.env.GRID
assert.ok(['on','off'].includes(grid))
registerHooks({
  load(url, context, next) {
    const result = next(url,context)
    let src
    if (url.endsWith('/src/core/sim.js') && grid === 'off') {
      src = String(result.source)
      for (const test of ['players.length > 64 ? stationaryTargets', 'exposed.length > 64 ? mageNeighborhood', 'w.bolts.length > 64 ? stationaryTargets']) {
        assert.equal(src.split(test).length,2)
        src = src.replace(test,'false ? '+test.split(' ? ')[1])
      }
    } else if (url.endsWith('/tests/combat-profile.mjs')) {
      src = String(result.source) + `
        import {createHash} from 'node:crypto'
        console.log(createHash('sha256').update(JSON.stringify(w)).digest('hex'))
      `
    } else return result
    return {...result,source:src}
  }
})
await import('./tests/combat-profile.mjs')
JS
  done
done
```

## Serialization and delivery

The `village` row in the data uses destination 0 for everyone. The combat replay's separate `crowd` workload uses destination 1. The projection benchmark estimates Mbps from character counts. The WebSocket harness counts received application bytes. Neither measures ISP billing or transport headers.

```sh
for format in plain compact compact plain plain compact; do
  if [ "$format" = plain ]; then node tests/replica-profile.mjs --plain
  else node tests/replica-profile.mjs
  fi
done
for i in 1 2 3; do
  sed -e "s|from '../src/|from './src/|g" -e 's/i % 12/i % 1/' tests/replica-profile.mjs | node --input-type=module
done
for n in 200 1000; do
  VELTHRAIN_REALM_SIZE="$n" node tests/realm-capacity.mjs "$n" 60 30 --play
done
```
For comparison, this command reads the older encrypted host measurements. Its expected exit status is 1 because that survey missed its objective.

```sh
node tools/capacity-report.mjs vault/evidence/drowned-horizon.jsonl
```

The four-player probe runs both encoders on exactly the same world, alternates the order, includes all four recipients for server time and parses the first recipient for client time. It checks the receiving hero's HP and world time. The formats intentionally expose different subsets of the world. Run three times. The numbers are local CPU times and precompression UTF-8 bytes.

```sh
node --input-type=module <<'JS'
import {createWorld,join,step} from './src/core/sim.js'
import {partyFrames} from './src/net/hero-snapshot.js'
import {realmBroadcast} from './src/server/realm-stream.js'
import {decodeEffects} from './src/net/packed.js'
import {readState} from './src/net/stream.js'
import assert from 'node:assert/strict'
const world=createWorld(), room={world,byId:new Map(),members:[]}
world.lootSeed=123
world.publicRealm=true
const inputs={}
for(let i=0;i<4;i++){
  const id='p'+(1000000000000000+i)
  join(world,id,'Guest'+i)
  room.byId.set(id,{profile:{friends:[]}})
  room.members.push({id,packed:true})
}
const results={}, prior={}
for(let i=0;i<240;i++){
  for (const [k,p] of room.members.entries())
    inputs[p.id]={x:Math.cos(i/20+k),z:Math.sin(i/20+k),auto:true,cast:(i+k)%10===0?0:-1}
  const events=step(world,inputs,.05)
  for(const key of i%2?['private','public']:['public','private']){
    const start=performance.now()
    const emit=key==='private'?partyFrames(world,events):realmBroadcast(room,events)
    const packets=room.members.map(p=>emit(key==='private'?p.id:p))
    const emitMs=performance.now()-start
    const id=room.members[0].id, buf=Buffer.from(packets[0])
    const receive=performance.now()
    const m=JSON.parse(buf.toString())
    decodeEffects(m)
    const view=prior[key]=readState(prior[key],m,id)
    const readMs=performance.now()-receive
    assert.equal(view.players[id].hp,world.players[id].hp)
    assert.equal(view.time,world.time)
    if(i>=40) (results[key]??=[]).push([buf.length,emitMs,readMs])
  }
}
for(const [mode,rows] of Object.entries(results)) {
  const values=[0,1,2].map(j=>{
    const a=rows.map(r=>r[j]).sort((a,b)=>a-b)
    return {mean:a.reduce((x,y)=>x+y)/a.length,p95:a[189]}
  })
  console.log(JSON.stringify({mode,bytes:values[0],encode4ms:values[1],decode1ms:values[2]}))
}
JS
```

## Response to a cast

Both probes below instrument temporary copies of existing test harnesses. They use the original game modules and existing Node installation. The measurements contain no account names, passwords or message payloads. The shell removes only its private temporary script. Edited harnesses should be reviewed against the relevant [capacity](../../tests/realm-capacity.mjs) and [browser](../../tests/frame-profile.mjs) code if those fixtures change.

### Socket to decoded confirmation

The capacity fixture generates staggered Arc Bolt casts. Correlation is by sender with one outstanding cast per player. Treat overlapping casts or unmatched confirmations as an invalid experiment. The probe counts accepted responses within the timing window and reports nearest-rank percentiles. Taps without an observed reply before the cutoff remain outside the statistics. This is a short test of the delivery boundary, separate from release qualification.

```sh
(
  set -e
  dir=$(mktemp -d)
  trap 'rm -f "$dir/lag.mjs"; rmdir "$dir"' EXIT
  python3 - "$dir/lag.mjs" <<'PY'
from pathlib import Path
src=Path('tests/realm-capacity.mjs').resolve()
s=src.read_text().replace("from '../src/", "from '"+str(src.parents[1])+"/src/").replace("from 'ws'", "from '"+str(src.parents[1])+"/node_modules/ws/wrapper.mjs'")
s=s.replace("const delays = []", """const delays = []
  const measures=[]
  let sent=0, overlap=0, unmatched=0""")
s=s.replace('c.frames++',"""c.frames++
              for (const e of m.events) if (e.id===c.id && e.type==='cast') {
                if(c.tap===undefined) unmatched++
                else { measures.push(now-c.tap); c.tap=undefined }
              }""")
s=s.replace('packets++',"""packets++
          if(input.cast===0) {
            if(c.tap!==undefined) overlap++
            sent++
            c.tap=performance.now()
          }""")
s=s.replace('results.push(result)',"""measures.sort((a,b)=>a-b)
      const q=p=>+measures[Math.ceil(p*measures.length)-1]?.toFixed(2)
      console.log(JSON.stringify({count,sent,matched:measures.length,overlap,unmatched,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}))
      results.push(result)""")
import sys
Path(sys.argv[1]).write_text(s)
PY
  for n in 128 129; do
    VELTHRAIN_REALM_SIZE="$n" node "$dir/lag.mjs" "$n" 20 30 --play
  done
)
```

### Browser touch and rendering

The fixed-quality movement phase in the [frame profiler](../../tests/frame-profile.mjs) uses keyboard control with a touch viewport. In the JSON, the three values in `frameMs`, `calls`, `triangles` and `speed` are median, p95 and maximum. The profiler measures animation callbacks and submitted draws. It has no direct GPU timer.

```sh
for q in 0.75 1 1 0.75 0.75 1; do
  FIXED_QUALITY="$q" node tests/frame-profile.mjs landscape
done
```

The touch test instead uses the default layout and the first spell's actual button. Time starts at the pointer-down listener. The three times in ms are the first send call, receipt of the player's own cast confirmation after any injected delay, and the next animation callback. The instrumentation adds a JSON parse and timer overhead. Browser timers approximate a constant delay on each leg. Run without then with added delay in the same session. Use the average of the middle two values as the median and the 31st of 32 sorted durations for p95. The test stops if a tap goes unconfirmed.

```sh
(
  set -e
  dir=$(mktemp -d)
  trap 'rm -f "$dir/tab.mjs"; rmdir "$dir"' EXIT
  python3 - "$dir/tab.mjs" <<'PY'
from pathlib import Path
import sys
s=Path('tests/frame-profile.mjs').read_text().replace("from 'playwright'", "from '"+str(Path.cwd())+"/node_modules/playwright/index.mjs'")
s=s[:s.index('  await page.goto')] + """
  await page.addInitScript(()=>{
    window.taps=[]
    window.waitMs=0
    const Real=window.WebSocket
    let id
    window.addEventListener('pointerdown', e=>{
      if(e.target.closest('#actions .skill')) taps.push({delay:waitMs,start:performance.now()})
    },true)
    window.WebSocket=class extends Real{
      send(data){
        const m=JSON.parse(data)
        if(m.type==='input'&&m.cast===0&&taps.length){
          const tap=taps.at(-1)
          tap.send??=performance.now()-tap.start
        }
        if(!waitMs) return super.send(data)
        setTimeout(()=>super.send(data),waitMs)
      }
      set onmessage(handler) {
        super.onmessage=(event)=>{
          const receive=()=>{
            const m=JSON.parse(event.data)
            if(m.type==='welcome')id=m.id
            const tap=taps.at(-1)
            const isCast=tap && tap.send!==undefined && tap.recv===undefined && m.type==='state' &&
              m.events.some(e=>(e[0]===1&&e[1]===id)||(e.type==='cast'&&e.id===id))
            if(isCast)tap.recv=performance.now()-tap.start
            handler.call(this,event)
            if(isCast)requestAnimationFrame(()=>tap.raf=performance.now()-tap.start)
          }
          if(!waitMs)return receive()
          setTimeout(receive,waitMs)
        }
      }
    }
  })
""" +s[s.index('  await page.goto'):s.index("  const report = async")] + """
  await page.waitForTimeout(5000)
  const b=await page.locator('#actions .skill').first().boundingBox()
  for (const delay of [0,40]){
    await page.evaluate(n=>window.waitMs=n,delay)
    await page.waitForTimeout(350)
    for(let i=0;i<32;i++){
      await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
      await page.waitForTimeout(540+(i*47)%120)
    }
    const rows=await page.evaluate(n=>taps.filter(t=>t.delay===n),delay)
    console.log(JSON.stringify({delay,rows}))
    assert.equal(rows.length,32)
    assert.ok(rows.every(t=>t.raf>0))
  }
""" + s[s.index('  assert.deepEqual(errors, []'):]
Path(sys.argv[1]).write_text(s)
PY
  FIXED_QUALITY=0.75 node "$dir/tab.mjs" landscape
)
```
