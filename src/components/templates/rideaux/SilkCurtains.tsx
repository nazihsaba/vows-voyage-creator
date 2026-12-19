import { useEffect, useRef, useState } from "react";
import { CURTAIN_OPEN_MS, TIE_X, TIE_Y, curtainWide, swagDrop } from "./curtainGeometry";

/**
 * Ivory dupioni silk drapes, drawn live in WebGL so their folds catch the light like real
 * fabric: a festoon swag across the top and two full-length panels. Closed, the panels
 * meet in the middle with a thread of daylight between them; opened, they are drawn aside
 * and caught behind brass holdbacks, the folds bunching where they are gathered and the
 * hems trailing a moment behind. A light breeze moves them the whole time.
 *
 * Everything outside the fabric is transparent (apart from the drapes' soft shadows), so
 * whatever sits behind the canvas, the wall and the invitation, shows through.
 */


const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uOpen;
uniform float uWide;
uniform float uLeak;
uniform float uStir;
uniform float uSettle;
uniform float uDpr;
uniform float uSwagSide;
uniform float uSwagMid;

#define PI2 6.28318530718
const float YT = ${TIE_Y.toFixed(3)};

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float vnoise(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }

// the inner edge of a drawn-back panel at height y, as a fraction of the width from its wall side
float openEdge(float y) {
  float eTop = 0.25 * uWide, eTie = ${TIE_X.toFixed(3)} * uWide, eBot = 0.205 * uWide;
  float e;
  if (y < YT) { float k = 1.0 - y / YT; e = eTie + (eTop - eTie) * pow(k, 1.55); }
  else { float k = (y - YT) / (1.0 - YT); e = eTie + (eBot - eTie) * pow(k, 0.95); }
  // the silk blouses a little over the holdback
  e += 0.02 * uWide * exp(-pow((y - (YT - 0.075)) / 0.06, 2.0));
  return e;
}

// how far this height has travelled: the holdback height leads, the top and the hem follow
float localOpen(float y) {
  float lagW = smoothstep(0.0, 0.6, abs(y - YT));
  float o = clamp(uOpen * 1.32 - 0.32 * lagW, 0.0, 1.0);
  return o * o * (3.0 - 2.0 * o);
}

float edgeAt(float y, float side) {
  float o = localOpen(y);
  float e = mix(0.503, openEdge(y), o);
  float t = uTime;
  float breeze = sin(t * 0.55 + side * 1.7 + y * 2.2) * 0.0032 + sin(t * 0.93 + side * 0.6 + y * 4.1) * 0.0014;
  e += breeze * (0.25 + y) * (1.0 + uStir * 2.5);
  // as the panel settles behind the holdback its lower half swings once or twice
  e += uSettle * smoothstep(YT - 0.1, 1.0, y) * 0.035;
  return e;
}

// fold relief across the panel (u: 0 at the wall, 1 at the inner edge)
float foldH(float u, float y, float seed, float gather, float pxPeriod) {
  float t = uTime;
  float st = 0.6 + uStir * 1.8;
  // folds of uneven width that wander a little as they fall
  float uw = u + 0.038 * sin(PI2 * 1.6 * u + seed) + 0.016 * sin(PI2 * 3.9 * u + seed * 2.3)
           + 0.012 * sin(PI2 * 0.8 * y + u * 3.0 + seed) * (0.4 + y);
  float ph = 0.2 * sin(t * 0.5 + y * 2.6 + seed) * st;
  // gathered silk shows fewer, deeper folds
  float f1 = mix(7.0, 4.5, gather);
  float f2 = mix(12.5, 8.0, gather);
  float a2 = 0.16 * smoothstep(6.0, 12.0, pxPeriod * 7.0 / f2);
  // rounded crests and narrower valleys, as hanging cloth falls
  float m = 0.5 + 0.5 * sin(PI2 * f1 * uw + seed * 1.7 + ph + y * 0.7);
  m = pow(m, 0.72) * 2.0 - 1.0;
  float depth = 0.85 + 0.15 * sin(PI2 * 1.3 * u + y * 1.7 + seed);
  return (0.72 * m * depth
       + a2 * sin(PI2 * f2 * uw + seed * 4.1 + 1.3 + y * 1.6 + ph * 1.7)
       + 0.26 * sin(PI2 * 2.6 * uw + seed * 0.7 + y * 0.35 + ph * 0.5));
}

// height (in canvas px) of one panel at point p (x: 0..1 from the left, y: 0..1 from the top)
float panelH(vec2 p, float side, float seed, out float E, out float u, out float gather) {
  float xr = side < 0.0 ? p.x : 1.0 - p.x;
  E = edgeAt(p.y, side);
  u = xr / E;
  gather = clamp((0.5 - E) / 0.36, 0.0, 1.0);
  float period = E * uRes.x / 7.0; // px across one main fold right here
  float amp = 0.22 * (0.5 * uRes.x / 7.0) * mix(1.0, 0.6, gather);
  return foldH(u, p.y, seed, gather, period) * amp;
}

float swagBottom(float x) {
  float c = 1.0 - pow(abs(2.0 * x - 1.0), 2.1);
  return uSwagSide + (uSwagMid - uSwagSide) * c;
}

// the festoon swag: soft horizontal folds that follow its curve, tighter toward the ends
float swagH(vec2 p) {
  float S = swagBottom(p.x);
  float v = p.y / S;
  float t = uTime;
  float wob = 0.05 * sin(t * 0.4 + p.x * 3.0);
  float m = 0.5 + 0.5 * sin(PI2 * (2.4 * v + 0.12 * sin(PI2 * p.x * 1.1)) + 0.9 + wob);
  float h = (pow(m, 0.75) * 2.0 - 1.0) * 0.8 + 0.18 * sin(PI2 * (4.9 * v) + 1.9 + p.x * 2.4);
  // the swag pulls into gathers at both ends, where it hangs from the rod
  float ends = pow(abs(2.0 * p.x - 1.0), 7.0);
  h += ends * 0.5 * sin(PI2 * p.x * 22.0 + v * 2.0);
  return h * (uSwagMid * uRes.y / 2.4) * 0.17;
}

vec3 silk(vec3 n, float hN, float seed, float u, float yd) {
  vec3 L = normalize(vec3(-0.42, 0.5, 0.76));
  float ndl = dot(n, L);
  float dif = clamp((ndl + 0.2) / 1.2, 0.0, 1.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float nh = max(dot(n, H), 0.0);
  // silk: a broad soft sheen rather than sharp glints
  float spec = pow(nh, 16.0) * 0.16 + pow(nh, 4.0) * 0.07;
  float ao = mix(0.62, 1.0, smoothstep(-1.0, 0.6, hN));
  vec3 cShadow = vec3(0.47, 0.385, 0.295);
  vec3 cMid = vec3(0.925, 0.88, 0.805);
  vec3 cLight = vec3(0.995, 0.978, 0.945);
  float lit = dif * ao;
  vec3 col = mix(cShadow, cMid, smoothstep(0.0, 0.85, lit));
  col = mix(col, cLight, smoothstep(0.7, 1.0, lit) * 0.6);
  col += vec3(1.0, 0.975, 0.92) * spec;
  // dupioni slubs: a few short irregular threads running across the weave
  float row = floor(yd * uRes.y / (1.4 * uDpr));
  float slub = smoothstep(0.9, 1.0, hash(row * 1.371 + seed * 17.0)) * smoothstep(0.5, 1.0, vnoise(u * 16.0 + row * 0.311));
  col *= 1.0 + 0.03 * slub;
  col *= 1.0 + (hash(row * 0.917 + floor(u * 300.0) * 0.123 + seed) - 0.5) * 0.012;
  return col;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = vec2(frag.x / uRes.x, 1.0 - frag.y / uRes.y);
  vec2 px = vec2(1.0 / uRes.x, 1.0 / uRes.y);
  float aaX = 1.25 * px.x;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // ---- the two panels (the right one first, so the left one overlaps it at the parting) ----
  float eL = 0.5, eR = 0.5;
  float eLeft = edgeAt(p.y, -1.0);
  for (int k = 0; k < 2; k++) {
    float side = k == 0 ? 1.0 : -1.0;
    float seed = k == 0 ? 3.7 : 1.3;
    float E, u, g, E2, u2, g2, E3, u3, g3;
    float h0 = panelH(p, side, seed, E, u, g);
    float hx = panelH(p + vec2(px.x, 0.0), side, seed, E2, u2, g2);
    float hy = panelH(p + vec2(0.0, px.y), side, seed, E3, u3, g3);
    if (k == 0) eR = E; else eL = E;
    float xr = side < 0.0 ? p.x : 1.0 - p.x;
    float o = localOpen(p.y);
    // the hem: the inner corner lifts as the panel is caught back
    float hem = 1.02 - o * 0.075 * smoothstep(0.25, 1.0, u);
    float cover = (1.0 - smoothstep(E - aaX, E, xr)) * (1.0 - smoothstep(hem - px.y * 1.2, hem, p.y));
    if (cover <= 0.0) continue;
    vec3 n = normalize(vec3(-(hx - h0), hy - h0, 1.0));
    float amp = 0.22 * (0.5 * uRes.x / 7.0) * mix(1.0, 0.6, g);
    vec3 c = silk(n, h0 / amp, seed, u, p.y);
    // the rolled hem along the inner edge and the bottom
    float dEdge = (E - xr) * uRes.x / uDpr;
    // (kept a few pixels wide: anything thinner shimmers along the slanted edge)
    c *= 1.0 - 0.07 * smoothstep(10.0, 2.5, dEdge) + 0.035 * smoothstep(4.5, 0.0, dEdge);
    float dHem = (hem - p.y) * uRes.y / uDpr;
    c *= 1.0 - 0.1 * smoothstep(9.0, 2.0, dHem);
    // daylight glowing through the silk near the parting
    float glow = exp(-dEdge / 16.0) * uLeak;
    c += vec3(1.0, 0.93, 0.8) * glow * 0.2;
    // the left panel's edge shades the right one where they overlap
    if (k == 0 && p.x > eLeft) c *= 1.0 - 0.3 * exp(-(p.x - eLeft) * uRes.x / uDpr / 5.0);
    col = mix(col, c, cover);
    alpha = mix(alpha, 1.0, cover);
  }
  // a thread of daylight at the parting
  float seam = exp(-abs(p.x - eLeft) * uRes.x / uDpr / 1.4) * uLeak;
  col += vec3(1.0, 0.95, 0.84) * seam * 0.5 * alpha;

  // ---- shadows the drapes cast on the wall behind ----
  float xL = p.x, xR = 1.0 - p.x;
  // (each shadow starts under the fabric's soft edge, so no light slips between the two)
  float sL = exp(-max(xL - eL + aaX * 1.5, 0.0) * uRes.x / uDpr / 22.0) * 0.34;
  float sR = exp(-max(xR - eR + aaX * 1.5, 0.0) * uRes.x / uDpr / 22.0) * 0.34;

  // ---- the swag across the top ----
  float S = swagBottom(p.x);
  float sS = exp(-max(p.y - S + px.y * 1.8, 0.0) * uRes.y / uDpr / 26.0) * 0.3;
  float swagCover = 1.0 - smoothstep(S - px.y * 1.2, S, p.y);
  if (swagCover > 0.0) {
    float h0 = swagH(p);
    float hx = swagH(p + vec2(px.x, 0.0));
    float hy = swagH(p + vec2(0.0, px.y));
    vec3 n = normalize(vec3(-(hx - h0), hy - h0, 1.0));
    float amp = (uSwagMid * uRes.y / 2.4) * 0.17;
    vec3 c = silk(n, h0 / amp * 0.9, 9.1, p.x * 6.0, p.y);
    float dB = (S - p.y) * uRes.y / uDpr;
    c *= 1.0 - 0.1 * smoothstep(10.0, 2.5, dB) + 0.03 * smoothstep(4.5, 0.0, dB);
    c *= 0.96 + 0.04 * smoothstep(0.0, uSwagMid, p.y);
    col = mix(col, c, swagCover);
    alpha = mix(alpha, 1.0, swagCover);
  }
  // under the swag, the panels sit in its shade
  float under = p.y > S ? exp(-(p.y - S) * uRes.y / uDpr / 30.0) : 0.0;
  col *= 1.0 - 0.18 * under * alpha * (1.0 - swagCover);

  // a soft room light, brighter at the top and centre
  float vig = 1.0 - 0.13 * smoothstep(0.35, 1.15, length(vec2((p.x - 0.5) * 1.5, (p.y - 0.42) * 1.05)));
  col *= vig;

  float shadow = 1.0 - (1.0 - sL) * (1.0 - sR) * (1.0 - sS * (1.0 - alpha));
  vec3 shadowCol = vec3(0.24, 0.18, 0.12);
  // premultiplied output: fabric where there is fabric, a translucent shade elsewhere
  float aOut = alpha + (1.0 - alpha) * shadow;
  // (col is already premultiplied by coverage)
  vec3 cOut = col + shadowCol * shadow * (1.0 - alpha);
  gl_FragColor = vec4(cOut, aOut);
}
`;

type Props = {
  /** Draw the drapes aside. */
  open: boolean;
  /** A thread of daylight between the closed panels (0..1). */
  leak?: number;
  /** Briefly ruffle the drapes (any change of value starts a ruffle). */
  stirKey?: number;
  /** Skip the motion: show the final state and do not animate. */
  reduced?: boolean;
  /** Jump straight to the drawn-back state (a skipped opening). */
  settled?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const SilkCurtains = ({ open, leak = 1, stirKey = 0, reduced = false, settled = false, className, style }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  // openedAt: 0 while closed, -1 when it was already open on arrival, else when it began to open
  const state = useRef({ open, leak, reduced, openedAt: open ? -1 : 0, stirAt: -1e9, visible: true });
  state.current.leak = leak;
  state.current.reduced = reduced;

  useEffect(() => {
    const s = state.current;
    if (open && s.openedAt === 0) s.openedAt = performance.now();
    if (!open) s.openedAt = 0;
    s.open = open;
  }, [open]);
  useEffect(() => {
    const s = state.current;
    if (settled && s.open && s.openedAt > 0) s.openedAt = performance.now() - CURTAIN_OPEN_MS - 2400;
  }, [settled]);
  useEffect(() => {
    if (stirKey) state.current.stirAt = performance.now();
  }, [stirKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) {
      setFallback(true);
      return;
    }
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("SilkCurtains shader:", gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (name: string) => gl.getUniformLocation(prog, name);
    const u = {
      res: U("uRes"),
      time: U("uTime"),
      open: U("uOpen"),
      wide: U("uWide"),
      leak: U("uLeak"),
      stir: U("uStir"),
      settle: U("uSettle"),
      dpr: U("uDpr"),
      swagSide: U("uSwagSide"),
      swagMid: U("uSwagMid"),
    };
    gl.clearColor(0, 0, 0, 0);

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = Math.max(1, Math.round(r.width * dpr));
      h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(([e]) => {
      state.current.visible = e.isIntersecting;
    });
    io.observe(canvas);

    const t0 = performance.now();
    let raf = 0;
    let last = 0;
    let lost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
    };
    canvas.addEventListener("webglcontextlost", onLost);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const s = state.current;
      if (lost || !s.visible || document.hidden) return;
      const since = s.openedAt > 0 ? now - s.openedAt : -1;
      const moving = s.open && since >= 0 && since < CURTAIN_OPEN_MS + 2400;
      const stirring = now - s.stirAt < 1600;
      // once settled, a light breeze needs no more than 30 frames a second
      if (!moving && !stirring && now - last < 33) return;
      last = now;
      const cssW = w / dpr;
      const cssH = h / dpr;
      let o = 0;
      let settle = 0;
      if (s.reduced) o = s.open ? 1 : 0;
      else if (s.open) {
        if (s.openedAt < 0) o = 1;
        else {
          const k = Math.min(1, Math.max(0, since / CURTAIN_OPEN_MS));
          o = easeInOut(k);
          const after = (since - CURTAIN_OPEN_MS * 0.72) / 1000;
          if (after > 0) settle = Math.exp(-after * 1.6) * Math.sin(after * 5.2) * 0.5;
        }
      }
      const stir = Math.max(0, 1 - (now - s.stirAt) / 1600);
      const swagMid = swagDrop(cssW, cssH);
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.time, s.reduced ? 2.0 : (now - t0) / 1000);
      gl.uniform1f(u.open, o);
      gl.uniform1f(u.wide, curtainWide(cssW, cssH));
      gl.uniform1f(u.leak, s.leak * (1 - o));
      gl.uniform1f(u.stir, s.reduced ? 0 : stir * stir);
      gl.uniform1f(u.settle, s.reduced ? 0 : settle);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.swagSide, swagMid * 0.38);
      gl.uniform1f(u.swagMid, swagMid);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  if (fallback) return <CssCurtains open={open} reduced={reduced || settled} className={className} style={style} />;
  return <canvas ref={canvasRef} aria-hidden className={className} style={{ display: "block", width: "100%", height: "100%", ...style }} />;
};

/** Without WebGL: two pleated panels drawn with gradients that slide apart. */
const CssCurtains = ({ open, reduced, className, style }: { open: boolean; reduced: boolean; className?: string; style?: React.CSSProperties }) => {
  const pleats =
    "repeating-linear-gradient(90deg, #cdbfa8 0px, #efe6d6 9px, #fbf6ec 15px, #e8dcc8 22px, #c9b99f 30px), linear-gradient(180deg, rgba(0,0,0,.06), rgba(0,0,0,0) 30%, rgba(0,0,0,.08))";
  const panel = (left: boolean): React.CSSProperties => ({
    position: "absolute",
    top: 0,
    bottom: 0,
    [left ? "left" : "right"]: 0,
    width: "50.5%",
    background: pleats,
    backgroundBlendMode: "multiply",
    transformOrigin: left ? "0 50%" : "100% 50%",
    transform: open ? "scaleX(.2)" : "none",
    transition: reduced ? "none" : `transform ${CURTAIN_OPEN_MS}ms cubic-bezier(.65,0,.35,1)`,
    boxShadow: left ? "8px 0 24px rgba(60,45,30,.25)" : "-8px 0 24px rgba(60,45,30,.25)",
  });
  return (
    <div aria-hidden className={className} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", ...style }}>
      <div style={panel(true)} />
      <div style={panel(false)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "11%", background: pleats.replace("90deg", "180deg"), borderRadius: "0 0 50% 50% / 0 0 60% 60%", boxShadow: "0 10px 24px rgba(60,45,30,.25)" }} />
    </div>
  );
};
