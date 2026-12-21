const { PI, sin, cos } = Math

// Keep the masonry cutaway and batches, with a separate material only for
// the ice faces. Frost veins cross neighbouring facets in world space.
export function glaze(group) {
  const mesh = group.getObjectByName('plaster')
  const cutout = mesh.material.onBeforeCompile
  const ice = mesh.material.clone()
  ice.map = null
  ice.roughness = 0.21
  ice.normalScale.set(0.27, 0.27)
  ice.customProgramCacheKey = () => 'norrveil-glacial-ice'
  ice.onBeforeCompile = (s) => {
    cutout(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec2 stria=texture2D(patina,(place.xz+place.y*vec2(.132,-.068))*vec2(.73,.56)).rg;
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.1);
      float vein=1.-smoothstep(.0,.021,abs(patinaRGB.x+.085*stria.y-.51));
      float layer=smoothstep(.04,.33,stria.x-.48+.21*stria.y);
      outgoingLight+=vec3(.11,.47,.73)*(.41*edge+.41*vein+.17*layer);
      outgoingLight+=vColor.rgb*(.18+.48*stria.y);
      #include <opaque_fragment>`,
    )
  }
  mesh.material = ice
}
export function shard(b, x, y, z, r, h, angle, random) {
  const top = [x + 0.21 * h * sin(angle), y + h, z + 0.21 * h * cos(angle)]
  const ring = (i) => [
    x + r * sin(angle + (i * PI) / 3),
    y + h * (0.38 + 0.15 * cos((i * PI) / 3)),
    z + r * cos(angle + (i * PI) / 3),
  ]
  for (let i = 0; i < 6; i++) {
    const a = ring(i),
      c = ring(i + 1)
    b.face('plaster', random() > 0.46 ? 0xbffaff : 0x70dbfe, [a, c, top])
    b.face('plaster', random() > 0.46 ? 0x3e97d4 : 0x43c1da, [
      a,
      [a[0], y - 0.6, a[2]],
      [c[0], y - 0.6, c[2]],
      c,
    ])
  }
}
