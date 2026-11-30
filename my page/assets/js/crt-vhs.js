import { VFX } from "https://esm.sh/@vfx-js/core@0.8.0";

const shader = `
precision highp float;
uniform sampler2D src;
uniform vec2 offset;
uniform vec2 resolution;
uniform float time;
out vec4 outColor;

vec4 readTex(vec2 uv) {
  vec4 c = texture(src, uv);
  c.a *= smoothstep(.5, .499, abs(uv.x - .5)) * smoothstep(.5, .499, abs(uv.y - .5));
  return c;
}

vec2 zoom(vec2 uv, float t) {
  return (uv - .5) * t + .5;
}

float rand(vec3 p) {
  return fract(sin(dot(p, vec3(829., 4839., 432.))) * 39428.);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - offset) / resolution;
  vec2 p = uv * 2. - 1.;
  p.x *= resolution.x / resolution.y;
  float l = length(p);

  float dist = smoothstep(0., 1., pow(l, 2.) * .08);
  uv = zoom(uv, 0.96 + dist);

  float a = atan(p.y, p.x);
  float rd = rand(vec3(a, time, 0));
  uv = (uv - .5) * (1.0 + rd * pow(l * 0.6, 3.) * 0.08) + .5;

  vec2 uvr = uv;
  vec2 uvg = uv;
  vec2 uvb = uv;

  float d = (1. + sin(uv.y * 20. + time * 3.) * 0.1) * 0.04;
  uvr.x += 0.0015;
  uvb.x -= 0.0015;
  uvr = zoom(uvr, 1. + d * l * l);
  uvb = zoom(uvb, 1. - d * l * l);

  vec4 cr = readTex(uvr);
  vec4 cg = readTex(uvg);
  vec4 cb = readTex(uvb);
  outColor = vec4(cr.r, cg.g, cb.b, (cr.a + cg.a + cb.a));

  float res = resolution.y;
  float scan = (sin(uv.y * res * .7 + time * 100.) * sin(uv.y * res * .3 - time * 130.)) * 0.04;
  outColor += scan * smoothstep(2., 0., l);
  outColor *= 1.6 - l * l;
  outColor += rand(vec3(p, time)) * 0.06;
}
`;

const shader2 = `
precision highp float;
uniform sampler2D src;
uniform vec2 offset;
uniform vec2 resolution;
uniform float time;
uniform float id;
out vec4 outColor;

vec4 readTex(vec2 uv) {
  vec4 c = texture(src, uv);
  c.a *= smoothstep(.5, .499, abs(uv.x - .5)) * smoothstep(.5, .499, abs(uv.y - .5));
  return c;
}

float rand(vec2 p) {
  return fract(sin(dot(p, vec2(829., 483.))) * 394.);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - offset) / resolution;
  vec2 uvr = uv, uvg = uv, uvb = uv;

  float r = rand(vec2(floor(time * 36.), id));
  if (r > 0.86) {
    float y = sin(floor(uv.y / 0.07)) + sin(floor(uv.y / 0.003 + time));
    float f = rand(vec2(y, floor(time * 5.0) + id)) * 2. - 1.;
    uvr.x += f * 0.05;
    uvg.x += f * 0.1;
    uvb.x += f * 0.15;
  }

  vec4 cr = readTex(uvr);
  vec4 cg = readTex(uvg);
  vec4 cb = readTex(uvb);
  outColor = vec4(cr.r, cg.g, cb.b, (cr.a + cg.a + cb.a));
}
`;

const textShader = `
precision highp float;
uniform sampler2D src;
uniform vec2 offset;
uniform vec2 resolution;
uniform float time;
out vec4 outColor;

void main() {
  vec2 uv = (gl_FragCoord.xy - offset) / resolution;
  float jitter = sin(uv.y * 24.0 + time * 8.0) * 0.0018;
  vec4 cr = texture(src, vec2(uv.x + 0.003 + jitter, uv.y));
  vec4 cg = texture(src, vec2(uv.x, uv.y));
  vec4 cb = texture(src, vec2(uv.x - 0.003 - jitter, uv.y));
  float alpha = max(cg.a, max(cr.a, cb.a));
  outColor = vec4(cr.r, cg.g, cb.b, alpha);
}
`;

const vfx = new VFX({
  scrollPadding: false,
  postEffect: { shader },
  autoResize: true,
});

window.addEventListener("load", () => {
  let i = 0;
  for (const el of document.querySelectorAll("img:not(.no-vfx)")) {
    vfx.add(el, {
      shader: shader2,
      uniforms: { id: i++ },
      zIndex: 0,
    });
  }
  for (const el of document.querySelectorAll(".vfx-text")) {
    vfx.add(el, {
      shader: textShader,
      zIndex: 1,
    });
  }
});

// ==========================================
// 1. Contador de visitas real (Abacus API)
// ==========================================
async function loadVisitCounter() {
  const el = document.getElementById("visitas");
  if (!el) return;

  try {
    const res = await fetch("https://abacus.jasoncameron.dev/hit/hupax-web/visitas");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (typeof data.value === "number") {
      el.textContent = data.value.toLocaleString("es-CL");
      localStorage.setItem("pablo_visitas_cache", String(data.value));
      return;
    }
    throw new Error("Formato inesperado");
  } catch (err) {
    console.warn("Error al consultar contador:", err);
    const cached = localStorage.getItem("pablo_visitas_cache");
    el.textContent = cached ? Number(cached).toLocaleString("es-CL") : "1";
  }
}
loadVisitCounter();

// ==========================================
// 2. Vacío 3D Three.js reactivo al audio
// ==========================================
let bassEnergy = 0;

function initThreeStage() {
  const canvas = document.getElementById("bg-stage");
  if (!canvas || typeof window.THREE === "undefined") return;

  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 120;

  const count = 950;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 320;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 220;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 320;

    const cyan = i % 2 === 0;
    colors[i * 3] = cyan ? 0.0 : 1.0;
    colors[i * 3 + 1] = cyan ? 0.94 : 0.18;
    colors[i * 3 + 2] = cyan ? 1.0 : 0.45;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 1.6,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function animate() {
    requestAnimationFrame(animate);
    const boost = 1 + bassEnergy * 2.8;
    points.rotation.y += 0.0009 * boost;
    points.rotation.x += 0.0004 * boost;
    material.size = 1.5 + bassEnergy * 2.4;
    renderer.render(scene, camera);
  }
  animate();
}
initThreeStage();

// ==========================================
// 3. Reproductor Totem + Halo Radial WebAudio
// ==========================================
const audio = document.getElementById("audio");
const playBtn = document.getElementById("playBtn");
const centerPlayBtn = document.getElementById("centerPlayBtn");
const enterPortalBtn = document.getElementById("enterPortalBtn");
const muteBtn = document.getElementById("muteBtn");
const progress = document.getElementById("progress");
const timeDisplay = document.getElementById("timeDisplay");
const totemCover = document.querySelector(".totem-cover");
const vizCanvas = document.getElementById("audioVisualizer");
const vizCtx = vizCanvas ? vizCanvas.getContext("2d") : null;

let audioCtx = null;
let analyser = null;
let dataArray = null;

function initAudioAnalyser() {
  if (audioCtx || !audio) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  audioCtx = new AudioContextClass();
  const source = audioCtx.createMediaElementSource(audio);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;
  source.connect(analyser);
  analyser.connect(audioCtx.destination);
  dataArray = new Uint8Array(analyser.frequencyBinCount);
}

function formatTime(sec) {
  if (!Number.isFinite(sec)) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function updatePlayState(isPlaying) {
  if (playBtn) playBtn.textContent = isPlaying ? "⏸" : "▶";
  if (centerPlayBtn) centerPlayBtn.textContent = isPlaying ? "⏸" : "▶";
  if (totemCover) totemCover.classList.toggle("playing", isPlaying);
}

async function startPlayback() {
  if (!audio) return;
  initAudioAnalyser();
  if (audioCtx && audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  if (audio.paused) {
    await audio.play();
    updatePlayState(true);
  }
}

async function togglePlayback() {
  if (!audio) return;
  if (audio.paused) {
    await startPlayback();
  } else {
    audio.pause();
    updatePlayState(false);
  }
}

playBtn?.addEventListener("click", togglePlayback);
centerPlayBtn?.addEventListener("click", togglePlayback);

enterPortalBtn?.addEventListener("click", async () => {
  document.getElementById("la-cancion")?.scrollIntoView({ behavior: "smooth" });
  try {
    await startPlayback();
  } catch {
    // El usuario puede pulsar play manualmente si el navegador bloquea autoplay
  }
});

muteBtn?.addEventListener("click", () => {
  if (!audio) return;
  audio.muted = !audio.muted;
  muteBtn.textContent = audio.muted ? "🔇" : "🔊";
});

audio?.addEventListener("loadedmetadata", () => {
  if (timeDisplay) {
    timeDisplay.textContent = `00:00 / ${formatTime(audio.duration)}`;
  }
});

audio?.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  progress.value = (audio.currentTime / audio.duration) * 100;
  if (timeDisplay) {
    timeDisplay.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
  }
});

audio?.addEventListener("ended", () => {
  updatePlayState(false);
  bassEnergy = 0;
});

progress?.addEventListener("input", () => {
  if (!audio?.duration) return;
  audio.currentTime = (progress.value / 100) * audio.duration;
});

function drawRadialVisualizer() {
  requestAnimationFrame(drawRadialVisualizer);
  if (!vizCanvas || !vizCtx) return;

  const size = vizCanvas.clientWidth;
  if (vizCanvas.width !== size || vizCanvas.height !== size) {
    vizCanvas.width = size;
    vizCanvas.height = size;
  }

  vizCtx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const baseRadius = size * 0.31;

  if (!analyser || !dataArray || audio.paused) {
    bassEnergy *= 0.92;
    return;
  }

  analyser.getByteFrequencyData(dataArray);

  let bassSum = 0;
  for (let i = 0; i < 8; i++) bassSum += dataArray[i];
  bassEnergy = bassSum / (8 * 255);

  const rays = 64;
  for (let i = 0; i < rays; i++) {
    const val = dataArray[i % dataArray.length] / 255;
    const angle = (i / rays) * Math.PI * 2 - Math.PI / 2;
    const len = 6 + val * (size * 0.14);

    const x1 = cx + Math.cos(angle) * baseRadius;
    const y1 = cy + Math.sin(angle) * baseRadius;
    const x2 = cx + Math.cos(angle) * (baseRadius + len);
    const y2 = cy + Math.sin(angle) * (baseRadius + len);

    vizCtx.strokeStyle = i % 2 === 0 ? "rgba(0, 240, 255, 0.8)" : "rgba(255, 46, 99, 0.72)";
    vizCtx.lineWidth = 2.5;
    vizCtx.beginPath();
    vizCtx.moveTo(x1, y1);
    vizCtx.lineTo(x2, y2);
    vizCtx.stroke();
  }
}
drawRadialVisualizer();

// ==========================================
// 4. Lightbox contemplativo para la galería
// ==========================================
const frames = Array.from(document.querySelectorAll(".art-frame"));
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");
const lbClose = document.getElementById("lbClose");
const lbPrev = document.getElementById("lbPrev");
const lbNext = document.getElementById("lbNext");

let lbIndex = 0;

function openLightbox(index) {
  if (!frames.length || !lightbox || !lbImg) return;
  lbIndex = (index + frames.length) % frames.length;
  const frame = frames[lbIndex];
  lbImg.src = frame.dataset.src || "";
  lbImg.alt = frame.dataset.caption || "";
  if (lbCaption) lbCaption.textContent = frame.dataset.caption || "";
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  if (vfx?.canvas) vfx.canvas.style.visibility = "hidden";
}

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  if (vfx?.canvas) vfx.canvas.style.visibility = "visible";
}

frames.forEach((frame, idx) => {
  frame.addEventListener("click", () => openLightbox(idx));
});

lbClose?.addEventListener("click", closeLightbox);
lbPrev?.addEventListener("click", () => openLightbox(lbIndex - 1));
lbNext?.addEventListener("click", () => openLightbox(lbIndex + 1));

lightbox?.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

window.addEventListener("keydown", (e) => {
  if (!lightbox?.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") openLightbox(lbIndex - 1);
  if (e.key === "ArrowRight") openLightbox(lbIndex + 1);
});
