// The server holds the lord for four seconds. Return to the player's own
// orbit before the first telegraph. Never change aim rotation or simulation.
const smooth = (x) => {
  const q = Math.max(0, Math.min(1, x))
  return q * q * (3 - 2 * q)
}
const blend = (a, b, t) => a + (b - a) * t
export function directBoss(pose, boss, ground, aspect) {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const t = 4 - boss.intro
  const mix = smooth(t / 0.8) * smooth((boss.intro - 0.2) / 0.95)
  const angle = 0.58 - 0.245 * t
  const radius = (8.6 - 0.42 * t) * Math.max(1, Math.min(1.38, 0.8 / aspect))
  pose.eyeX = blend(pose.eyeX, boss.x + radius * Math.sin(angle), mix)
  pose.eyeZ = blend(pose.eyeZ, boss.z + radius * Math.cos(angle), mix)
  pose.eyeY = blend(pose.eyeY, ground + 1.24 + 0.32 * t, mix)
  pose.fx = blend(pose.fx, boss.x, mix)
  pose.fz = blend(pose.fz, boss.z, mix)
  pose.fy = blend(pose.fy, ground + 2.01, mix)
}
export function titleCard(ctx, f, boss, w, h) {
  const alpha = smooth((3.72 - boss.intro) / 0.48) * smooth((boss.intro - 0.21) / 0.65)
  if (!alpha) return
  ctx.save()
  ctx.globalAlpha = alpha
  const y = h * 0.786,
    size = Math.min(34, h * 0.052, w * 0.054)
  ctx.fillStyle = '#020206'
  ctx.fillRect(0, 0, w, h * 0.071)
  ctx.fillRect(0, h * 0.929, w, h * 0.072)
  const band = ctx.createLinearGradient(0, y - size * 1.6, 0, y + size * 2)
  band.addColorStop(0, '#00000000')
  band.addColorStop(0.45, '#05040ad9')
  band.addColorStop(1, '#00000000')
  ctx.fillStyle = band
  ctx.fillRect(0, y - size * 1.6, w, size * 3.6)
  ctx.fillStyle = f.color
  ctx.fillRect(w * 0.35, y - size * 1.1, w * 0.3, 1)
  ctx.textAlign = 'center'
  ctx.font = '600 ' + size + 'px "Cinzel Variable", Cinzel, Georgia, serif'
  ctx.shadowColor = '#030509'
  ctx.shadowBlur = 6
  ctx.fillStyle = '#ffedcd'
  ctx.fillText(f.boss, w / 2, y, w * 0.78)
  ctx.font = 'italic ' + Math.max(13, size * 0.72) + 'px Georgia, serif'
  ctx.fillStyle = '#fff9ea'
  ctx.fillText('“' + f.line + '”', w / 2, y + size * 0.99, w * 0.8)
  ctx.restore()
}
