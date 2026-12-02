# Seems Irreal — Experiencia Audiovisual Interactiva

Experiencia web inmersiva construida alrededor de la obra sonora **"Seems - Irreal"** de **Pablo Millones**, combinando audio reactivo en tiempo real, gráficos 3D, estética CRT/VHS y una galería de arte conceptual contemplativa.

## Enlaces

- **Demo en vivo (Vercel):** https://seemsirreal.vercel.app/
- **Repositorio:** https://github.com/Pablo-Millones/Web
- **Portafolio principal:** https://github.com/Pablo-Millones/portfolio
- **Spotify:** https://open.spotify.com/intl-es/artist/6DQPAzo0cuwBAnNZD2lQUJ
- **YouTube:** https://www.youtube.com/@hupax-x
- **Instagram:** https://www.instagram.com/hupaxx/
- **TikTok:** https://www.tiktok.com/@hupax?lang=af-ZA
- **GitHub:** https://github.com/Pablo-Millones

---

## Qué incluye la experiencia

- **Portal de entrada (`ENTRAR A LA IRREALIDAD`)**: introducción atmosférica sobre un vacío 3D de partículas que inicia la reproducción sonora y conduce al núcleo de la obra.
- **Núcleo sonoro tipo Tótem**: portada circular giratoria rodeada por un **visualizador radial en tiempo real** implementado con la **Web Audio API** (`AnalyserNode`), barra de progreso, control de tiempo y silencio.
- **Escenario 3D reactivo al audio**: campo de partículas en **Three.js** cuya rotación y escala pulsan dinámicamente con la energía de las frecuencias graves de `Seems - Irreal.mp3`.
- **Galería de Arte Conceptual (`Fragmentos de la Irrealidad`)**: exhibición de las 4 láminas conceptuales (`I · Umbral`, `II · Deriva`, `III · Eco`, `IV · Disolución`) con **Lightbox contemplativo** en pantalla completa y navegación por teclado (`←`, `→`, `Esc`).
- **Estética CRT / VHS**: shaders WebGL mediante **VFX-JS** con aberración cromática y scanlines (ocultando el canvas WebGL al abrir el Lightbox para evitar superposiciones).
- **Contador de visitas en vivo**: integrado con `abacus.jasoncameron.dev` y respaldo en `localStorage`.

## Tecnologías utilizadas

- **HTML5 / CSS3** (`IBM Plex Mono` + `Press Start 2P`)
- **JavaScript (ES Modules)**
- **Three.js** (`0.157.0`)
- **Web Audio API**
- **VFX-JS** (`@vfx-js/core@0.8.0`)

## Estructura del proyecto

```text
Web/
├── my page/
│   ├── assets/
│   │   ├── css/
│   │   │   └── style.css
│   │   ├── img/
│   │   │   ├── seems irreal.png
│   │   │   └── seems irreal concept art/
│   │   │       ├── 1.png
│   │   │       ├── 2.png
│   │   │       ├── 3.png
│   │   │       └── 4.png
│   │   ├── js/
│   │   │   ├── crt-vhs.js
│   │   │   └── vhs-overlay.js
│   │   └── music/
│   │       └── Seems - Irreal.mp3
│   └── index.html
├── LICENSE
└── vercel.json
```

## Ejecución local y despliegue

Al ser un sitio estático con módulos ES y audio local, ejecútalo mediante un servidor HTTP local (por ejemplo, desde la raíz del repo):

```bash
npx serve "my page"
```

El archivo [`vercel.json`](vercel.json) configura `outputDirectory: "my page"` para que Vercel publique directamente la carpeta `my page/` en **https://seemsirreal.vercel.app/**.
