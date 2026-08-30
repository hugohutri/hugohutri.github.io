precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uMouse;   // -1..1, smoothed
uniform float uScroll;  // 0..1 through the hero
uniform float uQuality; // 1.0 full, 0.6 reduced

/* -------------------------------------------------------------------------
   A signed-distance-field raymarcher.

   Same maths as the C++ ray tracer I wrote in 2019 — surface intersection,
   Phong-ish shading, one reflection bounce, soft shadows — except here the
   intersection is found by marching a distance field instead of solving a
   quadratic, and your GPU does it 60 times a second.
   ---------------------------------------------------------------------- */

#define MAX_DIST 40.0
#define SURF     0.0016

const vec3 C_FLARE  = vec3(1.000, 0.231, 0.122);
const vec3 C_JADE   = vec3(0.169, 0.851, 0.486);
const vec3 C_AMBER  = vec3(1.000, 0.788, 0.235);
const vec3 C_COBALT = vec3(0.302, 0.420, 1.000);
const vec3 C_BONE   = vec3(0.949, 0.937, 0.914);

/* ---- distance ops ------------------------------------------------------ */

// smooth union that carries albedo across the blend
vec4 opU(vec4 a, vec4 b, float k) {
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  float d = mix(b.x, a.x, h) - k * h * (1.0 - h);
  return vec4(d, mix(b.yzw, a.yzw, h));
}

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

/* ---- the scene --------------------------------------------------------- */

vec4 cluster(vec3 p) {
  float t = uTime * 0.19;

  // the whole cluster turns slowly on its own axis
  p.xz *= rot(t * 0.6);
  p.xy *= rot(sin(t * 0.4) * 0.16);

  vec4 res = vec4(1e5, 0.0, 0.0, 0.0);

  res = opU(res, vec4(length(p - vec3(sin(t * 1.7) * 0.55, cos(t * 1.3) * 0.34, 0.0)) - 1.02, C_FLARE), 0.72);
  res = opU(res, vec4(length(p - vec3(1.62 + sin(t * 0.9) * 0.2, -0.42, 0.72)) - 0.62, C_JADE), 0.72);
  res = opU(res, vec4(length(p - vec3(-1.48, 0.58 + sin(t * 1.1) * 0.28, -0.5)) - 0.52, C_AMBER), 0.66);
  res = opU(res, vec4(length(p - vec3(0.42, 1.25 + cos(t * 1.6) * 0.22, -1.15)) - 0.38, C_COBALT), 0.55);
  res = opU(res, vec4(length(p - vec3(-0.72, -1.02, 1.05 + sin(t * 2.1) * 0.3)) - 0.44, C_BONE), 0.6);
  res = opU(res, vec4(length(p - vec3(1.05, 0.95, -0.9)) - 0.26, C_FLARE), 0.4);

  // one satellite that stays crisp and detached — the highlight catcher
  float sat = length(p - vec3(sin(t * 2.3) * 2.5, cos(t * 1.9) * 1.5, cos(t * 2.3) * 2.5)) - 0.2;
  res = res.x < sat ? res : vec4(sat, C_BONE);

  return res;
}

vec4 map(vec3 p) {
  vec4 c = cluster(p);
  float ground = p.y + 1.85;
  return ground < c.x ? vec4(ground, vec3(0.028, 0.028, 0.034)) : c;
}

vec3 normalAt(vec3 p) {
  // tetrahedron sampling — 4 taps instead of 6
  vec2 e = vec2(1.0, -1.0) * 0.0012;
  return normalize(
    e.xyy * map(p + e.xyy).x +
    e.yyx * map(p + e.yyx).x +
    e.yxy * map(p + e.yxy).x +
    e.xxx * map(p + e.xxx).x
  );
}

vec4 march(vec3 ro, vec3 rd, int steps) {
  float d = 0.0;
  vec3 albedo = vec3(0.0);
  for (int i = 0; i < 72; i++) {
    if (i >= steps) break;
    vec3 p = ro + rd * d;
    vec4 h = map(p);
    albedo = h.yzw;
    if (h.x < SURF * (1.0 + d * 0.6) || d > MAX_DIST) break;
    d += h.x * 0.86;
  }
  return vec4(d, albedo);
}

float softShadow(vec3 ro, vec3 rd, float k) {
  float res = 1.0;
  float t = 0.06;
  for (int i = 0; i < 18; i++) {
    float h = map(ro + rd * t).x;
    res = min(res, k * h / t);
    t += clamp(h, 0.04, 0.5);
    if (res < 0.004 || t > 12.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float ao(vec3 p, vec3 n) {
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float hr = 0.025 + 0.15 * float(i);
    float dd = map(p + n * hr).x;
    occ += (hr - dd) * sca;
    sca *= 0.7;
  }
  return clamp(1.0 - 2.6 * occ, 0.0, 1.0);
}

/* ---- environment ------------------------------------------------------- */

vec3 sky(vec3 rd, vec3 keyDir) {
  float up = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 base = mix(vec3(0.008, 0.008, 0.012), vec3(0.030, 0.033, 0.048), pow(up, 1.6));
  // a soft key glow so reflections have something to catch
  float glow = pow(max(dot(rd, keyDir), 0.0), 22.0);
  base += C_BONE * glow * 0.55;
  float rim = pow(max(dot(rd, normalize(vec3(-0.8, 0.1, 0.55))), 0.0), 8.0);
  base += C_FLARE * rim * 0.06;
  return base;
}

/* ---- shading ----------------------------------------------------------- */

vec3 shade(vec3 p, vec3 n, vec3 rd, vec3 albedo, vec3 keyDir, bool full) {
  vec3 col = vec3(0.0);

  float occ = full ? ao(p, n) : 1.0;
  float sh  = full ? softShadow(p + n * 0.02, keyDir, 11.0) : 1.0;

  // key
  float ndl = clamp(dot(n, keyDir), 0.0, 1.0);
  col += albedo * ndl * sh * vec3(1.0, 0.96, 0.92) * 1.55;

  // specular
  vec3 h = normalize(keyDir - rd);
  float spec = pow(clamp(dot(n, h), 0.0, 1.0), 64.0);
  col += vec3(1.0) * spec * sh * 0.9;

  // rim / bounce from the flare side
  vec3 rimDir = normalize(vec3(-0.75, 0.15, 0.55));
  col += albedo * C_FLARE * clamp(dot(n, rimDir), 0.0, 1.0) * 0.28 * occ;

  // fresnel edge light — what makes them read as glass-hard spheres
  float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 4.0);
  col += mix(C_BONE, C_COBALT, 0.4) * fres * 0.34;

  // ambient
  col += albedo * vec3(0.06, 0.065, 0.09) * occ;

  return col;
}

/* ---- tonemap ----------------------------------------------------------- */

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float hash(vec2 v) {
  return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453);
}

/* ---- main -------------------------------------------------------------- */

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  // camera pulls back and drops as the hero scrolls away
  float dolly = uScroll * 3.4;
  vec3 ro = vec3(uMouse.x * 0.85, 0.28 + uMouse.y * 0.5, -5.1 - dolly);
  vec3 ta = vec3(0.0, -uScroll * 0.55, 0.0);

  vec3 fwd = normalize(ta - ro);
  vec3 rgt = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  vec3 up  = cross(fwd, rgt);
  vec3 rd  = normalize(uv.x * rgt + uv.y * up + 1.55 * fwd);

  // the key light tracks the pointer — moving the light reads better than
  // moving the camera, and it keeps the composition still
  vec3 keyDir = normalize(vec3(0.55 + uMouse.x * 0.55, 0.72 + uMouse.y * 0.35, -0.42));

  int steps = uQuality > 0.8 ? 72 : 44;
  vec4 hit = march(ro, rd, steps);
  float d = hit.x;

  vec3 col;
  if (d > MAX_DIST) {
    col = sky(rd, keyDir);
  } else {
    vec3 p = ro + rd * d;
    vec3 n = normalAt(p);
    col = shade(p, n, rd, hit.yzw, keyDir, true);

    // one reflection bounce
    vec3 refDir = reflect(rd, n);
    vec4 rhit = march(p + n * 0.03, refDir, uQuality > 0.8 ? 30 : 16);
    vec3 refCol;
    if (rhit.x > MAX_DIST) {
      refCol = sky(refDir, keyDir);
    } else {
      vec3 rp = p + n * 0.03 + refDir * rhit.x;
      refCol = shade(rp, normalAt(rp), refDir, rhit.yzw, keyDir, false);
    }
    float fres = 0.04 + 0.5 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 5.0);
    col = mix(col, refCol, fres);

    // distance fog into the void
    col = mix(col, vec3(0.006, 0.006, 0.009), 1.0 - exp(-0.018 * d * d));
  }

  // exposure + filmic curve
  col = aces(col * 1.12);

  // subtle cool lift in the shadows, warm in the highs
  col = mix(col, col * vec3(0.94, 0.97, 1.06), 0.5 - 0.5 * length(col));

  // vignette
  vec2 q = gl_FragCoord.xy / uRes;
  col *= 0.55 + 0.45 * pow(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.22);

  // dither — kills banding in the near-black falloff
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
