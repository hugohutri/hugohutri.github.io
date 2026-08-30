precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uMouse;   // -1..1, smoothed
uniform float uScroll;  // 0..1 through the hero
uniform float uQuality; // 1.0 full, 0.6 reduced

/* -------------------------------------------------------------------------
   A signed-distance-field raymarcher.

   Same maths as the C++ ray tracer I wrote in 2019 — surface intersection,
   reflection, refraction, soft shadows — except the intersection is found by
   marching a distance field instead of solving a quadratic, and your GPU does
   it every frame.

   The spheres are glass, not plastic. Each primary ray does four marches:
   the hit, a reflection bounce, a march *through* the interior to find the exit
   surface, and the refracted ray out the other side. Beer-Lambert absorption
   over the internal path length is what makes thin edges clear and thick
   centres go almost black.
   ---------------------------------------------------------------------- */

#define MAX_DIST 40.0
#define SURF     0.0016
#define IOR      1.47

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

// Blend radii are deliberately small: these should read as distinct spheres
// that happen to touch, the way the 2019 render did, not as one melted blob.
vec4 cluster(vec3 p) {
  float t = uTime * 0.17;

  p.xz *= rot(t * 0.55);
  p.xy *= rot(sin(t * 0.37) * 0.13);

  vec4 r = vec4(1e5, 0.0, 0.0, 0.0);

  r = opU(r, vec4(length(p - vec3(sin(t * 1.6) * 0.34, cos(t * 1.2) * 0.20, 0.0)) - 1.00, C_FLARE), 0.30);
  r = opU(r, vec4(length(p - vec3(1.54, -0.50 + sin(t * 0.9) * 0.16, 0.66)) - 0.58, C_JADE), 0.28);
  r = opU(r, vec4(length(p - vec3(-1.48, 0.62 + sin(t * 1.1) * 0.20, -0.44)) - 0.50, C_AMBER), 0.26);
  r = opU(r, vec4(length(p - vec3(0.48, 1.26 + cos(t * 1.5) * 0.16, -1.06)) - 0.36, C_COBALT), 0.22);
  r = opU(r, vec4(length(p - vec3(-0.88, -1.04, 1.02 + sin(t * 1.9) * 0.22)) - 0.42, C_BONE), 0.22);
  r = opU(r, vec4(length(p - vec3(1.08, 0.98, -0.88)) - 0.24, C_FLARE), 0.18);

  // one detached bead that stays crisp — the highlight catcher
  float sat = length(p - vec3(sin(t * 2.1) * 2.45, cos(t * 1.7) * 1.35, cos(t * 2.1) * 2.45)) - 0.18;
  r = r.x < sat ? r : vec4(sat, C_BONE);

  return r;
}

/* There is no floor. An early version had a reflective ground plane; once the
   studio lighting came up it turned into a mirror that blew out the bottom of
   the frame and refracted a hard horizon through every sphere. Spheres in a void
   is also what the 2019 render actually looked like. */
vec4 map(vec3 p) {
  return cluster(p);
}

vec3 normalCluster(vec3 p) {
  // tetrahedron sampling — 4 taps instead of 6
  vec2 e = vec2(1.0, -1.0) * 0.0022;
  return normalize(
    e.xyy * cluster(p + e.xyy).x +
    e.yyx * cluster(p + e.yyx).x +
    e.yxy * cluster(p + e.yxy).x +
    e.xxx * cluster(p + e.xxx).x
  );
}

vec4 march(vec3 ro, vec3 rd, int steps) {
  float d = 0.0;
  vec3 albedo = vec3(0.0);
  for (int i = 0; i < 80; i++) {
    if (i >= steps) break;
    vec4 h = map(ro + rd * d);
    albedo = h.yzw;
    if (h.x < SURF * (1.0 + d * 0.6) || d > MAX_DIST) break;
    d += h.x * 0.86;
  }
  return vec4(d, albedo);
}

// walks the *inside* of the glass to find where the ray leaves it
float marchInside(vec3 ro, vec3 rd) {
  float t = 0.015;
  for (int i = 0; i < 36; i++) {
    float d = -cluster(ro + rd * t).x;
    if (d < 0.0025 || t > 7.0) break;
    t += max(d, 0.012) * 0.9;
  }
  return t;
}

/* ---- studio environment ------------------------------------------------
   Not a point light. Three rectangular sources, the way a product shot is lit —
   because what stops a render looking like plastic is the *shape* of the
   highlight, and a Phong dot has no shape.
   ---------------------------------------------------------------------- */

vec3 keyDir() {
  return normalize(vec3(-0.52 + uMouse.x * 0.80, 0.60 + uMouse.y * 0.44, -0.58));
}

float softbox(vec3 rd, vec3 dir, vec2 halfSize, float soft) {
  vec3 f = normalize(dir);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), f));
  vec3 up = cross(f, rt);
  float z = dot(rd, f);
  if (z < 0.12) return 0.0;
  vec2 q = abs(vec2(dot(rd, rt), dot(rd, up)) / z);
  vec2 e = 1.0 - smoothstep(halfSize - soft, halfSize + soft, q);
  return e.x * e.y;
}

/* The lighting environment and the visible backdrop are two different things.
   Glass is only ever as interesting as what it has to show you, so `env` — what
   reflections and refractions sample — is a properly lit studio. `backdrop` —
   what the camera sees when a ray escapes — stays near-black, because the page
   behind the type has to stay black. Separating them is the only way to get
   luminous glass floating in a void. */
vec3 env(vec3 rd) {
  vec3 c = mix(
    vec3(0.010, 0.011, 0.018),
    vec3(0.046, 0.054, 0.082),
    smoothstep(-0.55, 0.95, rd.y)
  );

  // key: broad and warm, follows the pointer
  c += vec3(1.00, 0.96, 0.90) * softbox(rd, keyDir(), vec2(0.46, 0.32), 0.18) * 11.0;
  // rim: a narrow cold strip hard right — the long streak down each sphere
  c += vec3(0.56, 0.73, 1.00) * softbox(rd, normalize(vec3(0.95, 0.06, 0.32)), vec2(0.045, 0.72), 0.06) * 10.0;
  // a second, softer fill high left so the shadow side never dies
  c += vec3(0.72, 0.80, 1.00) * softbox(rd, normalize(vec3(-0.72, 0.52, 0.42)), vec2(0.40, 0.40), 0.36) * 1.5;
  // ember bounce from low left
  c += C_FLARE * softbox(rd, normalize(vec3(-0.58, -0.44, 0.70)), vec2(0.55, 0.26), 0.30) * 1.6;
  // Backlight. Glass is photographed with the light behind it — the light goes
  // *through* the subject. A softbox is wrong here: its straight edge cuts a
  // visible horizon across every sphere. A broad cosine lobe has no edge at all.
  // It exists only in `env`, never in `backdrop`, so the spheres light up from
  // within while the page behind them stays black.
  float back = pow(max(dot(rd, normalize(vec3(0.16, 0.14, 1.00))), 0.0), 5.0);
  c += vec3(1.00, 0.93, 0.86) * back * 2.6;

  // gentle vertical falloff so the studio still has a top and a bottom
  c *= 1.0 - 0.42 * smoothstep(0.1, -0.55, rd.y);
  return min(c, vec3(9.0));
}

// what the camera actually sees behind the cluster
vec3 backdrop(vec3 rd) {
  vec3 c = mix(
    vec3(0.0035, 0.0035, 0.0060),
    vec3(0.0190, 0.0215, 0.0320),
    smoothstep(-0.55, 0.95, rd.y)
  );
  // a faint bloom where the key would be, so it doesn't read as flat paper
  c += vec3(1.00, 0.96, 0.90) * softbox(rd, keyDir(), vec2(0.46, 0.32), 0.55) * 0.10;
  c *= 1.0 - 0.5 * smoothstep(0.1, -0.55, rd.y);
  return c;
}

float fresnel(float cosTheta, float f0) {
  return f0 + (1.0 - f0) * pow(1.0 - cosTheta, 5.0);
}

/* ---- shading ----------------------------------------------------------- */

// Cheap stand-in used for glass seen *through* other glass. One env lookup for
// the reflection, one for the body — no further marching, or this never ends.
vec3 shadeSecondary(vec3 p, vec3 n, vec3 rd, vec3 tint) {
  float c = clamp(dot(n, -rd), 0.0, 1.0);
  vec3 refl = env(reflect(rd, n));
  vec3 thru = refract(rd, n, 1.0 / IOR);
  vec3 body = tint * env(dot(thru, thru) > 0.0 ? thru : rd) * 2.0;
  return mix(body, refl, fresnel(c, 0.05));
}

vec3 shadeGlass(vec3 p, vec3 n, vec3 rd, vec3 tint, int steps, bool disperse) {
  float c = clamp(dot(n, -rd), 0.0, 1.0);
  float F = fresnel(c, 0.045);

  /* --- reflected ray ---------------------------------------------------- */
  vec3 rdir = reflect(rd, n);
  vec4 rh = march(p + n * 0.03, rdir, steps);
  vec3 refl;
  if (rh.x > MAX_DIST) {
    refl = env(rdir);
  } else {
    vec3 rp = p + n * 0.03 + rdir * rh.x;
    refl = shadeSecondary(rp, normalCluster(rp), rdir, rh.yzw);
  }

  /* --- through the glass ------------------------------------------------ */
  vec3 tdir = refract(rd, n, 1.0 / IOR);
  vec3 ip = p - n * 0.02;
  float thick = max(marchInside(ip, tdir), 0.03);

  vec3 xp = ip + tdir * thick;
  vec3 xn = -normalCluster(xp);            // faces the ray as it leaves
  vec3 odir = refract(tdir, xn, IOR);
  bool tir = dot(odir, odir) < 0.0001;
  if (tir) odir = reflect(tdir, xn);       // total internal reflection

  vec4 th = march(xp + odir * 0.03, odir, steps);
  vec3 trans;
  if (th.x > MAX_DIST) {
    trans = env(odir);
    if (disperse && !tir) {
      // dispersion for free: three exit angles, three env lookups, no marching
      vec3 oR = refract(tdir, xn, IOR * 0.982);
      vec3 oB = refract(tdir, xn, IOR * 1.018);
      trans.r = env(dot(oR, oR) > 0.0 ? oR : odir).r;
      trans.b = env(dot(oB, oB) > 0.0 ? oB : odir).b;
    }
  } else {
    vec3 tp = xp + odir * (0.03 + th.x);
    trans = shadeSecondary(tp, normalCluster(tp), odir, th.yzw);
  }

  // Beer-Lambert. This is the whole trick: absorption scales with how far the
  // ray travelled inside, so silhouette edges stay clear and bright while the
  // middle of a sphere saturates all the way down to near black.
  vec3 density = (1.0 - tint) * 0.94;
  trans = trans * 1.25 * exp(-density * thick * 1.5);

  // a whisper of thin-film on the grazing rim — not a soap bubble
  vec3 film = mix(
    vec3(1.0),
    0.62 + 0.38 * cos(6.28318 * (vec3(0.0, 0.33, 0.66) + c * 1.7)),
    0.2
  );

  return mix(trans, refl * film, F);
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
  vec3 ro = vec3(uMouse.x * 0.55, 0.30 + uMouse.y * 0.34, -5.55 - dolly);
  vec3 ta = vec3(0.0, -uScroll * 0.55, 0.0);

  vec3 fwd = normalize(ta - ro);
  vec3 rgt = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  vec3 up  = cross(fwd, rgt);
  vec3 rd  = normalize(uv.x * rgt + uv.y * up + 1.60 * fwd);

  bool hi = uQuality > 0.8;
  int prim = hi ? 78 : 46;
  int sec  = hi ? 28 : 14;

  vec4 hit = march(ro, rd, prim);

  vec3 col;
  if (hit.x > MAX_DIST) {
    col = backdrop(rd);
  } else {
    vec3 p = ro + rd * hit.x;
    col = shadeGlass(p, normalCluster(p), rd, hit.yzw, sec, hi);

    // distance fog into the void
    col = mix(col, vec3(0.0035, 0.0035, 0.0060), 1.0 - exp(-0.013 * hit.x * hit.x));
  }

  col = aces(col * 1.0);

  // vignette
  vec2 q = gl_FragCoord.xy / uRes;
  col *= 0.55 + 0.45 * pow(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.22);

  // dither — kills banding in the near-black falloff
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
