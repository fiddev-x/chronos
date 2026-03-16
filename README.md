# CHRONOS — Alternate History Simulator & Documentary Narrator

> **What if history had taken a different turn?**

CHRONOS is an AI-powered alternate history simulator that uses **Google Gemini 2.5 Flash** to generate richly detailed divergent timelines, then presents them as an immersive **live documentary narration** — complete with AI-generated scene images, Ken Burns animated hero clips, high-quality Google Cloud TTS voice narration, an interactive world map, and progressive reveals.

Built for the **Gemini Live Agent Challenge** on Devpost, targeting the **Creative Storyteller** category.

---

## Demo

1. Enter a "What if…?" question (e.g. *"What if the Roman Empire never fell?"*)
2. Gemini generates a complete simulation: timeline events, divergence point, consequences, cinematic scenes, regional impacts
3. **AI-generated images** appear progressively for each scene when a supported provider is configured; otherwise CHRONOS uses premium placeholders without breaking the flow
4. Click **▶ Play Documentary** — the narrator walks you through the alternate timeline step-by-step with **Google Cloud TTS voice** when configured, or falls back to browser speech / captions with clear diagnostics
5. A **hero video clip** plays for the most cinematic scene — either a Veo-generated motion clip or a Ken Burns animated storyboard fallback
6. Ask follow-up questions in the live **Chat Panel** powered by Gemini

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Browser (React 19)                        │
│                                                                │
│  ┌───────────┐  ┌──────────────┐  ┌──────────────────────────┐ │
│  │ Landing    │  │ Simulate     │  │ Documentary Mode         │ │
│  │ Page       │→ │ Page         │→ │ • Narration sequencer    │ │
│  │            │  │ (input +     │  │ • Interleaved stream     │ │
│  │            │  │  results +   │  │ • HeroVideoPlayer        │ │
│  │            │  │  image gen)  │  │ • Progressive reveals    │ │
│  └───────────┘  └──────┬───────┘  └────────┬─────────────────┘ │
│                        │                   │                    │
│              useSceneImages         useVoicePlayback            │
│              (progressive)          (TTS → browser → timed)    │
└────────────────────────┼───────────────────┼────────────────────┘
                         │ fetch             │ fetch
            ┌────────────▼───────────────────▼──────────┐
            │          Next.js API Routes                │
            │  /api/simulate     (POST)  — simulation    │
            │  /api/chat         (POST)  — follow-up     │
            │  /api/media/image  (POST)  — image gen     │
            │  /api/media/tts    (POST)  — voice gen     │
            └────┬──────────────────┬───────────┬───────┘
                 │                  │           │
    ┌────────────▼────┐  ┌─────────▼──┐  ┌─────▼──────────┐
    │ Gemini 2.5 Flash│  │ Imagen 3 / │  │ Google Cloud   │
    │ (text gen)      │  │ Gemini     │  │ Text-to-Speech │
    │                 │  │ Flash IMG  │  │ (Studio/Neural)│
    └─────────────────┘  └────────────┘  └────────────────┘
```

### Media Generation Pipeline

| Media | Primary | Fallback | Final Fallback |
|-------|---------|----------|----------------|
| **Images** | Configured Gemini native image model | Configured Vertex Imagen model | Premium gradient placeholder with scene prompt |
| **Voice** | Google Cloud TTS (Studio-O voice, MP3) | Browser Web Speech API | Timed text display with animated captions |
| **Video** | Veo async video generation (short cinematic clip) | Ken Burns animated storyboard (zoom/pan on still image) | Gradient placeholder with cinematic overlay |

### Key Systems

| System | Files | Purpose |
|--------|-------|---------|
| **Gemini Client** | `src/lib/gemini.ts` | Singleton client, prompt engineering with structured JSON output, voiceLine generation |
| **Schema Validation** | `src/types/simulation.ts` | Zod schemas with `voiceLine` fields for all narrated entities |
| **Narration Engine** | `src/lib/narration.ts` | Builds interleaved step sequence (timeline ↔ scenes ↔ regions), short voice text |
| **Voice Playback** | `src/hooks/useVoicePlayback.ts` | Google Cloud TTS with browser speech fallback, audio caching, prefetching |
| **Image Generation** | `src/hooks/useSceneImages.ts` | Progressive scene image loading with abort + retry support |
| **Media Config** | `src/lib/mediaConfig.ts` | Centralized media service configuration (voices, endpoints, cache limits) |
| **Sequencer Hook** | `src/hooks/useNarrationSequencer.ts` | Orchestrates step playback, UI reveals, voice coordination, TTS prefetching |
| **Documentary Mode** | `src/components/DocumentaryMode.tsx` | Interleaved narrative stream with hero video integration |
| **Hero Video** | `src/components/HeroVideoPlayer.tsx` | Real Veo video or Ken Burns animated panel with captions |
| **Video Generation** | `src/hooks/useHeroVideo.ts`, `src/app/api/media/video/route.ts` | Async Veo video generation with polling + graceful fallback |
| **World Map** | `src/components/WorldMap.tsx` | Interactive SVG map with region highlighting via react-simple-maps |
| **Chat Panel** | `src/components/ChatPanel.tsx` | Follow-up conversation with Gemini about the generated timeline |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **AI Model** | Google Gemini 2.5 Flash via `@google/generative-ai` |
| **Image Gen** | Configured Gemini image model and/or Vertex Imagen |
| **Voice** | Google Cloud Text-to-Speech (Studio/Neural2/WaveNet voices) |
| **Video** | Google Veo (async video gen) + Ken Burns fallback (Framer Motion) |
| **Framework** | Next.js 16 (App Router, React 19) |
| **Language** | TypeScript 5 |
| **Styling** | Tailwind CSS 4 (custom dark theme with gold/navy palette) |
| **Animation** | Framer Motion 12 |
| **Maps** | react-simple-maps 3 |
| **Validation** | Zod 4 (runtime schema validation of AI responses) |
| **Deployment** | Docker → Google Cloud Run via Cloud Build |

---

## Google Cloud Integration

- **Gemini 2.5 Flash** — powers simulation generation, follow-up chat, and image generation fallback
- **Configured Gemini image model** — optional native image generation when `GOOGLE_IMAGE_GEMINI_MODEL` is set
- **Configured Vertex Imagen model** — optional image generation when Vertex AI credentials and model settings are present
- **Cloud Text-to-Speech** — documentary-quality voice narration via service account or dedicated Cloud API key
- **Cloud Run** — serverless container hosting (Dockerfile + `next.config.ts` standalone output)
- **Cloud Build** — CI/CD pipeline (`cloudbuild.yaml`) for automated build + deploy
- **Container Registry** — Docker image storage

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Google AI Studio](https://aistudio.google.com/) API key for Gemini
- *(Optional)* A Google Cloud service account JSON for Cloud TTS and Vertex AI media providers
- *(Optional)* A dedicated [Google Cloud](https://console.cloud.google.com/) API key for Cloud Text-to-Speech if you are not using a service account

### Local Development

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/chronos.git
cd chronos

# Install dependencies
npm install --legacy-peer-deps

# Set your media credentials
export GEMINI_API_KEY="your-gemini-api-key"
export GOOGLE_APPLICATION_CREDENTIALS="/absolute/path/to/service-account.json"  # Recommended for TTS + Vertex Imagen
export GOOGLE_CLOUD_API_KEY="your-cloud-api-key"  # Optional: only for TTS when not using a service account
export GOOGLE_IMAGE_GEMINI_MODEL="your-supported-gemini-image-model"
export GOOGLE_VERTEX_PROJECT="your-gcp-project-id"
export GOOGLE_VERTEX_LOCATION="us-central1"
export GOOGLE_IMAGE_IMAGEN_MODEL="your-supported-imagen-model"

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `GEMINI_API_KEY` | **Yes** | Gemini 2.5 Flash text generation and Gemini native image generation |
| `GOOGLE_APPLICATION_CREDENTIALS` | Recommended | Service-account JSON path for Google Cloud TTS and Vertex AI providers |
| `GOOGLE_CLOUD_API_KEY` | No | Dedicated Google Cloud TTS API key when not using a service account |
| `GOOGLE_IMAGE_GEMINI_MODEL` | No | Gemini image-capable model name; required to enable native Gemini image generation |
| `GOOGLE_VERTEX_PROJECT` | No | Google Cloud project ID for Vertex AI providers |
| `GOOGLE_VERTEX_LOCATION` | No | Vertex AI region for Imagen or future video providers |
| `GOOGLE_IMAGE_IMAGEN_MODEL` | No | Imagen model name on Vertex AI |
| `GOOGLE_VIDEO_PROVIDER` | No | Set to `veo` to enable Veo video generation for hero scenes |
| `GOOGLE_VIDEO_MODEL` | No | Veo model name (e.g. `veo-3.0-generate-preview`) |

### Production Build

```bash
npm run build
npm start
```

### Docker

```bash
docker build -t chronos .

# Server-side secrets are provided at runtime
docker run -p 3000:3000 \
  -e GEMINI_API_KEY="your-gemini-key" \
  -e GOOGLE_CLOUD_API_KEY="your-cloud-key" \
  -e GOOGLE_IMAGE_GEMINI_MODEL="gemini-2.5-flash-image" \
  chronos
```

### Deploy to Google Cloud Run

```bash
# One-command deploy via Cloud Build
gcloud builds submit \
  --config cloudbuild.yaml \
  --substitutions \
    _GEMINI_API_KEY="your-gemini-key",\
    _GOOGLE_CLOUD_API_KEY="your-cloud-key",\
    _GOOGLE_IMAGE_GEMINI_MODEL="gemini-2.5-flash-image",\
    _GOOGLE_VIDEO_PROVIDER="veo",\
    _GOOGLE_VIDEO_MODEL="veo-3.0-generate-preview"
```

---

## How It Works

### 1. Simulation Generation
The user enters a "What if…?" question. The `/api/simulate` route sends a carefully engineered prompt to Gemini 2.5 Flash requesting structured JSON output with:
- Title, premise, summary
- Divergence point (year + description)
- 5-8 timeline events with `voiceLine` (max 15 words)
- Consequences across 4 categories
- 3-5 cinematic scenes with `voiceLine`
- 4-6 regional impacts with `voiceLine` and importance ranking

The response is validated with Zod schemas at runtime.

### 2. Documentary Narration
The narration engine (`narration.ts`) builds an interleaved sequence of steps:
- **Title → Premise → Divergence → Summary** (intro)
- **Timeline events interleaved with scenes and region highlights** (body)
- **Consequences** (analysis)
- **Finale** (conclusion)

Each step has a short `voiceLine` (max ~15 words) for punchy documentary-style spoken commentary.

### 3. AI Image Generation
After the simulation loads, `useSceneImages` progressively generates images for each scene:
- **Gemini native image generation** is attempted when `GOOGLE_IMAGE_GEMINI_MODEL` is configured
- **Imagen on Vertex AI** is attempted when `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_VERTEX_PROJECT`, `GOOGLE_VERTEX_LOCATION`, and `GOOGLE_IMAGE_IMAGEN_MODEL` are configured
- Images are server-side cached (30-entry LRU, 30-min expiry) for instant replay
- The hero scene (first) generates first; remaining scenes follow with 500ms spacing
- If all configured providers fail, CHRONOS returns structured diagnostics and renders premium placeholders instead of crashing

### 4. Voice Narration
The `useVoicePlayback` hook provides three-tier voice:
- **Google Cloud TTS** — Studio-O voice at 0.92x speed for documentary feel (MP3, cached)
- **Browser Web Speech API** — immediate fallback if TTS is unavailable
- **Timed text display** — final fallback with animated captions
- TTS audio is prefetched for all narration steps when playback begins
- Configuration failures surface actionable messages in the UI and server logs instead of generic silent 503s

### 5. Hero Video Clip
The hero scene (marked `isHeroScene: true` by Gemini, fallback to first scene) gets special treatment:
- **Veo video generation**: When `GOOGLE_VIDEO_PROVIDER=veo` and `GOOGLE_VIDEO_MODEL` are set, `useHeroVideo` sends an async request to the `/api/media/video` route. The route submits a generation request to Veo, then the hook polls for completion (up to 5 minutes). When the clip is ready, it replaces the Ken Burns storyboard in-place.
- **Ken Burns storyboard fallback**: If Veo is not configured or generation fails, `HeroVideoPlayer` shows an animated zoom/pan over the generated (or placeholder) scene image with caption overlays.
- The `HeroVideoPlayer` component handles both modes: real `<video>` playback when a video URL is available, Ken Burns animation otherwise.
- Progress bar, play/pause/replay controls, cinematic vignette effect, and animated captions are available in both modes.

### 6. Progressive Reveal
The `useNarrationSequencer` hook coordinates:
- **Voice**: Google Cloud TTS speaks each step's voiceLine (with browser fallback)
- **UI**: `applyStep()` state machine reveals elements progressively
- **Scroll**: Auto-scrolls to new content as it appears
- **Map**: Highlights regions on the world map as they're narrated
- **Images**: Scene images load progressively during narration

### 7. Follow-up Chat
After the documentary, users can ask Gemini follow-up questions about the generated timeline via the integrated chat panel.

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Landing page with featured prompts
│   ├── layout.tsx            # Root layout (Geist fonts, dark mode)
│   ├── globals.css           # Design system (gold/navy theme)
│   ├── simulate/page.tsx     # Main simulator + documentary mode
│   └── api/
│       ├── simulate/route.ts # Gemini simulation endpoint
│       ├── chat/route.ts     # Gemini chat endpoint
│       └── media/
│           ├── image/route.ts # Image generation via configured providers
│           ├── video/route.ts # Veo async video generation (generate + poll)
│           └── tts/route.ts   # Google Cloud TTS voice generation
├── components/
│   ├── DocumentaryMode.tsx   # Interleaved narrative stream + hero video
│   ├── HeroVideoPlayer.tsx   # Ken Burns animated panel with captions
│   ├── NarrationControls.tsx # Playback UI (play/pause/skip + voice engine status)
│   ├── WorldMap.tsx          # Interactive SVG world map
│   ├── ChatPanel.tsx         # Follow-up conversation
│   ├── WorldSummary.tsx      # Title + premise + summary card
│   ├── TimelineSection.tsx   # Static timeline view
│   ├── ScenesSection.tsx     # Scene cards grid with image loading states
│   ├── ConsequencesSection.tsx
│   ├── RegionsSection.tsx
│   └── ...
├── hooks/
│   ├── useNarrationSequencer.ts  # Playback orchestrator with TTS prefetch
│   ├── useVoicePlayback.ts       # TTS → browser speech → timed text
│   ├── useSceneImages.ts         # Progressive scene image generation
│   ├── useHeroVideo.ts           # Async Veo video generation with polling
│   └── useSpeechSynthesis.ts     # Web Speech API wrapper (used as fallback)
├── lib/
│   ├── gemini.ts             # Gemini client + prompt builders
│   ├── narration.ts          # Step sequence builder + state machine
│   ├── mediaConfig.ts        # Media service config (voices, endpoints)
│   ├── constants.ts          # Example prompts, section config
│   └── regionGeo.ts          # Region → ISO code mapping
└── types/
    ├── simulation.ts         # Zod schemas + TypeScript types
    └── index.ts              # Re-exports
```

---

## Creative Storyteller Category Alignment

| Judging Criteria | CHRONOS Implementation |
|-----------------|----------------------|
| **Creative use of Gemini** | Structured alternate-history generation with voiceLine narration, multimodal output (AI images + TTS voice + map + animated scenes) |
| **Storytelling quality** | Documentary-style progressive reveal with interleaved timeline/scenes/regions, Ken Burns hero clips, Google Cloud TTS narration |
| **User experience** | Two modes (Full Report + Documentary), AI voice narration, progressive image gen, hero video, interactive world map, follow-up chat |
| **Technical innovation** | Provider-aware media fallback cascade, narration state machine, Zod-validated AI output, in-memory caching, structured diagnostics |
| **Google Cloud integration** | Gemini 2.5 Flash, Cloud TTS, optional Vertex Imagen, Cloud Run deployment, Cloud Build CI/CD |

---

## Troubleshooting

### TTS 403 `PERMISSION_DENIED`

If `/api/media/tts` reports `SynthesizeSpeech` permission errors, check these in order:

1. Enable **Cloud Text-to-Speech API** in the intended Google Cloud project.
2. Enable **billing** for that project.
3. Ensure credentials are actually loaded.
4. Confirm the credentials target the same project where TTS is enabled.

Recommended setup:

- Use `GOOGLE_APPLICATION_CREDENTIALS` with a valid service-account JSON.
- Or use a dedicated `GOOGLE_CLOUD_API_KEY` for TTS.
- Do not rely on `GEMINI_API_KEY` for Google Cloud TTS.

### Image 404 due to invalid model names

CHRONOS no longer hardcodes image model IDs. If image generation still returns 404:

1. Check `GOOGLE_IMAGE_GEMINI_MODEL` for Gemini native image generation.
2. Check `GOOGLE_IMAGE_IMAGEN_MODEL` for Vertex Imagen.
3. Make sure the chosen model is documented and supported for the API and region you are using.
4. Restart the dev server after changing environment variables.

### Image generation not triggering

If images show placeholders but never start loading:

1. Open browser DevTools → Console. Look for `[useSceneImages]` log messages.
2. If you see `Starting image generation for N scenes` but no progress, the API route is failing — check the terminal running `npm run dev` for `[media/image]` errors.
3. If you see no log messages at all, the hook isn't firing. This can happen when React strict mode interferes — try a production build (`npm run build && npm start`).
4. Check that `GEMINI_API_KEY` and `GOOGLE_IMAGE_GEMINI_MODEL` are both set in `.env.local`. The route returns a configuration error if either is missing.
5. After changing `.env.local`, always restart the dev server.

### Image generation current provider configuration

| Provider | Required env vars | Endpoint |
|----------|-------------------|----------|
| **Gemini native** | `GEMINI_API_KEY`, `GOOGLE_IMAGE_GEMINI_MODEL` | `generativelanguage.googleapis.com/v1beta` |
| **Vertex Imagen** | `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_VERTEX_PROJECT`, `GOOGLE_VERTEX_LOCATION`, `GOOGLE_IMAGE_IMAGEN_MODEL` | `{location}-aiplatform.googleapis.com/v1` |

Provider order: Gemini is tried first, then Imagen. Both have independent circuit breakers (5-minute cooldown after 403/404).

### Required Google Cloud setup

For Cloud TTS:

1. Configure `GOOGLE_APPLICATION_CREDENTIALS` or `GOOGLE_CLOUD_API_KEY`.
2. Enable the Cloud Text-to-Speech API.
3. Verify billing.

For Vertex Imagen:

1. Configure `GOOGLE_APPLICATION_CREDENTIALS`.
2. Set `GOOGLE_VERTEX_PROJECT` and `GOOGLE_VERTEX_LOCATION`.
3. Enable Vertex AI in that project.
4. Set `GOOGLE_IMAGE_IMAGEN_MODEL` to a supported Imagen model.

### Hero video not generating

If the hero scene still shows a Ken Burns storyboard instead of a Veo motion clip:

1. Set `GOOGLE_VIDEO_PROVIDER=veo` and `GOOGLE_VIDEO_MODEL=veo-3.0-generate-preview` (or your available model) in `.env.local`.
2. Restart the dev server.
3. Check terminal logs for `[media/video]` messages — the route logs generate/poll requests in dev mode.
4. If you see 403 errors, ensure your Gemini API key has access to the Veo model.
5. If you see 404 errors, the model name may be incorrect — check the supported models at [Google AI Studio](https://aistudio.google.com/).
6. Video generation is optional — if not configured, the Ken Burns storyboard provides a cinematic experience without any external video API.

### Switching providers safely

1. Keep provider model names in environment variables, not in source code.
2. Configure only providers you actually have access to.
3. Let CHRONOS fall back to placeholders and captions when a provider is unavailable.
4. Watch the development startup diagnostics and the structured route errors for the exact root cause.

---

## License

MIT

