// Run only in a disposable copy of the test runtime on the target Linux host.
// The generator lives on another machine. Caddy, the game and the forwarding
// socket all bind loopback. Nothing listens on the public network.
import { fork, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer, connect } from 'node:net'
import { createInterface } from 'node:readline'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { partyStore } from '../src/server/party-store.js'

async function serve() {
  const dir = mkdtempSync(join(tmpdir(), 'velthrain-split-'))
  const child = fork(new URL('./realm-capacity.mjs', import.meta.url), ['--server', dir, '--tls', '--soak'])
  const exited = once(child, 'exit')
  let seats = 0, port
  // Each test socket originates at a distinct loopback address, just as
  // in the single-host fixture. Keep all normal admission limits enabled.
  const forward = createServer(socket => {
    const i = seats++
    if (i > 1000) return socket.destroy()
    const upstream = connect({port, host:'127.0.0.1',
      localAddress:'127.10.'+Math.floor(i/250)+'.'+(1+i%250)})
    for (const [a,b] of [[socket,upstream],[upstream,socket]]) {
      a.on('error', () => a.destroy())
      a.on('close', () => b.destroy())
      a.pipe(b)
    }
  })
  const commands = createInterface({input:process.stdin})
  const stop = () => { if (child.connected) child.disconnect() }
  commands.once('close', stop)
  process.once('SIGTERM', stop)
  try {
    const [{host,ca}] = await Promise.race([once(child,'message'),exited.then(()=>[{}])])
    if (!host) throw Error('Fixture failed to start')
    port = Number(host.split(':')[1])
    forward.listen(0,'127.0.0.1')
    await once(forward,'listening')
    console.log(JSON.stringify({host,ca,forward:forward.address().port}))
    for await (const op of commands) {
      if (!['start','sample','save'].includes(op)) throw Error('Unknown fixture command')
      const pending = once(child,'message')
      child.send(op)
      const [report] = await pending
      if (op === 'save') {
        const [code] = await exited
        if (code !== 0) throw Error('Isolated server did not exit cleanly')
        // The generator compares these synthetic IDs on its private control
        // channel and discards them before emitting the aggregate result.
        const { accounts } = partyStore(dir).realm()
        report.loadedIds = Array.from(accounts.values(), entry => entry.hero.id)
      }
      console.log(JSON.stringify(report))
      if (op === 'save') break
    }
  } finally {
    forward.close()
    commands.close()
    process.stdin.destroy()
    stop()
    await exited
    rmSync(dir,{recursive:true,force:true})
  }
}

async function generatorLink() {
  if (process.env.VELTHRAIN_BENCH_NO_COST !== '1')
    throw Error('Verify zero additional cost for compute, storage and traffic before using the independent generator')
  const { VELTHRAIN_BENCH_HOST:host, VELTHRAIN_BENCH_DIR:dir, VELTHRAIN_BENCH_KEY:key, VELTHRAIN_REALM_SIZE:size } = process.env
  if (!/^[\w][\w.@-]*$/.test(host || '') || !/^\/tmp\/velthrain-test\.[A-Za-z0-9]+$/.test(dir || '') ||
    !/^\d{1,4}$/.test(size || '')) throw Error('Expected an isolated benchmark directory and capacity')
  const args = ['-T', '-o','StrictHostKeyChecking=yes','-o','BatchMode=yes','-o','ConnectTimeout=10',
    '-o','ExitOnForwardFailure=yes', ...(key ? ['-i',key,'-o','IdentitiesOnly=yes'] : []), host,
    'cd '+dir+' && ulimit -n 8192 && export TMPDIR=$PWD VELTHRAIN_REALM_SIZE='+size+
      ' && exec nice -n 10 timeout 900 node tests/independent-server.mjs --fixture']
  // A single multiplexed connection carries the command stream and all TLS
  // channels. The local port must match Caddy's origin for normal validation.
  const control = process.argv[2] + '/control'
  args.unshift('-M','-S',control)
  const remote = spawn('ssh',args,{stdio:['pipe','pipe','inherit']})
  const finished = once(remote,'exit')
  process.on('disconnect',()=>remote.stdin.end())
  process.on('message',op=>remote.stdin.write(op+'\n'))
  try {
    for await (const line of createInterface({input:remote.stdout})) {
      const row = JSON.parse(line)
      if (row.forward) {
        if (!/^127\.0\.0\.1:\d+$/.test(row.host) || !Number.isInteger(row.forward)) throw Error('Invalid loopback endpoint')
        const tunnel = spawn('ssh',['-S',control,'-O','forward','-L',row.host+':127.0.0.1:'+row.forward,host],{stdio:'inherit'})
        const [code] = await once(tunnel,'exit')
        if (code !== 0) throw Error('Private forwarding failed')
      }
      if (process.connected) process.send(row)
    }
    const [exit] = await finished
    if (exit !== 0) throw Error('SSH fixture stopped')
  } finally {
    remote.stdin.end()
    if (process.connected) process.disconnect()
  }
}
if (process.argv[2] === '--fixture') await serve()
else await generatorLink()
