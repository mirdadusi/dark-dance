import { patina } from './patina.js'

// The sky and its reflection share this projection. Intersect the view ray
// with a curved cloud deck so the horizon doesn't stretch to infinity.
// The two wind speeds shear the billows without moving the stars.
export const cloudGLSL = `
uniform vec2 drift[7];
vec2 cloudPlane(vec3 ray) {
  float h=max(0.,ray.y);
  return ray.xz*(.52/(h+sqrt(h*h+.026)));
}
float cloudField(vec2 plane) {
  vec2 p=plane*.413;
  vec2 a=texture2D(cloudNoise,p+drift[0]).rg;
  vec2 q=mat2(1.71,1.03,-1.03,1.71)*p+.077*(a-.5);
  vec2 b=texture2D(cloudNoise,q+drift[1]).rg;
  vec2 c=texture2D(cloudNoise,q*2.85+.052*(b-.5)+drift[2]).rg;
  vec2 detail=texture2D(cloudNoise,q*8.01+.097*(c-.5)+drift[3]).rg;
  return dot(a,vec2(.422,.068))+dot(b,vec2(.247,.042))+dot(c,vec2(.128,.032))+dot(detail,vec2(.043,.018));
}
float cloudMass(vec3 ray) {
  float h=clamp(ray.y,0.,1.);
  float density=cloudField(cloudPlane(ray)) + .158*front.x+.032*(1.-h);
  return smoothstep(.456,.602,density);
}
`

// Resolve the wind translation of each layer in double precision before
// sending it to the GPU. Wrapping the original clock would cause a jump
// because rotations and non-integer frequencies change the repeat period.
export function windOffsets(offsets, wx) {
  const wy = wx * 0.34
  const q = -1.71 * wx + 1.03 * wy + 0.46 * wx
  const r = -1.03 * wx - 1.71 * wy + 0.46 * wy
  offsets[0] = -wx % 1
  offsets[1] = -wy % 1
  offsets[2] = q % 1
  offsets[3] = r % 1
  offsets[4] = (2.85 * q - 0.81 * wx) % 1
  offsets[5] = (2.85 * r - 0.81 * wy) % 1
  offsets[6] = (8.01 * q + wx) % 1
  offsets[7] = (8.01 * r + wy) % 1
  // Small-scale turbulence and high cirrus in the visible sky.
  offsets[8] = (-4.3 * wx) % 1
  offsets[9] = (-1.42 * wx) % 1
  offsets[10] = (-13.9 * wx) % 1
  offsets[11] = (-4.7 * wx) % 1
  offsets[12] = (-0.48 * wx) % 1
  offsets[13] = (-0.37 * wx) % 1
}

// A single filtered sample at the light direction on the CPU avoids a
// GPU readback. DataTexture uses repeating, bilinear, half-texel coordinates.
function texel(x, y, c) {
  const { data } = patina().image
  const u = x * 256 - 0.5,
    v = y * 256 - 0.5
  const i = Math.floor(u),
    j = Math.floor(v)
  const a = u - i,
    b = v - j
  const ix = (i & 255) * 4 + c,
    jx = ((i + 1) & 255) * 4 + c
  const row = (j & 255) * 1024,
    next = ((j + 1) & 255) * 1024
  return (
    ((data[row + ix] * (1 - a) + data[row + jx] * a) * (1 - b) +
      (data[next + ix] * (1 - a) + data[next + jx] * a) * b) /
    255
  )
}

export function cloudAlong(x, y, z, drift, cover) {
  const h = Math.max(0, y)
  const projection = 0.52 / (h + Math.sqrt(h * h + 0.026))
  const wx = drift,
    wy = 0.34 * wx
  const u = x * projection * 0.413 - wx,
    v = z * projection * 0.413 - wy
  const a = texel(u, v, 0),
    b = texel(u, v, 1)
  const q = 1.71 * u - 1.03 * v + 0.077 * (a - 0.5) + wx * 0.46
  const r = 1.03 * u + 1.71 * v + 0.077 * (b - 0.5) + wy * 0.46
  const c = texel(q, r, 0),
    d = texel(q, r, 1)
  const s = q * 2.85 + 0.052 * (c - 0.5) - wx * 0.81
  const t = r * 2.85 + 0.052 * (d - 0.5) - wy * 0.81
  const e = texel(s, t, 0),
    f2 = texel(s, t, 1)
  const dx = q * 8.01 + 0.097 * (e - 0.5) + wx,
    dy = r * 8.01 + 0.097 * (f2 - 0.5) + wy
  const density =
    0.422 * a +
    0.068 * b +
    0.247 * c +
    0.042 * d +
    0.128 * e +
    0.032 * f2 +
    0.043 * texel(dx, dy, 0) +
    0.018 * texel(dx, dy, 1) +
    0.158 * cover +
    0.032 * (1 - h)
  const f = Math.min(1, Math.max(0, (density - 0.456) / (0.602 - 0.456)))
  return f * f * (3 - 2 * f)
}
