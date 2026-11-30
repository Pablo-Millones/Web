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
  if (r > 0.85) {
    float y = sin(floor(uv.y / 0.07)) + sin(floor(uv.y / 0.003 + time));
    float f = rand(vec2(y, floor(time * 5.0) + id)) * 2. - 1.;
    uvr.x += f * 0.06;
    uvg.x += f * 0.12;
    uvb.x += f * 0.18;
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

// VFX-JS sobre imágenes abstractas y texto principal sin recorte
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
      localStorage.setItem("hupax_visitas_cache", String(data.value));
      return;
    }
    throw new Error("Formato inesperado");
  } catch (err) {
    console.warn("Error al consultar contador:", err);
    const cached = localStorage.getItem("hupax_visitas_cache");
    el.textContent = cached ? Number(cached).toLocaleString("es-CL") : "1";
  }
}
loadVisitCounter();

// ==========================================
// 2. Escenario 3D Three.js reactivo al audio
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

  const count = 900;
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
    const boost = 1 + bassEnergy * 2.5;
    points.rotation.y += 0.0009 * boost;
    points.rotation.x += 0.0004 * boost;
    material.size = 1.5 + bassEnergy * 2.2;
    renderer.render(scene, camera);
  }
  animate();
}
initThreeStage();

// ==========================================
// 3. Reproductor inmersivo + Visualizador WebAudio
// ==========================================
const audio = document.getElementById("audio");
const playBtn = document.getElementById("playBtn");
const centerPlayBtn = document.getElementById("centerPlayBtn");
const muteBtn = document.getElementById("muteBtn");
const progress = document.getElementById("progress");
const timeDisplay = document.getElementById("timeDisplay");
const avStatus = document.getElementById("avStatus");
const avDeck = document.getElementById("avDeck");
const fullscreenBtn = document.getElementById("fullscreenBtn");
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
  if (centerPlayBtn) centerPlayBtn.classList.toggle("hidden", isPlaying);
  if (avStatus) {
    avStatus.innerHTML = isPlaying
      ? '<span class="rec-dot"></span> PLAYING // LIVE_VIZ'
      : '<span class="rec-dot"></span> STANDBY';
  }
}

async function togglePlayback() {
  if (!audio) return;
  initAudioAnalyser();
  if (audioCtx && audioCtx.state === "suspended") {
    await audioCtx.resume();
  }

  if (audio.paused) {
    await audio.play();
    updatePlayState(true);
  } else {
    audio.pause();
    updatePlayState(false);
  }
}

playBtn?.addEventListener("click", togglePlayback);
centerPlayBtn?.addEventListener("click", togglePlayback);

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

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);
  if (!vizCanvas || !vizCtx) return;

  const width = vizCanvas.clientWidth;
  const height = vizCanvas.clientHeight;
  if (vizCanvas.width !== width || vizCanvas.height !== height) {
    vizCanvas.width = width;
    vizCanvas.height = height;
  }

  vizCtx.clearRect(0, 0, width, height);

  if (!analyser || !dataArray || audio.paused) {
    bassEnergy *= 0.92;
    return;
  }

  analyser.getByteFrequencyData(dataArray);

  // Calcular energía de graves para sincronizar partículas 3D
  let bassSum = 0;
  for (let i = 0; i < 8; i++) bassSum += dataArray[i];
  bassEnergy = bassSum / (8 * 255);

  const barCount = 48;
  const step = Math.max(1, Math.floor(dataArray.length / barCount));
  const barWidth = width / barCount;

  for (let i = 0; i < barCount; i++) {
    const val = dataArray[i * step] / 255;
    const barHeight = Math.max(3, val * height * 0.85);
    const x = i * barWidth;
    const y = height - barHeight;

    vizCtx.fillStyle = i % 2 === 0 ? "rgba(0, 240, 255, 0.78)" : "rgba(255, 46, 99, 0.72)";
    vizCtx.fillRect(x + 2, y, Math.max(2, barWidth - 4), barHeight);
  }
}
drawVisualizer();

// ==========================================
// 4. Carrusel de escenas visuales (Videoclip)
// ==========================================
const slides = Array.from(document.querySelectorAll(".av-slide"));
const thumbs = Array.from(document.querySelectorAll(".thumb"));
const slideCounter = document.getElementById("slideCounter");
const prevSlideBtn = document.getElementById("prevSlideBtn");
const nextSlideBtn = document.getElementById("nextSlideBtn");

let currentSlide = 0;
let autoSlideTimer = null;

function goToSlide(index) {
  if (!slides.length) return;
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((s, idx) => s.classList.toggle("active", idx === currentSlide));
  thumbs.forEach((t, idx) => t.classList.toggle("active", idx === currentSlide));
  if (slideCounter) {
    slideCounter.textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  }
}

function resetAutoSlide() {
  clearInterval(autoSlideTimer);
  autoSlideTimer = setInterval(() => {
    if (!audio?.paused) {
      goToSlide(currentSlide + 1);
    }
  }, 6000);
}

prevSlideBtn?.addEventListener("click", () => {
  goToSlide(currentSlide - 1);
  resetAutoSlide();
});

nextSlideBtn?.addEventListener("click", () => {
  goToSlide(currentSlide + 1);
  resetAutoSlide();
});

thumbs.forEach((thumb) => {
  thumb.addEventListener("click", () => {
    const idx = Number(thumb.dataset.index || 0);
    goToSlide(idx);
    resetAutoSlide();
  });
});

fullscreenBtn?.addEventListener("click", () => {
  if (!avDeck) return;
  if (!document.fullscreenElement) {
    avDeck.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

resetAutoSlide();
