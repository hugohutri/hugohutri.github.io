import frag from "./scene.frag.glsl?raw";

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export interface Stats {
  fps: number;
  width: number;
  height: number;
  quality: number;
  steps: number;
}

export interface RendererHandle {
  setScroll(v: number): void;
  destroy(): void;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("shader alloc failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`shader compile failed: ${log}`);
  }
  return sh;
}

/**
 * Mounts the raymarcher on a canvas.
 *
 * Deliberately conservative: WebGL1, a single fullscreen triangle, one program.
 * Resolution scale drops automatically if the GPU can't keep up, and the loop
 * stops entirely when the canvas leaves the viewport or the tab is hidden.
 */
export function mountRenderer(
  canvas: HTMLCanvasElement,
  onStats?: (s: Stats) => void,
): RendererHandle {
  const ctx = (canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  }) ?? canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;

  if (!ctx) throw new Error("no webgl");
  if (ctx.isContextLost()) throw new Error("webgl context lost");
  // hoisted helpers below capture this, so re-bind after the null check
  const gl = ctx;

  const prog = gl.createProgram();
  if (!prog) throw new Error("program alloc failed");
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`link failed: ${gl.getProgramInfoLog(prog)}`);
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  // one oversized triangle covers the clip space — cheaper than two triangles
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res: gl.getUniformLocation(prog, "uRes"),
    time: gl.getUniformLocation(prog, "uTime"),
    mouse: gl.getUniformLocation(prog, "uMouse"),
    scroll: gl.getUniformLocation(prog, "uScroll"),
    quality: gl.getUniformLocation(prog, "uQuality"),
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let scale = coarse ? 0.5 : 0.78;
  let quality = coarse ? 0.6 : 1.0;
  let w = 0;
  let h = 0;

  const mouse = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let scroll = 0;
  let running = true;
  let visible = true;
  let raf = 0;

  const start = performance.now();
  let last = start;
  let frames = 0;
  let fpsAccum = 0;
  let fps = 60;
  let fastFrames = 0;
  let slowStreak = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nw = Math.max(1, Math.round(canvas.clientWidth * dpr * scale));
    const nh = Math.max(1, Math.round(canvas.clientHeight * dpr * scale));
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }

  function draw(now: number) {
    const dt = now - last;
    last = now;

    // exponential smoothing on the pointer keeps the light from snapping
    const k = reduced ? 1 : 1 - Math.pow(0.001, Math.min(dt, 64) / 1000);
    mouse.x += (target.x - mouse.x) * k;
    mouse.y += (target.y - mouse.y) * k;

    resize();

    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.time, reduced ? 12.0 : (now - start) / 1000);
    gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.uniform1f(u.scroll, scroll);
    gl.uniform1f(u.quality, quality);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Rolling fps drives the HUD; the quality backoff is gated separately.
    // A frame longer than 100ms means the tab is being throttled (backgrounded,
    // occluded, battery saver) rather than the GPU struggling, so those frames
    // must not be allowed to trigger a permanent downgrade.
    frames++;
    fpsAccum += dt;
    if (dt < 100) fastFrames++;

    if (fpsAccum >= 500) {
      fps = Math.round((frames * 1000) / fpsAccum);
      const throttled = fastFrames < frames * 0.6;
      frames = 0;
      fpsAccum = 0;
      fastFrames = 0;

      if (!throttled && fps < 40 && scale > 0.4) {
        slowStreak++;
        if (slowStreak >= 2) {
          scale = Math.max(0.4, scale - 0.12);
          quality = 0.6;
          slowStreak = 0;
          w = h = 0; // force resize
        }
      } else {
        slowStreak = 0;
      }

      onStats?.({
        fps,
        width: w,
        height: h,
        quality,
        steps: quality > 0.8 ? 78 : 46,
      });
    }

    if (running && visible && !reduced) raf = requestAnimationFrame(draw);
  }

  function onPointer(e: PointerEvent) {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }

  function onOrientation(e: DeviceOrientationEvent) {
    if (e.gamma == null || e.beta == null) return;
    target.x = Math.max(-1, Math.min(1, e.gamma / 35));
    target.y = Math.max(-1, Math.min(1, (e.beta - 45) / 45));
  }

  function kick() {
    if (!raf && running && visible && !reduced) {
      last = performance.now();
      raf = requestAnimationFrame(draw);
    }
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      visible ? kick() : stop();
    },
    { threshold: 0 },
  );
  io.observe(canvas);

  const onVis = () => {
    visible = !document.hidden;
    visible ? kick() : stop();
  };

  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("deviceorientation", onOrientation);
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("resize", resize);

  // always paint at least one frame, even under reduced motion
  resize();
  draw(performance.now());
  kick();

  return {
    setScroll(v) {
      scroll = v;
      if (reduced) draw(performance.now());
    },
    destroy() {
      running = false;
      stop();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
    },
  };
}
