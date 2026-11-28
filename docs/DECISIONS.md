# Architecture Decision Records

## ADR-001: Next.js App Router

- **Date**: 2024
- **Status**: Accepted
- **Context**: Choosing a React framework for a full-stack app with API routes.
- **Decision**: Use Next.js 16 App Router.
- **Rationale**: Native React Server Components, built-in API routes, excellent TypeScript support, strong ecosystem.
- **Consequences**: Requires learning App Router conventions; some client-side patterns differ from Pages Router.

## ADR-002: Prisma + SQLite (Dev) / PostgreSQL (Prod)

- **Date**: 2024
- **Status**: Accepted
- **Context**: Need a database that works locally without setup and scales in production.
- **Decision**: Prisma ORM with SQLite for development and PostgreSQL for production.
- **Rationale**: Zero-config local dev with SQLite; PostgreSQL is the production standard. Prisma provides type-safe queries and easy schema migrations (push-based).
- **Consequences**: No migration files; schema is pushed directly. SQLite has limitations (no full PostgreSQL feature parity), but the schema is simple enough.

## ADR-003: JWT Auth with HttpOnly Cookies

- **Date**: 2024
- **Status**: Accepted
- **Context**: Need server-side authentication without client-side token storage.
- **Decision**: JWT sessions via `jose`, stored in HttpOnly SameSite=Lax cookies.
- **Rationale**: Secure by default (no XSS token theft), no client-side storage, 7-day expiry.
- **Consequences**: No token refresh mechanism; 7-day sessions. No revocation list (stateless JWT).

## ADR-004: Vercel AI SDK for AI Features

- **Date**: 2024
- **Status**: Accepted
- **Context**: Need streaming AI chat and structured output for exam prep.
- **Decision**: Use `ai` (Vercel AI SDK) + `@ai-sdk/anthropic`.
- **Rationale**: First-class Next.js integration, streaming support, structured output helpers.
- **Consequences**: Tied to Vercel AI SDK API; model changes require code updates.

## ADR-006: Groq as AI Tutor provider + grounding knowledge base

- **Date**: 2026
- **Status**: Accepted
- **Context**: The AI Tutor needs a fast, cost-effective LLM and must answer from a curated, exam-accurate knowledge base rather than free-form model knowledge.
- **Decision**: Use `@ai-sdk/groq` with `llama-3.3-70b-versatile` for `/api/ai/tutor`, grounded by keyword-retrieval over a curated knowledge base (`frontend/lib/data/knowledge-base.ts`).
- **Rationale**: Groq offers high-throughput, low-latency inference at low cost; the curated KB keeps answers aligned with the BCS/Bank syllabus and exam patterns. Retrieval is deterministic and dependency-free (no vector DB or embedding service needed at this stage).
- **Consequences**: Model quality is tied to Groq's Llama lineup; if grounding precision becomes a bottleneck, swap the retrieval layer for embeddings (e.g., pgvector on the Railway Postgres) without changing the route interface.

## ADR-008: Global AI assistant for the tutor (drop KB grounding)

- **Date**: 2026
- **Status**: Accepted (supersedes the KB-grounding part of ADR-006)
- **Context**: Live testing showed the tutor answered simple factual questions (e.g., "What is the capital of Bangladesh?", "What is the liberation date of the USA?") incorrectly. Root cause: the KB-grounding system prompt told the model to treat retrieved entries as its primary source, so it anchored to weak/irrelevant matches instead of its own knowledge. Additionally, `llama-3.3-70b-versatile` and `groq/compound` proved flaky/unavailable on the account; the account's curated model list includes `openai/gpt-oss-120b` (reliable, strong reasoning).
- **Decision**: `/api/ai/tutor` is now a **global assistant** — `openai/gpt-oss-120b`, exam-focused persona, no KB injection, `maxTokens: 2048`, `X-AI-Source: groq`/`mock`. The `knowledge-base.ts` module stays as a tested reference data module but is not used by the tutor.
- **Rationale**: The model already knows stable exam facts accurately (verified 5/5 on spot-checked questions without KB); removing the KB eliminates a source of systematic error with zero infrastructure cost.
- **Consequences**: Answers reflect model knowledge, not a curated syllabus. Groq is inference-only (no web search), so live/current facts would require a separate search provider (Tavily/Exa/Brave/Bing) later. No "no-mistakes" guarantee exists for any LLM; accuracy is best-effort.

## ADR-009: Web-search grounding via Tavily

- **Date**: 2026
- **Status**: Accepted
- **Context**: Groq is inference-only and cannot search the web; the user wants the tutor's factual answers grounded in live results to reduce factual slips (e.g., a hallucinated date).
- **Decision**: When `TAVILY_API_KEY` is set, `/api/ai/tutor` searches Tavily's REST API (`https://api.tavily.com/search`, basic depth, top 5 results) for the latest user message and injects the snippets into the system prompt as the primary source for factual claims (`X-AI-Source: groq+web`). `searchWeb()` lives in `app/api/ai/_search.ts`, returns an empty block on any failure/timeout, and uses a plain `fetch` — **no new npm dependency** (per dependency rules).
- **Rationale**: Live snippets are directly relevant to the user's question (unlike the curated KB), giving the model verifiable facts and source URLs. Graceful fallback keeps the endpoint reliable when the key is missing or Tavily is down.
- **Consequences**: Requires a free Tavily key and one external call per tutor request (adds latency, up to ~10s capped by `AbortSignal.timeout`). Free tier ≈ 1000 queries/month. Web grounding cannot guarantee zero errors, only materially fewer factual mistakes.

## ADR-010: Real-data dashboard redesign (no mock/filler data)

- **Date**: 2026
- **Status**: Accepted
- **Context**: The dashboard (Home, Progress, NotificationCenter) rendered hard-coded, static data (fake 91.6 points, fake rank/exams, fabricated subject trends, `+0%` trends, static notifications/badges, a hard-coded exam banner). The user requires that all dashboard data come from the real database and reflect the user's actual progress.
- **Decision**: The dashboard is rebuilt as a "mission control" surface fed exclusively by real endpoints: `/api/dashboard-stats` (now includes real 7-day `activity` from `QuestionAttempt`, plus `flashcardsReviewed` and `aiQuestionsAsked`), `/api/subject-reports` (fake `trend` field removed), `/api/exam-schedule` (new public route backed by a new `ExamSchedule` model seeded from real published dates, e.g. BCS Preliminary 51st on 2026-11-15), `/api/mock-test/results` (new auth route returning real `MockTestResult` history), `/api/study-plan`, `/api/daily-quiz` and `/api/notifications` + `/api/notifications/:id/read` + `/api/badges`. DailyQuizWidget now submits to `/api/daily-quiz/submit` (real grading + points) instead of computing fake XP locally. The store's fake `totalPoints: 91.6` default was removed and the storage key versioned (`9th_grade_ai_store_v2`) to discard stale persisted values.
- **Rationale**: Progress should be measured by what the user actually did; fabricated numbers destroy trust in an exam-prep product and make the product non-demoable against real data.
- **Consequences**: Dashboard sections render graceful empty states when a user has no data yet. `ExamSchedule` is a new model — see `docs/DATABASE.md`; new endpoints are documented in `docs/API.md`.

## ADR-011: Production-grade AI architecture (authenticated, provider-abstracted, persistent)

- **Date**: 2026
- **Status**: Accepted
- **Context**: The AI surface had drifted from production standards: the tutor UI was a hard-coded keyword mock that never called the real API, `_search.ts` was an orphaned Tavily module, the app was the only client of the solver route, `aiQuestionsAsked` was dead in `UserProgress`, there was no rate limiting per user, and no persistence, memory, usage tracking, or evaluation loop existed. The spec (46 parts) required real streaming, model abstraction, learning memory, and modern UX.
- **Decision**: Build a **real AI domain layer** at `backend/ai/` (providers, prompts, context engine, memory store, conversation persistence, usage ledger, tools, validation) behind thin, authenticated `app/api/ai/*` route handlers. Key choices:
  - **Provider abstraction** (`backend/ai/providers/`): a `ModelRouter` (`resolveModel`/`resolveModelCandidates`) maps task → ordered provider candidates. Groq `openai/gpt-oss-120b` primary for tutor/assistant (fast, free-tier), Anthropic `claude-sonnet-4-6` for solver (+ vision), clearly-labelled `MockProvider` last resort. `withFailover` tries each candidate per-request on provider error, so a single-provider outage degrades gracefully instead of erroring. A best-effort response cache (`backend/ai/infrastructure/ai-cache`, in-memory or Redis) serves repeated questions as `source: "cache"`. No component knows the provider.
  - **Authenticated + persistent**: AI endpoints require a session; every conversation is owned by a user and stored in `AIConversation`/`AIMessage`. Streaming persists the assistant message + usage after `done`.
  - **Learning memory** (`AIMemory`): written only by the application layer (never raw model output), keyed `[userId, type, key]`.
  - **Intent routing** (`detectIntent`): deterministic keyword routing (quiz/plan/explain/…) with client override — no LLM-in-the-loop for routing.
  - **Structured output validation** for solver/assistant JSON; system prompts versioned in `backend/ai/prompts/`.
  - **Typed client service layer** (`frontend/lib/services/ai/*`) + a launcher (`frontend/lib/ai-launcher.ts`) so any surface can hand off to the tutor.
  - **User-aware rate limiting** (per-user + daily quota, `backend/rate-limit.ts`).
- **Rationale**: Extends the repo's existing seams (App Router routes → `backend/services` → Prisma, `AppError`, `toHttpResponse`, security headers) rather than inventing a parallel architecture. Additive DB models keep the schema compatible. Real streaming + persistence make the product demoable and give an evaluation loop via `AIUsage` + `AIFeedback`.
- **Consequences**: No isolated AI database — AI tables reference the existing `User`/`Subject`/`Topic`. In-memory rate limit is single-instance; multi-instance serverless must swap for a shared store behind the same surface. Schema additions must be pushed (`npm run db:push`). Legacy hard-coded mock tutor UI is replaced by the real workspace.

## ADR-0012: Hero black hole — raw WebGL, no 3D dependency

- **Date**: 2026-08
- **Status**: Superseded (see ADR-0014)
- **Context**: The landing hero needed to read as a "next-level AI product": a realistic 3D black hole with a lensed accretion disk and a true event horizon. Initial request also named "UI/UX pro" (not a real npm package) and a UI component kit.
- **Decision**: Render the black hole with **raw WebGL** (a hand-written vertex/fragment shader in `frontend/components/landing/BlackholeCanvas.tsx`) — no `three`, `@react-three/fiber`, or `@react-three/drei`. Photon paths are integrated with the standard bending acceleration `a = -1.5·h²·p/r⁵`; the event horizon swallows captured rays, disk crossings emit temperature-graded + Doppler-beamed light, and surviving rays sample a procedural starfield (producing the Einstein-ring arcs). Quality is governed by the existing `useVisualQuality` / `useMotionCapabilities` hooks: reduced/low tiers render a single static frame at low resolution and never loop. A WebGL-unavailable fallback paints a calm radial void.
- **Rationale**: A realistic black hole is a shader problem, not a Framer Motion problem; `framer-motion` is already installed (v13) and still drives the copy entrance + Magnetic CTAs, but cannot bend light. Three.js would add ~150 kB+ for a single fullscreen shader we fully control by hand. This honors the repo's "no dependency without justification" rule (see ADR-0007/0009) and keeps the client bundle lean.
- **Consequences**: Must be maintained as GLSL, not a scene-graph. If richer 3D surfaces (interactive 3D subjects, orbit controls) are needed later, revisit `three` + `react-three-fiber` behind a measured ADR. `KnowledgeField.tsx` is now unused by the hero but retained as a tested canvas utility.

## ADR-0014: Living Milky Way galaxy — Canvas2D procedural barred spiral

- **Date**: 2026-09
- **Status**: Accepted
- **Context**: The black hole hero (ADR-0012) was visually impressive but semantically disconnected from the product's "knowledge universe" metaphor. The brief called for a cinematic, physically convincing barred spiral galaxy (Milky Way-inspired) that communicates: real galaxy → alive motion → intelligent learning system, with the metaphor hidden beneath realism. The existing `KnowledgeField.tsx` (a neural-mesh particle field) was the starting point but suffered from visible network topology, synthetic particle feel, and rigid rotation.
- **Decision**: Refactor the hero visual into a **living barred spiral galaxy** using **Canvas2D only** (no Three.js, no WebGL shaders beyond Canvas2D). Implementation:
  - Procedural generation: bulge (boxy/peanut), central bar (ansae), 4 density-wave arms, exponential old disk, sparse halo, star-forming clusters.
  - Stellar populations with astrophysically inspired colors (warm bulge/bar, blue-white arms, gray-blue halo), realistic brightness distribution (66% dim, 18% medium, 13% bright, <3% luminous).
  - Dust lanes as dark alpha blobs on trailing edges; emission nebulae at star-forming clusters.
  - True 3D depth via camera inclination (~22°), perspective projection, depth-based size/alpha shading.
  - Differential rotation (inner fast, outer slow), local turbulence, slow density-wave phase evolution — no rigid rotation.
  - Cinematic 6.5s intro revealing the galaxy from core → arms → dust → nebulae.
  - Weak-spot events (dim → blue star-formation bloom → settle) and slow luminosity riders replace the old "progress dot."
  - Adaptive quality tiers (ultra/high/medium/low/static) with FPS governor that demotes at runtime.
  - Static SVG fallback for reduced motion / WebGL-unavailable.
- **Rationale**: Canvas2D with precomputed typed arrays, instanced sprite draws (`drawImage`), and a single RAF loop delivers 60 FPS on desktop / 45+ on mid-range / 30+ on low-end with 1500 stars + dust + nebulae. Zero per-frame allocations, no React state in the render loop, clean React ↔ renderer seam. No new dependencies — honors the dependency-minimization rule. The galaxy reads as astronomical photography, not a particle system.
- **Consequences**: `KnowledgeField.tsx` is now the React wrapper around `GalaxyRenderer` (new modules: `GalaxyGenerator`, `GalaxyMotion`, `GalaxyQuality`, `GalaxyFallback`, `StarField`, `DustField`, `GalaxyTypes`, `GalaxyRandom`). The old neural-mesh code is removed. `BlackholeCanvas.tsx` remains in the repo but is no longer used by the hero.

## ADR-0013: Hero UI — keep the bespoke component system (no shadcn/Radix migration)

- **Date**: 2026-08
- **Status**: Accepted
- **Context**: The same request asked for "a UI component kit (e.g. shadcn/ui, Radix)". The repo already ships a bespoke, token-driven system (`Button`, `MotionText`, `Magnetic`, `AuroraOrb`, `KnowledgeField`) under `frontend/components/{ui,landing}` with Tailwind v4 tokens.
- **Decision**: Do **not** install shadcn/ui or a sweeping Radix migration. The black hole hero is built entirely from existing primitives. If a specific accessible primitive is later required (e.g. a focus-trapped dialog/popover the hero does not need), add the single `@radix-ui/react-*` package behind a targeted ADR rather than forking the whole system.
- **Rationale**: A full component-kit migration would duplicate the existing design language, risk breaking the established test contracts (`tests/LandingExperience.test.tsx`, etc.), and contradict the dependency-minimization rule. The chosen "raw WebGL, no deps" path already signals a preference for minimal dependencies.
- **Consequences**: Visual cohesion stays in one system; future primitive needs are incremental and justified.

## ADR-005: Tailwind CSS v4

- **Date**: 2024
- **Status**: Accepted
- **Context**: Need a utility-first CSS framework with design tokens.
- **Decision**: Tailwind CSS v4 with CSS variable design tokens.
- **Rationale**: Latest version, improved performance, CSS-first configuration.
- **Consequences**: Some v3 plugins may not be compatible; documentation may lag.

## ADR-006: Mock AI Fallback

- **Date**: 2024
- **Status**: Accepted
- **Context**: Developers need to run the app without an Anthropic API key.
- **Decision**: Return clearly-labelled mock responses (`source: "mock"`) when `ANTHROPIC_API_KEY` is unset.
- **Rationale**: Zero external dependencies for local dev and CI.
- **Consequences**: Mock responses are not realistic; developers may forget to set the API key.

## ADR-007: Path Aliases

- **Date**: 2024
- **Status**: Accepted
- **Context**: Clean imports across frontend, backend, and tests.
- **Decision**: `@/*` → `frontend/*`, `~backend/*` → `backend/*`, `~tests/*` → `tests/*`.
- **Rationale**: Clear ownership of code by layer; avoids deep relative imports.
- **Consequences**: Requires `tsconfig.json` paths configuration; some tools may not resolve aliases automatically.

## ADR-008: Dependency-Free Markdown Renderer for AI Responses

- **Date**: 2026-08
- **Status**: Accepted
- **Context**: AI chat replies contained raw Markdown asterisks (`**`, `****`) that rendered as broken
  text; a renderer was needed without adding a runtime dependency.
- **Decision**: A small custom renderer in `frontend/components/chat/Markdown.tsx` handles the
  Markdown subset models actually emit (bold, italic, code, fenced blocks, headings, lists,
  blockquotes, links, dividers) and strips decorative asterisk noise. `react-markdown`/`remark-gfm`
  were considered and rejected.
- **Rationale**: Keeps the client bundle lean (no ~40 kB dependency), full control over noise
  cleanup and theming, and avoids depending on an ecosystem package for a small, fixed feature set.
- **Consequences**: If richer Markdown (tables, task lists, footnotes) is ever required, migrate to
  `react-markdown` + `remark-gfm` behind the same `Markdown` component API.

## ADR-0007 — Rate limiting: interface-first, Redis prepared not installed (Phase 8)

**Decision.** Rate-limit state lives behind `RateLimitStore`
(`backend/infrastructure/cache/rate-limit-store.ts`). Default implementation is
in-process fixed-window (`rate-limit-memory.ts`), byte-compatible with the legacy
limiter. A Redis-compatible store (`rate-limit-redis.ts`) ships with an INJECTED
minimal client (`incr` + `pexpire`) — no vendor SDK dependency exists until adoption.

**Activation path** when distributed limits are required:
1. `npm i ioredis` (justified at that moment by a real multi-instance deployment).
2. In `infrastructure/cache/index.ts`, construct
   `new RedisRateLimitStore(new Redis(process.env.REDIS_URL))` when `REDIS_URL` is set.
3. Until then, setting `REDIS_URL` without the package throws a loud
   `CONFIGURATION_ERROR` — silent fallback to per-instance memory would make
   instances enforce different limits.

**Consequences.** Zero unused dependencies today; one-file activation tomorrow;
misconfiguration fails loudly instead of degrading silently. Daily AI quotas gain a
DB-authoritative backstop (`AIUsage` ledger) on memory stores, closing the
counters-die-on-deploy gap flagged in the scalability audit (B1).

## ADR-0009 — Distributed rate limiting activated (ioredis installed)

**Date**: 2026-08
**Status**: Accepted (supersedes the activation path in ADR-0007)
**Context**: Pre-launch audit found that per-process in-memory counters are
effectively unenforced on serverless (Vercel): every warm instance keeps its own
map, multiplying login brute-force and AI budgets by the instance count. The
Redis store existed behind an injected-client interface but was deliberately
unwired.
**Decision**: `ioredis` is now a runtime dependency. When `REDIS_URL` is set,
`infrastructure/cache/index.ts` constructs `RedisRateLimitStore` and wraps it in
a fail-open decorator: if Redis is unreachable, requests are allowed and the
failure is logged (`rate_limit_store_unavailable`) rather than 500-ing every
auth/AI endpoint. Without `REDIS_URL`, behavior is unchanged (in-memory store).
**Rationale**: Shared counters are required for limits to mean anything on a
multi-instance platform; failing open preserves availability during cache blips
while bcrypt cost, token revocation, and the DB-backed AI usage ledger still
protect the endpoints.
**Consequences**: One new runtime dependency, justified by launch security.
Operators MUST set `REDIS_URL` in production (e.g., Upstash) for rate limits to
be enforced across instances; the `.env.local.example` documents this. The
in-memory map remains for dev/test and single-instance self-hosting.

## ADR-0010 — SMTP+Resend transactional email transport (nodemailer)

**Date**: 2026-08
**Status**: Accepted
**Context**: Email verification was non-functional in production because the
`9th-grade-ai` Vercel project had no `RESEND_API_KEY` and no SMTP config, so
`hasEmailTransport()` returned `false` and every account auto-verified without
ever receiving a real confirmation email. The product needs a genuine, working
verification email path.
**Decision**: `backend/lib/email.ts` now resolves a transport by priority —
SMTP (when `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS` are set via `nodemailer`),
else Resend (`RESEND_API_KEY`), else none. `hasEmailTransport()` reflects the
resolved transport. SMTP is preferred because a free Gmail App Password (or any
free provider) delivers real mail at $0 with **no custom domain**, unlike Resend
which needs a verified sending domain for production use.
**Rationale**: Email delivery is a hard infrastructure requirement that no
library-free code can satisfy; a $0, no-domain transport is the only way to get
real verification mail flowing without a paid plan or a custom domain. `nodemailer`
is pure-JS, dependency-free, and the de-facto Node SMTP standard.
**Consequences**: One new runtime dependency (`nodemailer`) + dev types, justified
by the launch requirement for working email verification. When no transport is
configured, the app keeps the documented auto-verify fallback so accounts are never
locked out. Operators must set SMTP (or `RESEND_API_KEY`) env vars for real delivery
— see `docs/EMAIL.md`.

## ADR-0011 — Bundle analyzer for performance instrumentation

**Date**: 2026-09
**Status**: Accepted
**Context**: The audit (docs/PERFORMANCE-OPTIMIZATION.md) found several large
unprofiled shared client chunks (196–245 KB) whose contents are unknown. Before any
chunk trimming or dependency surgery we need a way to see *what* ships in each chunk.
Webpack tooling is required only during analysis, not at runtime.
**Decision**: Add `@next/bundle-analyzer` as a **devDependency** (16.3.4, matching
Next 16.3.1) and wrap the existing `withPWA(...)` config so treemaps emit only when
`ANALYZE=true` (the existing `npm run analyze` script). Opt-in only.
**Rationale**: It is dev-only, zero runtime cost, and its output ("client.html" /
"edge.html" / "nodejs.html") is the source of truth for the §3 Phase 0 chunk-profile
and the §5 baseline table. It composes cleanly with next-pwa because it wraps the
final config object. Tying it to the existing `ANALYZE=true` env flag means normal
CI/prod builds are byte-identical to before.
**Consequences**: One dev-only dependency added; `.next/analyze/*.html` artifacts
are generated on analysis builds (gitignored, see §5 note). Reject the Perf-budget
CI gate and all chunk trimming until the baseline treemaps are captured.

## ADR-0012 — Committed client-JS perf-budget gate

**Date**: 2026-09
**Status**: Accepted
**Context**: ADR-0011 gave us bundle treemaps, and the Phase 0 plan requires a CI
gate so the initial-JS footprint can't silently regress. Sentry client (~285 KB
parsed / 92 KB gzip) and Next runtime (~663 KB / 198 KB) dominate the base floor,
but chunk content-hashes rotate every build, so gating on chunk *names* is fragile.
**Decision**: Add `scripts/perf-budget.ts` + `npm run perf:baseline` /
`npm run perf:check`. The gate parses `window.chartData` from the analyzer output
and fails (exit 1) on: (a) any tracked namespace (Sentry, framer-motion,
next-runtime, first-party) regressing >5% parsed vs the committed baseline,
(b) any single asset exceeding the 90 KB gzip ceiling, or (c) aggregate Sentry
gzip exceeding its 92 KB ceiling. The baseline lives in **committed**
`docs/perf/client-baseline.json` (not `.next/`, which is gitignored) so CI can
diff a fresh build against a reviewed reference rather than whatever it just made.
**Rationale**: Bucketing by stable module namespace survives hash rotation, keeps
the working data in the committed doc tree, and gives actionable gzip numbers.
Absolute ceilings stop the baseline being silently re-baselined upward; the
relative namespace check catches smaller, subtler regressions.
**Consequences**: One dev-only script + two npm scripts + a committed JSON
baseline. Operators must re-run `npm run perf:baseline` only on a deliberate,
reviewed footprint change — never to hide a regression. CI should run
`npm run perf:check` on the analyze build.

## ADR-0013 — Sentry client: error-monitoring only (drop replay + browser tracing)

**Date**: 2026-09
**Status**: Accepted
**Context**: The perf-budget baseline showed Sentry client at ~285 KB parsed /
92 KB gzip across chunks `93` (SDK core) and `4a7b0c69` (`@sentry/replay`, 121 KB
parsed / 38 KB gzip). The replay chunk was verified in the **eager preload set of
every route** (served HTML test on a static page) because `SentryClientProvider`
runs in the root layout — so 100% of users downloaded the session-replay runtime
even though only 10% of sessions were recorded (`replaysSessionSampleRate: 0.1`).
`browserTracingIntegration` additionally shipped browser-tracing/metrics
instrumentation (`browserMetrics`, `webVitalSpans`).
**Decision**: Trim `frontend/lib/sentry.tsx` to error-monitoring only:
- Remove `replayIntegration` + `replaysSessionSampleRate` /
  `replaysOnErrorSampleRate` (deletes the 121 KB replay runtime).
- Remove `browserTracingIntegration` + `tracesSampleRate` (deletes the browser
  tracing/metrics instrumentation).
- Remove the unused `onRouterTransitionStart` export.
- Keep `@sentry/nextjs` `Sentry.init` for error events + breadcrumbs + context;
  keep the `beforeSend` dev-gating.
Server-side HTTP tracing in `instrumentation.ts` is untouched (it adds zero
client-bundle cost) and still provides backend latency visibility.
**Rationale**: Session replay was the single largest removable blob on the initial
payload of every page, and replay is masked (`maskAllText`, `blockAllMedia`) so its
diagnostic value on this text-heavy dashboard is limited. Removing it cut the
Sentry client to **~156 KB parsed / 50.3 KB gzip (~45%)**, and the replay code was
verified absent from the built chunks afterward. Chosen as the **max trim** via
review (option: drop replay + tracing).
**Consequences**: No more session replay or per-route browser performance tracing /
web-vitals spans. Error monitoring, breadcrumbs, and app context remain. Re-enable
either feature deliberately if observability needs outweigh the ~121 KB replay /
~25-35 KB tracing per-page cost. Re-captured `docs/perf/client-baseline.json` and
wired `npm run perf:check` into CI (`.github/workflows/ci.yml` `perf` job) so the
gate now guards Sentry regressions on every push/PR.

## ADR-0014 — Wire perf-budget gate into CI

**Date**: 2026-09
**Status**: Accepted
**Context**: ADR-0012 created the gate but it only ran manually; nothing stopped a
Sentry/bundle regression landing on `main`.
**Decision**: Add a `perf` job to `.github/workflows/ci.yml` that builds with
`ANALYZE=true` (`npm run perf:check`) and fails on regression; it runs in parallel
with the existing `test` job and uploads the analyzer treemaps as an artifact on
failure for triage.
**Rationale**: The gate is cheap (one build) and the whole point of a committed
baseline is CI enforcement; a parallel job keeps it off the critical path of the
slower integration suite.
**Consequences**: Every push/PR to `main` now enforces the Sentry ceiling and
namespace regression tolerances automatically.

## ADR-0015 — Question-bank import gate + one-time cleanup sweep

**Date**: 2026-09
**Status**: Accepted
**Context**: The application database held 2,700 MCQs, of which a material share
were unusable: broken Unicode (visual-order / cluster-split Bengali from OCR,
replacement chars, mojibake, control chars), structurally invalid rows (<4
options, empty options, answers matching no option), and ~279 rows with no
explanation. A forensic audit (`scripts/qb-forensics/index.ts`) finally
quantified the damage, but there was no single, enforced rule for "may this MCQ
enter the database?" — the seeder and the BCS importer both had weak ad-hoc
checks, so a clean sweep would have been undone by the next reseed.
**Decision**:
- Introduce **`scripts/qb-forensics/import-gate.ts`** — one pure, side-effect free
  gate (`scanMca`) that is the single source of truth for importability. FATAL
  reasons reject a record outright (replacement char / mojibake / double-encoding
  / control chars / visual-order Bengali / mangled header / option-markers in
  options / <4 options / empty question-option-answer / answer matches no option /
  empty explanation, an explicit question-bank policy). NON-FATAL issues (non-NFC
  composition, non-standard spaces, BOM) are auto-normalized and the record is
  imported using the normalized content. ZWJ/ZWNJ are preserved.
- **Wire the gate into every import path so reseeds can never re-add removed
  content**: `scripts/seed-questions.ts` (subject-wise corpus) and
  `scripts/import-bcs-exams.ts` (BCS JSON, which carries explanations on all
  120 records). Both also enforce a **GLOBAL duplicate identity** — normalized
  (question | correctAnswer | explanation) — across the whole database, skipping
  would-be INSERTs that collide while refreshing existing rows in place.
- **`scripts/clean-broken-questions.ts`** sweeps the live database with the same
  gate: dry-run by default (writes `scripts/qb-forensics/artifacts/cleanup-plan.*`),
  `--yes` = pg_dump backup (reuses `backupDatabase`) + transactional deleteMany,
  `--verify` = post-clean invariant check. Removal reasons: UNICODE_CORRUPTION,
  STRUCTURAL_BROKEN, EMPTY_EXPLANATION, DUPLICATE (oldest row kept). Deletes
  cascade to Bookmarks / UserQuestionProgress and SetNull on QuestionAttempt
  (both verified against `schema.prisma`).
- **Raw corpus stays untouched**: `database/data/ques/*.txt` and
  `bcs_questions.json` are sources, not sinks — the DB + seed guard is the
  authoritative, clean layer.
**Rationale**: The gate is deliberately shared so "forensic classification",
"cleanup decision", and "import policy" can never drift apart. Running the
corruption checks against fully *normalized* field values (BOM / NBSP /
composition applied first) means harmless file artifacts are salvaged while true
corruption still fails.
**Consequences**: Gate-on-reseed is idempotent with the cleanup: the sweep
removes 293 rows (2,700 → 2,407); future reseeds hold the line, rejecting any
returning broken MCQ and silently skipping global duplicates. `npm run db:seed`
/ `db:seed-questions` now log rejected counts per source. Also fixed a latent
bug: `hasNonStandardSpace` used a stateful `/g` regex, so boolean checks now use
a non-global copy in `scripts/qb-forensics/unicode.ts`.

Addendum (2026-09): two gate extensions made while importing the Bangla
Grammar **সমাস** folder file (`database/data/ques/বাংলা ভাষা ও সাহিত্য/ভাষা/সমাস/`):
- **`FOREIGN_SCRIPT`** (fatal): rejects glyphs from sibling Indic scripts
  (Devanagari/Gurmukhi/Tamil/etc.) smuggled into Bangla text — the OCR
  glyph-substitution mode that passes `VISUAL_ORDER_BANGLA` (e.g. Devanagari
  क ि inside "কোकिलकণ্ঠী" and Sinhala න substituting for Bangla ন). The shared
  daṇḍa "।" and script digits are excluded — they legitimately appear in Bangla.
- **English `Ans.` answer marker** + **strict letter resolution**: the shared
  parser now accepts `Ans.` alongside `উত্তর:` (case-insensitive), and a
  letter-answer only resolves to its option when it unambiguously points at one
  (bare letter, or a remainder that IS the option). Multi-answer / contradictory
  answers ("ক,গ (উভয়ই)", "খ বা ঘ. …") are kept raw and rejected by
  `ANSWER_MISMATCH` instead of silently forcing a wrong option.

## ADR-0xx: KaTeX for book-exact math rendering (Math MCQs)

- **Date**: 2026-09-28
- **Status**: Accepted
- **Context**: Math MCQs (BCS database/data/ques/Math/*.txt, Bank database/data/Bank/Math/*.docx with OMML equations) were linearized to Unicode plain text and rendered as plain text. Readable but not book-exact: stacked fractions, roots, superscripts lost print layout.
- **Decision**: Store real math as inline LaTeX ($...$) and render with katex. New MathText/RichText renders $...$ via katex.renderToString({ throwOnError: false }); OMML converts to LaTeX (m:f -> frac, m:sSup -> ^{}, m:rad -> sqrt); legacy Unicode math migrated by scripts/qb-forensics/unicode-math-to-latex.ts.
- **Rationale**: KaTeX is dependency-light, SSR-safe (string render), offline-capable, accessible, keeps questions searchable — unlike equation screenshots. Alternatives rejected: MathJax (heavier, slower), images (not searchable, blurry, manual work).
- **Consequences**: katex + katex.min.css ship to client bundle; LaTeX re-imports upsert by existing sourceKeys (reversible).

## ADR-0xx: Single canonical math pipeline (production math typesetting)

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: The KaTeX ADR above left conversion logic scattered: the core
  converter lived in `scripts/qb-forensics/unicode-math-to-latex.ts` (imported
  ad-hoc by seed/import scripts), AI output passed through raw, `MathText`
  handled only `$...$`, and no validation or preservation checking existed.
- **Decision**: One canonical layer — `frontend/lib/math/canonical-math.ts`
  (pure, client+server safe) fronted server-side by `backend/services/math.ts`.
  Contract: `$...$` inline + `$$...$$` display LaTeX; Unicode accepted as input,
  never as storage. All ingestion (seed-math, import-bank-math-indices,
  upgrade-math-to-latex, AI validation in `backend/ai/validation/outputs.ts`,
  manual/admin) converges here. Strict rules: never auto-fraction ambiguous
  `a/b`, never store escaped/triple/nested delimiters, preservation failures
  (`LOST_*`) reject the row instead of persisting silently. No new dependencies
  (reuses `katex`, existing converter core).
- **Rationale**: A single boundary makes math idempotent, testable, and
  future-proof (DOCX/TXT/AI/manual all share normalize → validate → preserve →
  MCQ-check). Pure module avoids client/server duplication without leaking
  secrets (`backend/services/math.ts` intentionally omits `server-only` so tsx
  scripts can reuse it).
- **Consequences**: Migration dry-run on 2026-09-29: 2292 Math rows scanned,
  38 converted, 0 rejected. `MathText` renders `$$...$$` display blocks with
  `data-math-error` diagnostics; textbook KaTeX styling lives once in
  `app/globals.css`. Tests: `tests/math-canonical.test.ts` (44),
  `tests/math-visual-fixture.test.tsx` (19).

## ADR-0xx: Book-style fractions + corruption healing (math migration II)

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: After the canonical pipeline, ~700 Math rows still showed inline
  `a/b` prose fractions and ~90 fields carried legacy span corruption
  (`($..$)^{n}$` splits, `√[..]` brackets, `log\_x`, vulgar `½`, `³ᐟ₂`,
  `textbackslash` artifacts), rendering as flat text instead of book equations.
- **Decision**: Extended the canonical layer with deterministic-only repairs:
  number/number and explicitly-grouped fractions stack to `\frac`
  (word/word alternatives, dates, fiscal years, `1/2x`, `a/b+c` never convert);
  frozen span splits fuse; `log` binding is preserved (`log 5/(…)` →
  `$\frac{\log 5}{…}$`, never `log·(…)`); Bengali-word/`π` bases wrap in
  equation context; preservation checker accounts consumed slashes/parens.
  Triage-driven: every new rule was proven by DB sampling; 10 over-eager rows
  were restored from backup and the rule narrowed (never delete `$`s).
- **Consequences**: 2292/2292 rows canonical and fixpoint-clean (re-run = 0
  changes), 0 rows rejected, 0 regressions introduced (backup-verified).
  Exactly 1 row (id 39242, nested `[$\log_{2}$(x - $2)]^{2}$`) remains for
  manual review — deleting `$`s there would destroy information. Practice tab
  and all surfaces render the healed equations via the shared
  RichText → MathText → KaTeX chain with no per-page changes.

## ADR-0xx: Algebraic fractions, logs, span-fractions (math migration III)

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: Practice-tab equations still showed inline divisions
  (`(80 × 100) / 125`, `x / 19`, `($R^{2}$/100)%`, `$A_{4}$/$A_{2}$`,
  `1/$x^{3}$`, bare `log 5`) because the year guard counted total digits,
  letter operands needed `=`, span-adjacent slashes were unreachable after
  span splitting, and bare logs had no rules.
- **Decision**: Year guard matches only contiguous 19xx/20xx runs (bypassed
  when `= number` follows: `২০২৮/১৬৯ = ১২`); decimal tokens supported;
  equation letter/number (`x/19`), single-letter/number without `=`
  (`x / 19`), span-adjacent (`$x^{2}$/y`, `$A$/$B$`), and in-span `π`
  fractions stack; caret adjacency aborts (`x^2/y` via caret-then-span);
  bare `log`/`ln` upright with complete arguments only (`log table`,
  `log on`, `catalog`, `Mr./X`, `Q2/3` never match); quoted `'x/z'` left raw.
  Two live bugs fixed mid-pass: prose absorption into groups and nested-slash
  doubling (overlap guard), both proven by DB audit before apply.
- **Consequences**: +340 rows healed this pass; corpus-wide triage holds at
  exactly 1 manual-review row (id 39242) with 0 introduced regressions.
  Practice tab serves the healed text verbatim via `/api/questions`
  (2-minute query cache only) through RichText → MathText → KaTeX.

## ADR-0xx: Bare-equation wrapping (math migration IV)

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: Topic audit showed 417 BCS rows with `=` but zero `$` spans —
  plain arithmetic (`৩x + ২x = ৯০`, `৫ = ৬(১)-১`) the pipeline decorated
  around but never wrapped, so KaTeX never typeset it. Practice tab showed a
  mix of textbook equations and flat prose arithmetic.
- **Decision**: Conservative `wrapMathExpressions` as the final pipeline
  stage: wrap chunks containing `=`/`⇒`/`∴` built only from math tokens
  (Bengali letters always break chunks, so pure-Bengali equalities stay
  prose); balanced brackets required with edge punctuation preserved outside
  (never split `৬(১)` juxtaposition, never drop `(`/`:`); both `=` sides
  non-empty with empty-left retry; KaTeX-safe symbol mapping
  (`=>`→`\Rightarrow`, `%`→`\%`, …); newlines folded (renderer treats them
  as span boundaries); trailing-dangling-`=` and incomplete-arrow guards.
  Two live defects fixed mid-pass from DB evidence: `$$`-merge mispairing
  (fuse directly instead) and `=>`-heavy rows tripping preservation (arrows
  counted as kept equality).
- **Consequences**: +1470 rows healed this pass; math-span coverage BCS
  1292→1728 of 1944, Bank 348 total → 298 with math. Corpus triage: exactly
  1 manual-review row (id 39242), 0 introduced, 0 rejected, fixpoint-clean.

## ADR-0xx: Bank Math + expression segmentation (math migration V)

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: Bank `03_Mathematics` had 50 equation-bearing rows without spans
  (`2(6+x) = 20`, `x + (x+10)+... = ...`), blocked because English context
  words (`Now,`, `gain`, `price`) vetoed whole chunks; plus a contamination
  finding: most of the 148 `(no path)` Bank rows are non-math questions
  (poets, Nobel, idioms) misfiled under Mathematics.
- **Decision**: Segment prose on Bengali runs + 3+ Latin runs before chunking
  (words pass through, equations convert); stoplist for 2-letter words and
  titles (`of`, `Mr.`); `।?!` boundary punctuation; quoted/whole-part rules
  unchanged. Contaminated non-math rows left untouched (taxonomy fix is a
  separate task — no equations exist to convert).
- **Consequences**: Bank 306/348 with math (Indices 200/200); remaining 42
  verified trigger-free pure prose. Corpus: 1 manual row (id 39242),
  0 introduced, 0 rejected, fixpoint-clean.

## ADR-026: quickNormalize Lightweight Helper for New Inputs

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: New BCS/Bank Math questions entered via admin forms, AI route
  responses, or file imports may contain Unicode math (x², √x, x₁) that the
  canonical pipeline (`normalizeMathContent`) would fully handle — but calling
  the full pipeline from every save path adds import complexity and testing
  surface. A lightweight helper that covers the most common cases is sufficient
  as a pre-validation pass-through before storage.
- **Decision**: Add `frontend/lib/math/quick-normalize.ts` — `quickNormalize()`
  — a pure, dependency-free function that converts Unicode superscripts (²–⁹, ⁿ),
  subscripts (₀–₉), and Unicode root characters (√, ∛, ∜) to `$...$`-wrapped
  LaTeX, while protecting already-canonical `$...$` / `$$...$$` spans and
  returning everything else byte-identical.
- **Rationale**:
  - Zero deps; safe to import in both client and server contexts.
  - Idempotent by design: `quickNormalize(quickNormalize(x)) === quickNormalize(x)`.
  - Does NOT replace `canonical-math.ts` for ingestion pipelines — it is a
    fast pre-pass that reduces obvious Unicode noise before the full pipeline.
- **Consequences**: Admins and import adapters gain a one-liner sanitizer.
  Any edge-case math not covered falls through to canonical-math (no regression risk).

## ADR-027: LLM-Powered One-Time Math Migration Script

- **Date**: 2026-09-29
- **Status**: Accepted
- **Context**: `upgrade-math-to-latex.ts` handles rule-based Unicode → LaTeX
  conversion, but cannot recover complex legacy cases like bare fractions,
  mixed notation, or corrupted OCR output. An LLM batch pass is the pragmatic
  80/20 solution for the remaining hard cases.
- **Decision**: Add `scripts/migrate-math-llm.ts` that:
  1. Fetches BCS and Bank Math question rows, skips already-canonical ones.
  2. Sends batches of 10 to Claude (claude-haiku-4-5) with a strict JSON-only
     system prompt to convert Unicode math to `$...$` LaTeX.
  3. Applies a preservation guard (Bengali + Latin word set must survive).
  4. Writes back only text fields (question/options/correctAnswer/explanation).
  5. Supports `--dry-run` and `--limit=N` for incremental testing.
- **Rationale**: Claude Haiku is cheap and accurate for this JSON transform.
  Preservation guard prevents silent data corruption. Existing rule-based
  `upgrade-math-to-latex.ts` remains the canonical path; this is supplementary.
- **Consequences**: Requires `ANTHROPIC_API_KEY` at run time (script-only,
  never in the client bundle). One-time operation; subsequent reseeds preserve
  migrated LaTeX via sourceKey matching.

## ADR-028: Book-exact math everywhere — heal, gate, render (screen + PDF)

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: KaTeX typesetting existed (ADR-0xx series), but three gaps kept
  math from matching book quality: (1) legacy corpus rows still carried
  raw/Unicode TeX (`\%`, `🡆`, `log_(...)`, bare `\frac{}` outside math mode);
  (2) the import gate allowed literal LaTeX through with no math checks; (3)
  many surfaces (Markdown chat, mock-test/explanation tabs, PDF export) printed
  `$...$` as plain text.
- **Decision** — three coordinated layers:
  1. **Heal (one-time, reversible)** — `scripts/latex-heal/shared.ts`
     classifies every Question/Quiz/Mock row as CLEAN/HEALED/REVIEW with a row
     invariant (`correctAnswer ∈ options`); `repairLatexArtifacts` gained a
     `(1010)₂`-style subscript-paren rule. `scripts/audit-latex.ts` (read-only)
     and `scripts/heal-latex-artifacts.ts` (dry-run default, `--apply`) run
     under `npm run math:audit|math:heal|math:heal:apply`. Writes go through
     one transaction (10 min timeout) after a `pg_dump` ≥18 backup into
     gitignored `backups/`, then re-audit to a fixpoint (exit 1 if HEALED > 0).
     REVIEW rows are never modified. **Result: 1,243 rows / 2,850 fields healed
     to a fixpoint (`clean=13013, healed=0`); 33 REVIEW rows left for manual
     data fixes** (currency `$`, garbled OCR, invariant breaks).
  2. **Gate (every future import)** — `import-gate.ts` gained
     `MATH_LITERAL_LATEX`, `MATH_UNBALANCED_DOLLAR`, `MATH_KATEX_ERROR` codes;
     `normalizeMca` runs `normalizeMathContent` on every field so imports land
     canonical. Odd `$` is fatal only when LaTeX evidence exists (currency-safe,
     non-fatal warning otherwise). `katex`-validates every span.
  3. **Render (all surfaces)** — `Markdown` gained an atomic `$...$` handler
     (before `*`/`_`, so emphasis can never split a span); plain-text sites in
     AIMockTestTab, MockTestTab, CustomExamTab, DailyQuizWidget,
     WrongAnswerNotebookTab, AIExplanationButton, QuestionDrill and
     AISolverTab now render via `RichText`; truncation uses the new
     `truncateMathSafe()` (never cuts inside a span). PDF export renders
     server-side KaTeX (`backend/services/pdf/mathHtml.ts`) and inlines
     `katex.min.css` with woff2 fonts as data URIs — required because the
     renderer's `page.setContent` runs on about:blank where no relative
     assets load.
- **Rationale**: one repair stage + one gate + one renderer keeps math
  consistent between screen, import, and print; every layer degrades to escaped
  literal text instead of failing (`throwOnError: false`).
- **Consequences**: exports grow ~400 KB (inlined KaTeX fonts, cached per
  process). Corpus holds 33 known-broken REVIEW rows awaiting manual fix.
  Tests: `math-canonical` (129), `qb-import-gate` (48), `math-html` (16),
  `MarkdownMath` (6), `RichText` (12). Real-Chromium PDF tests remain
  excluded from CI (`@sparticuz/chromium` is Linux-only; the HTML pipeline is
  covered with a mocked Chromium instead).

## ADR-029: Math read-path safety net + root/fraction repair (Practice-Tab parity)

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: After ADR-028, the Practice Tab still showed raw equations on
  math MCQs while the same content looked book-exact in source files. Root
  cause: one renderer (`RichText → MathSpans → KaTeX`) only typesets `$...$`
  spans, but ~70% of math rows stored raw Unicode with no `$`, and the
  canonical pipeline refused three systematic shapes: `√3/2` (fraction pass
  stranded `√` outside its own `$\frac$`), nested radicals (inner `$` spans
  split segments and froze outer roots), and `√দয়` etymology markers (false
  LOST_ROOT/RAW_UNICODE_MATH).
- **Decision** — two coordinated layers:
  1. **Repair (pipeline)** — `unicode-math-to-latex.ts` converts `√num/den`
     to frac-of-root before plain radicals and resolves `√(…)` groups with
     a balanced-paren scanner (arbitrary depth, one pass); `fracSegment`
     skips `/` glued to `√`; `fuseSpanSplits` repairs stored
     `√$\frac{a}{b}$`; validation/preservation exempt √+Bengali-letter
     prose and count `√(` openers for nesting. 5 further rows healed to a
     fixpoint (`clean=13010, healed=0`); 26 genuinely-broken REVIEW rows
     (currency `$`, double superscripts, shattered spans) stay manual.
  2. **Safety net (every read)** — `toQuestionDTO` maps all free-text fields
     through `normalizeFieldForDisplay`, which returns the normalized form
     only when validation + preservation + KaTeX-throwOnError all pass,
     else the source byte-identical. Deterministic per string, so
     answer-in-options survives; DB never written on read; query cache
     absorbs the per-field cost.
- **Consequences**: Practice Tab renders book-exact math even for rows no
  importer ever normalized; future imports remain gated (ADR-028).
  Tests: `math-canonical` (+7 root/fraction cases), new
  `display-normalization` (7: normalizer gates + DTO mapping).

## ADR-030: Gate every question-text writer (Phase 3)

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: ADR-029 repaired the pipeline and the read path, but two
  writer scripts (`import-bank-ict.ts`, `import-bcs-mental.ts`) still wrote
  raw parsed text with no gate, and `migrate-math-llm.ts` wrote raw LLM
  output behind only a text-divergence guard. Any rerun could land
  un-normalized math back in the DB.
- **Decision**:
  1. Both importers now run each record through `scanMca` and write
     `gate.normalized` fields; REJECTs are skipped + warned (same contract
     as the Bank-math importers). `sourceKey` stays on the RAW stem so
     reruns still match existing rows (no duplicates). Offline validation:
     ICT 1395/1395 accept, Mental 985/995 (10 pre-existing
     DUPLICATE_OPTION rows now refused; their DB rows are left untouched).
  2. `migrate-math-llm.ts` runs every LLM record through `scanMca` before
     writing and stores `gate.normalized`; REJECTs join `needsReview`
     (AI output never trusted, per AI Rules).
  3. New `tests/qb-import-gate-coverage.test.ts`: every script writing
     Question text must reference a gate marker, else be allowlisted with a
     documented non-text reason (option reorder, taxonomy moves, bcsTerm
     metadata, fix-engine invariants, deletes).
- **Consequences**: no writer can introduce un-normalized math; the test
  fails loudly if a future script adds an ungated write.

## ADR-031: Bind a linear superscript to the fraction denominator

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: `FRAC_TOKEN` (the `\frac` operand scanner) covered letters,
  digits and `π`, but not Unicode superscript glyphs. For `1/x²` the
  denominator scan therefore stopped at `x`, leaving the `²` outside the
  `\frac` span; `mergeAdjacentSpans` then re-absorbed it as
  `\frac{1}{x}^{2}`, which renders as `(1/x)²` instead of `1/(x²)`. Every
  reciprocal-power MCQ in the বীজগাণিতিক corpus was affected. The DB was
  already healed by hand, so the defect was invisible until a re-import
  regenerated the broken form.
- **Decision**:
  1. `fracRight` now absorbs a trailing true-superscript run into the
     operand, so `1/x²` becomes `\frac{1}{x²}` and `unicodeMathToLatex`
     renders `\frac{1}{x^{2}}`.
  2. Eligibility guards (`bothNumbers`, `yearGuard`, `piRule`, `mathRule`,
     `digitRule`) evaluate `rightBase` — the operand minus its exponent — so
     absorbing the run cannot change which divisions are considered
     unambiguous. Prose guards are untouched: `Mr./X`, `cats/dogs`,
     `2024/25` still never convert.
  3. Numerator-side superscripts already resolved correctly via a later
     pass (`x²/y²` -> `\frac{x^{2}}{y^{2}}`); that path is unchanged and
     pinned by tests.
- **Consequences**: reciprocal powers render book-exact and a future
  re-import no longer regenerates the broken form. Regression cases live in
  `tests/math-canonical.test.ts` (6 added), including a blanket assertion
  that no `\frac{…}` is ever followed by a stranded `^{`.

## ADR-032: Repair the বীজগাণিতিক corpus in place, never re-import

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: `Questions(বীজগাণিতিক_সূত্রাবলি ও বহুপদী_উৎপাদক).txt` parsed
  to 201 blocks (Q70 and Q94 each appeared twice) and carried LLM
  self-talk, a wrong key for Q56 (99 instead of 63), an unsatisfiable Q94
  stem, and a Q125 key that pointed at a meta-option instead of a value.
  A delete-and-reimport was rejected: it would have dropped 42 rows whose
  stored LaTeX had been hand-healed, and destroyed 4 `QuestionAttempt`
  rows via cascade.
- **Decision**: fix the `.txt` source of truth (200 contiguous blocks,
  1–200, no duplicates) and repair only the affected DB rows, with
  `normalizeMcqFields` applied so stored text matches what a re-import
  would produce. Q70's broken duplicate (id 36008) was deleted; its
  corrected twin (36009) kept. IDs 29661 (AP) and 29662 (Pythagoras) were
  re-pointed to `Part_03_সূচক_ও_ধারা/সমান্তর_অনুক্রম_ও_ধারা` and
  `Part_04_জ্যামিতি/পিথাগোরাসের_উপপাদ্য` instead of being deleted, keeping
  their attempts. `sourceKey` was recomputed for the one row whose stem
  changed. Full pre-repair snapshot:
  `database/backups/bcj-alg-factorisation-pre-repair.json`.
- **Consequences**: 199 target rows, all 4 attempts preserved, zero
  key/option mismatches and zero stranded exponents in the target set.

## ADR-033: `correctAnswer` holds option TEXT, not a letter

- **Date**: 2026-09-30
- **Status**: Accepted
- **Context**: repair work nearly wrote letters (`"B"`) into
  `Question.correctAnswer`. The column stores the resolved option *string*
  (the seeder runs `resolveAnswerToOption(answerRaw, options)` first), so
  a letter would match nothing and silently mark every answer wrong.
- **Decision**: repairs always resolve the letter against the option list
  and assert post-normalization that the stored key still matches an option
  before writing; abort otherwise. Use `Question.correctAnswer`, never
  `Question.answer`, in any inspection or repair script.
- **Consequences**: the key/option invariant is checked, not assumed. One
  pre-existing violation remains in subject 608 — id 36163
  (`log_(b)(m)` vs option `$\log_{b}{(m)}$`), reproduced from
  `Questions(সূচক ও লগারিদম)_9Th-Grade AI.txt` and left untouched as
  out of scope; it needs a source fix, not a DB-only patch.

## ADR-034: Stack reciprocals stranded inside an existing `$…$` span

- **Date**: 2026-10-01
- **Status**: Accepted
- **Context**: every fraction stage in `canonical-math.ts` deliberately skips
  text inside `$…$` (that region is already canonical LaTeX). A span written as
  `$(x + 1/x)^{2}$` therefore kept its inline slash forever — the deterministic
  converter never saw the `1/x`. Result: mixed styling inside one line, e.g.
  `x - $\frac{1}{x}$ = 3 হলে, $(x + 1/x)^{2}$ …` (question `#35943`), which
  read as visually inconsistent next to the stacked fraction beside it.
  23 rows in the বীজগাণিতিক leaves were affected; 266 more exist DB-wide.
- **Decision**: add one narrow stage, `stackSpanReciprocals`, that runs inside
  `$…$` spans and stacks a reciprocal ONLY when all of these hold: the
  numerator is a bare unit `1`; the slash sits at brace depth 0; and the
  denominator is a single variable (optionally scripted) or a parenthesised
  group. Everything else is deliberately left alone, because the book prints
  it inline: exponent fractions (`x^{5/2}`, `k^{1/x}`, `(27)^{-2/3}`) are at
  depth > 0, and arithmetic working lines (`$72/2=36$`, `$=(101+199)/2=150$`)
  have a non-unit numerator. The stage is idempotent and re-running it is a
  no-op, so the answer-in-options invariant is untouched.
- **Consequences**: `1/x` now renders stacked everywhere it is a term, and
  inline only where the book prints it inline. Re-normalising the two leaves
  changed 23 rows (`explanation` ×23, `question` ×1), every diff proven to be
  a `1/x` → `\frac{1}{x}` rewrite and nothing else. The other 266 DB-wide
  cases were NOT rewritten: they are arithmetic/exponent spans outside this
  topic and are correct as-is.

## ADR-035: Roots stay LaTeX; reclaim space in CSS, not by dropping the vinculum

- **Date**: 2026-10-01
- **Status**: Accepted
- **Context**: a report that roots "overlap at right and take unwanted much
  more space", with a request to render them "fully unicode" (plain `√`).
  Measured across 397 questions / 203 roots in the বীজগাণিতিক leaves and
  their neighbours, at 1100px and 390px:
  - roots overlapping adjacent prose: **0** (measured with `Range` rects,
    excluding each root's own radicand — the naive `nextElementSibling`
    check reports 239 false positives because prose is a text node, and
    the radicand digits live inside the root box by design);
  - SVG overbar shorter/longer than its radicand: **0 / 0**;
  - root width p50 23px, max 70px; sections overflowing: **0** at 1100px,
    **5** at 390px.
  So the overlap does not reproduce in this corpus; the real, measurable
  space waste is elsewhere.
- **Decision**: do NOT convert roots to bare Unicode `√`. Measured per root,
  Unicode is 20–30% narrower (`\sqrt{x^{2}+1}` 87.5px → 64.8px; nested
  `\sqrt{10+\sqrt{25}}` 121.6px → 92.4px) but a bare `√` has **no
  vinculum**, so `√x+1` becomes ambiguous between `√(x+1)` and `√x + 1`.
  Trading a correct radical for a few pixels is a bad bargain for exam
  preparation. Instead reclaim space in CSS, where it costs no meaning:
  1. dropped the blanket `letter-spacing: 0.01em` on `.katex` — KaTeX kerns
     atoms itself; the override only added width (total math width
     103367px → 99171px, −4.1%);
  2. on `max-width: 640px`, long inline math became a scrollable
     `inline-block` instead of overflowing the card (overflowing sections
     at 390px: 5 → 0; the page no longer scrolls sideways).
  A `padding-left` tightening of the radical sign was tried and **rejected
  on measurement** — it inflated total root width by 50%, because that
  padding is what positions the radicand clear of the sign.
- **Consequences**: radicals keep a correct overbar and stay compact on both
  desktop and mobile. `\sqrt` remains the only root form; no source or
  stored-data change was needed. Four rows elsewhere still hold a literal `√`
  immediately followed by a math span (`#39819`, `#40303`); two others are
  Bengali etymology prose where `√` is a letter, correctly untouched.

## ADR-036: `Question.rawMath` — opt-out of LaTeX normalisation for verbatim book-Unicode imports

- **Date**: 2026-10-01
- **Status**: Accepted (under evaluation; reversible by flipping the flag)
- **Context**: KaTeX rendering of Math MCQs on the Practice tab was reported as
  unreliable, so topic `133177` `Indices_and_Logarithms` was to be re-imported
  verbatim from
  `database/data/Bank/Math/updated/Indices and Logarithms — Bank Mathematics MCQ.docx`.
  That document has **no OMML** — every equation is plain Unicode
  (superscripts `ˣ⁺³`, subscripts `log₂`, `√`, `−` U+2212, `ᐟ` fraction slash).
- **The problem**: storing the Unicode verbatim is not sufficient.
  `toQuestionDTO` runs every field through `normalizeFieldForDisplay`, which
  measured **533 of 1200 fields (44%)** from this exact document into LaTeX —
  i.e. the dashboard would still show the LaTeX the user rejected. Worse, the
  normalizer also produced real defects, e.g. `Prime factorize $72: 72 = 8 \times
  9$` (the colon swallowed into a math span).
- **Decision**: add `Question.rawMath Boolean @default(false)`. When `true`,
  `toQuestionDTO` bypasses the normalizer and emits all six text fields
  byte-identical. The flag is per row, so this is a controlled experiment on one
  topic and reversing it restores the previous behaviour with no data rewrite.
- **Import**: `scripts/import-raw-unicode-topic.ts` parses the .docx, aborts on
  any validation failure (option count, unresolvable answer, answer not in
  options, stray `$`) *before* touching the DB, backs up the rows it replaces,
  inserts the verbatim text, carries `QuestionAttempt`/`UserQuestionProgress`
  over by ordinal position, then deletes the superseded rows.
- **Verification**: the 200 old rows were confirmed to be this same document
  already LaTeX-converted (126/200 byte-identical after pushing both sides
  through the same normalizer; the rest differ only in math representation;
  all 17 answer differences are cosmetic — ASCII `-` vs `−`, `1/3` vs
  `\frac{1}{3}`). Post-import the live API returns 200 rows with **zero** `$`
  anywhere, zero answer-in-options violations, and 1218 super/subscript
  glyphs, 39 `√`, 319 `−`, 86 `ᐟ` preserved. All 21 glyph classes needed by the
  document render in-browser with distinct advances — **no tofu**.
  The old LaTeX rows also contained a real corruption, `2^{x+3}` stored as
  `2^{0+3}`, which the verbatim import fixes.
- **Trade-off accepted for this topic**: a bare `√` has no vinculum, so
  `√(x + 1)` is visually ambiguous with `√x + 1`. That is inherent to the source
  document, not to this decision; it is the behaviour being evaluated.
- **Also noted**: position 176 of the document is mislabelled `175`
  (a duplicate of position 175's number). `questionNumber` is set from ordinal
  position, so the stored sequence is a clean 1..200.

## ADR-037: The whole Bank Mathematics pool is imported verbatim from its source `.docx`

- **Context**: Bank Mathematics (`subjectId=4960`, `ecosystemId=2`) held 1130
  MCQs across eight topics. They were LaTeX-converted copies of the
  `database/data/Bank/Math/updated/*.docx` sources, and reading them through
  `normalizeFieldForDisplay` produced both a different-looking rendering and
  real corruption. ADR-036 fixed one topic (`Indices_and_Logarithms`) by
  proving the `rawMath` flag works end to end; the remaining seven topics were
  never migrated.
- **Decision**: replace all eight topics with a verbatim import driven by
  `scripts/import-bank-math-raw-unicode.ts`. Every row is written with
  `rawMath = true`, so the document's own glyphs are what the Practice tab
  shows. Defaults per row: `SINGLE_CHOICE`, `difficulty=MEDIUM`,
  `sourceExam="Bank Mathematics · <subtopic>"`, `questionNumber` = ordinal
  position. `path`/`topic`/`subtopic` come from the `Topic` row, not from a
  hard-coded string.
- **Sources are not uniform**, and the script treats that as a first-class
  concern rather than an accident:
  - `Arithmetic_Progression` (619 OMML objects) and
    `Ratios_Proportions_and_Mixtures` (112) carry real Office Math. `<w:t>`
    extraction silently *drops* those equations, so both go through the
    existing `scripts/docx-math-to-text.py` lineariser. The other six files
    have zero OMML and are read straight from `<w:t>` so no byte is touched.
  - A single interactive transaction over all 1160 rows fails against Neon's
    pooled endpoint with `P2028`; each topic is therefore swapped in its own
    short transaction, keeping the replacement atomic *per topic*.
- **Authoring leftovers** are handled by one positional rule rather than
  ad-hoc edits: keep the **first candidate that parses completely**, keyed by
  question number. This drops the exact duplicate blocks in
  `Profit_Loss_and_Discount` (191 repeated numbers, 5 of them restated) and
  `Percentages`, and rejects the aborted `Question 70.` draft in
  `Simple_and_Compound_Interest` (a stem with no options) without ever
  guessing which restatement the author preferred.
  `Indices_and_Logarithms` is the exception that proves the rule: its printed
  digits are wrong (two questions labelled `175`, none labelled `176`), so
  that file is renumbered by ordinal position and its redrafted `Question 186.`
  line — verified byte-identical to position 186 — is dropped.
- **Inline `$…$` is allowed but counted.** Twelve `Arithmetic_Progression`
  questions carry the author's own LaTeX in the `.docx`; those spans render
  through the existing `MathText` KaTeX path (verified: 12/12 render with zero
  `katex-error`). Display math `$$` is still a hard validation failure.
- **Verification**: 1160 rows live (100/150/200/100/200/200/110/100), every row
  `rawMath=true`, zero answer-not-in-options, zero stray `$$`, no duplicate
  `sourceKey`. The live API returns all 1160 rows byte-identical, with 271
  super/subscript glyphs, 299 `−`, 146 radicals preserved.
- **Not touched**: the 148 `topicId = null` rows in subject 4960 are
  exam-attached (`examId=162`, all four Senior Officer papers) with empty
  `path`, so they are unreachable from the Practice tab's path filter and
  remain in place. One pre-existing defect is left visible rather than
  silently repaired: two of those rows store `correctAnswer` as
  `"b. 2$\sqrt{14}$ $cm^{2}$"` — an option with the letter glued on, so the
  string is not in `options`.

## ADR-038: The BCS Mathematics pool is re-imported verbatim, updating rows in place

- **Context**: BCS Mathematics (`subjectId=608`, `ecosystemId=1`) held 1944
  MCQs seeded by `scripts/seed-math.ts` from the same nine
  `database/data/ques/Math/*.txt` files this importer reads. `seed-math.ts`
  runs every field through `normalizeMcqFields` + `scanMca`, which rewrites a
  large share of the book's Unicode into `$…$` LaTeX and silently drops rows it
  cannot render. ADR-036 established that `Question.rawMath` bypasses the
  display normalizer, so the fix is to re-import verbatim under that flag.
- **Decision**: `scripts/import-bcs-math-raw-unicode.ts` parses the same nine
  sources, keeps the *parse* and the *routing*, discards the normalisation, and
  writes every row with `rawMath=true`. Output is byte-identical to the source
  — superscripts, `√`, `−`, fractions in Unicode are preserved, never converted.
- **Identity is preserved by UPDATE, not delete-and-recreate.** Deleting the
  pool would change every `Question.id`, and `UserQuestionProgress` cascades on
  delete while `QuestionAttempt.questionId` is `SetNull` — so a naive swap
  discards mastery silently. Each parsed row is instead paired with the row it
  replaces by matching the text `seed-math.ts` stored, i.e.
  `scanMca(normalizeMcqFields(rec)).normalized.question` re-run over our raw
  text, then updated in place. 1896 of 1943 rows matched and kept their ids;
  only 47 rows needed inserting.
- **Resumability**: the match indexes *both* the legacy normalised form and the
  raw form, so a re-run after an interrupted `--apply` re-finds its own rows
  instead of orphaning them. Planned insert keys are also checked against live
  and planned keys up front, so a duplicate surfaces as a thrown error before
  any write rather than a `P2002` halfway through.
- **Repair policy** (all deterministic, listed per file, echoed by the dry run):
  - `errata` — a `সংশোধিত প্রশ্ন` block REPLACES the flawed block above it
    (10 blocks across Geometry and Simple/Quadratic Equations).
  - `stripScratch` — drop English self-talk left inside a Bengali explanation.
  - `extArabic` — map stray Extended-Arabic digits `۰۱৪৮۹` to Bengali `০১৪৮৯`
    *before* parsing. The mapping table is generated from code points because
    the hand-written literal had corrupted entries (U+06E7 for U+06F1, and
    Bengali U+09EA where U+06F4 belonged).
  - `confusables` — map a Telugu option label standing in for Bengali `খ`/`গ`.
  - `dedupe` — where a draft re-used a printed question number, keep the first
    complete candidate.
  - `vietnamese` — one option read `điều harmonic`; mapped to `জ্যামিতিক`.
  - Option labels are recognised only with a Latin `.` (optionally unspaced),
    never a Bengali sentence danda `।`, and are found by walking backward from
    the final `ঘ` with strictly decreasing indices — so `গ.সা.গু` inside a stem
    and a stem ending in a label-like token cannot fabricate options.
- **Six defective MCQs are excluded, at the user's direction** ("drop all 6"):
  Number System #87 (all four options are `১৯৮`), Ratio #89 (`২৫` twice), Ratio
  #130 (answer is `অপশন অপ্রাসঙ্গিক`), Interest #144 (`১৫৫` twice), AP&GP #179
  (`৭/১৬` and `৭৭/১৭৬` are the same number), AP&GP #198 (three identical
  options). The importer reports each one with its reason on every run.
- **Source duplicates are deduped, not imported twice.** Two files re-use
  printed numbers. AP&GP has 207 numbered lines but only 199 distinct
  questions (eight aborted re-drafts; question 96 is absent entirely).
  Simple & Compound Interest has 250 blocks but questions 151–200 each appear
  **twice, byte-identically**, so it holds 200 distinct questions. Importing
  either file verbatim would put the same question in the pool two or three
  times.
- **Result**: `2017` raw blocks − 10 errata replacements − 58 duplicate blocks
  (8 AP&GP + 50 Interest) − 6 excluded defects = **1943 questions across 22
  leaves**, every row `rawMath=true`, zero answer-not-in-options, zero stray
  `$$`, zero Extended-Arabic survivors, zero duplicate `sourceKey`. This equals
  the 1943 distinct stems the previous pool contained, which is the
  independent check that the dedupe is right.
- **Four new leaves** were created for the files' own orphan sections:
  `মিশ্রিত_ও_অ্যাডভান্সড_MCQ` (100), `বয়স_সংক্রান্ত_সমস্যা` (58),
  `অংশীদারি_কারবার` (60) under `Part_01_পাটিগণিত`, and
  `বিশেষ_ধারা_ও_মধ্যক` (38) under `Part_03_সূচক_ও_ধারা`.
- **User data**: every run writes a full JSON backup of the pool plus its
  `QuestionAttempt` and `UserQuestionProgress` rows to `database/backups/`
  before touching anything. 58 progress rows and 58 attempts survived the swap
  attached to the same question ids. 13 progress rows and 19 attempts were lost
  only because their questions were removed from the source after the previous
  seed (verified: none of those 13 stems appears in any source file, so they
  were stale content, not parse misses). 0 bookmarks existed.
- **Left deliberately**: leaves `সরল_ও_দ্বিপদী_সমীকরণ` (19818) and
  `সরল_ও_দ্বিপদী_অসমতা` (19819) existed in the taxonomy but are not written by
  any of the nine sources; they now hold 0 rows rather than the 150 stale rows
  they carried. They stay in place for future content.
- **Also deliberate**: repeated *stems* are kept where the source offers
  genuinely different options (e.g. `log₁₀(0.0001)` appears at Q48, Q145 and
  Q190 with different distractors). Those are distinct MCQs, not duplicates,
  so they are not collapsed.

## ADR-057: UX Refactor — AI-summary-first home, provenance footers, dead-code removal

- **Date**: 2026-10-03
- **Status**: Accepted
- **Context**: 2026 SaaS/AI-dashboard research consensus (see `docs/UX_REFACTOR_PLAN.md`): prioritization signals maturity; AI summaries lead, charts verify; provenance builds trust; corner-chat reads as dated.
- **Decision**: (1) HomeHero streams the `home_brief` summary first (auto-draft per signals snapshot) with TodayMission as the single action below it. (2) All five single-shot AI surfaces thread `X-AI-Source`/`X-AI-Model` headers into DTOs and render a shared `AISourceFooter` (Bengali mock warning included). (3) Deleted orphan `DailyQuizWidget` (~400 LOC, unmounted anywhere) instead of wiring a fourth quiz entry point. (4) HomeTab-local shortcuts portal removed; layout `ShortcutsSheet` is the single cheat-sheet. (5) `NotificationCenter` toggle knob keeps hardcoded `bg-white` as a deliberate cross-theme constant. (6) `ai-workspace.css` green theme fork and neon-glow accent language explicitly deferred to Phase 3 (needs visual review, not a blind token swap).
- **Rationale**: Smallest changes that move the product toward summary-first + explainable AI without a rewrite; deletions preferred over new surfaces.
- **Consequences**: `RecommendedActions` requires new `onOpenPlanner` prop; AI service wrappers return `model?` alongside `source`; `aiJsonWithMeta` added next to `aiJson` (no breaking change).

## ADR-058: Current Affairs feature dependencies (TipTap, docx, file-saver, zod)

- **Date**: 2026-10-03
- **Status**: Accepted
- **Context**: The Daily Current Affairs feature needs a rich-text editor for the user's customized note, client-side DOCX export, file saving, and strict runtime validation of the LLM's structured output.
- **Decision**: Add `@tiptap/react` + `@tiptap/starter-kit` + `@tiptap/extension-highlight` (headless editor, no heavy UI kit — toolbar is our own buttons), `docx` + `file-saver` (native DOCX generation + download), and promote `zod` to a direct dependency (the agent's `CurrentAffairsSchema` enforces the LLM contract; `generateObject` already required it transitively).
- **Rationale**: No existing dependency covers a proper block editor or OOXML generation. Alternatives rejected: `@tavily/core` SDK (repo already calls Tavily's REST API directly in `app/api/ai/_search.ts` — a second client for the same REST endpoint adds nothing); `html2pdf.js` (client-side HTML→PDF is fragile and print-dependent; `pdfkit` was already installed and renders deterministic server-side PDFs); Quill/ProseMirror wrappers (TipTap is the standard ProseMirror abstraction with the smallest bundle for our toolbar needs).
- **Consequences**: `zod` moves from transitive to direct (same version, no behavior change); DOCX/PDF export code lives in `frontend/components/current-affairs/exportNote.ts` (client) and `backend/services/current-affairs.ts` (`buildNotePdf`, server).

## ADR-059: playwright-core as a direct dependency

- **Date**: 2026-10-03
- **Status**: Accepted
- **Context**: The Real Exam PDF renderer (`backend/services/pdf/renderExamPdf.ts`) dynamically imports `playwright-core` to drive headless Chromium. It was only present transitively (via the `playwright` devDependency, installed for e2e tests), so the production serverless function's dependency on it was implicit and fragile — a devDependency prune would break the export route at runtime.
- **Decision**: Declare `playwright-core` (^1.62.1, version-matched to `playwright`) in `dependencies`. It is a small wrapper package (no browser binaries — browsers come from `@sparticuz/chromium` on Linux serverless and from the locally installed Playwright Chromium on dev machines).
- **Rationale**: Directly-imported packages must be direct dependencies. No new runtime surface is added — the package was already being loaded at runtime.
- **Consequences**: None behavioral; lockfile gains an explicit edge. Paired with the platform-aware launch (Linux → `@sparticuz/chromium`, other platforms → Playwright's installed Chromium) which fixes `spawn ENOEXEC` on macOS dev machines, and the `outputFileTracingIncludes` entry for `node_modules/katex/dist/**/*` which fixes the `ENOENT katex.min.css` 500 on Vercel.

## ADR-060: Remove next-pwa, build with Turbopack (fix failing Vercel deploys)

- **Date**: 2026-10-05
- **Status**: Accepted
- **Context**: `next-pwa@5` is webpack-only and crashes Next 16 builds — `next build --webpack` dies with an uncaught `TypeError: Cannot read properties of undefined (reading 'length')` inside its compiler hook. Vercel's `buildCommand` is `npm run build`, so every production deploy was failing and the live site (`9th-grade-ai.vercel.app`) was frozen on stale code while localhost (Turbopack builds) showed the latest work.
- **Decision**: (1) Remove `next-pwa` + `@types/next-pwa`. (2) Change `build` from `next build --webpack` to `next build` (Turbopack, the Next 16 default — verified green locally). (3) Strip the `withPWA` wrapper from `next.config.ts`, keeping the bundle analyzer. No service worker ships until the offline strategy is re-designed for the App Router.
- **Rationale**: No existing dependency can generate the SW under Turbopack, and patching next-pwa's webpack internals is out of scope. Per-user API routes were already `NetworkOnly`, and the in-memory gateway cache in `frontend/lib/services/api.ts` covers blip resilience — so nothing the app relies on is lost. Alternatives rejected: pinning Next 14 to keep next-pwa (forfeits the whole Next 16 stack); `@ducanh2912/next-pwa` fork (still webpack-based, same dead end under Turbopack).
- **Consequences**: No offline support or SW precaching until a Turbopack-compatible PWA approach lands; the web-manifest route is unaffected. `npm run build` is now the exact command Vercel runs — local prod builds and deploys are the same artifact.

## ADR-061: Hand-rolled service worker replaces next-pwa (Sprint 9)

- **Date**: 2026-10-06
- **Status**: Accepted
- **Context**: ADR-060 removed next-pwa (webpack-only, crashed Next 16 builds and froze Vercel deploys), leaving no offline support. No dependency offers SW generation under Turbopack without a webpack plugin.
- **Decision**: A dependency-free, hand-written worker (`assets/pwa/sw.js`, ~120 lines) copied to `public/sw.js` at build time (`scripts/copy-sw.mjs`; `public/sw.js` stays git-ignored as a build artifact). Policy: same-origin GET only; `/api/*` never cached (per-user cookie-auth payloads); `/_next/static`, `/vendor`, fonts, images cache-first; navigations network-first with cached `/` shell fallback. Registered production-only via `ServiceWorkerRegister` (dev registration would serve stale HMR chunks).
- **Rationale**: Zero new dependencies (repo rule: justify additions — nothing to justify); full control over scope and cache policy; Turbopack-agnostic since it never touches the bundler.
- **Consequences**: No precaching build manifest (Workbox-style revisioned precache would need a manifest step); static cache is purely runtime-populated. Version bumps via the `VERSION` constant.

## ADR-062: Declarative fetch hook instead of adding SWR

- **Date**: 2026-10-11
- **Status**: Accepted
- **Context**: Client tabs hand-roll `useEffect + fetch/useState` for reads (duplicated loading/error/refresh logic), and some call sites use raw `fetch` that bypasses the `api.ts` timeout/retry layer entirely (`DataStorageCard`). The prescribed fix was SWR (`swr` dep) for request dedup + stale-while-revalidate + focus revalidation.
- **Decision**: No new dependency. `frontend/lib/services/api.ts` already implements in-flight GET dedup, TTL + LRU caching, stale-fallback on network failure, and scoped mutation invalidation — i.e. most of SWR's core. The missing pieces were declarative ergonomics and revalidation triggers, so a ~100-line `useApiData` hook (`frontend/lib/hooks/useApiData.ts`) was added on top of the existing seam: `{ data, error, isLoading, isValidating, refresh }` with stale-while-revalidate semantics, revalidation on window focus/reconnect, and `key = null` to disable. `DataStorageCard` migrated as the first consumer (its raw fetch is now covered); behavior-rich tabs (QuestionBank, WordOfDay countdown, Home) migrate incrementally.
- **Rationale**: Repo rule — no new dependency when existing machinery suffices. Adding `swr` would fork caching semantics (two TTL caches, two dedup maps) and require re-proving the offline/blip behavior the hand-rolled layer already encodes.
- **Consequences**: One hook to maintain instead of a dep; tabs that need advanced SWR features (pagination helpers, optimistic mutation rollback) should re-evaluate this ADR at that point.

## ADR-063: Perf-budget gate — webpack analyze builds + Sentry ceiling 92→165 KB + Oct 12 re-baseline

- **Date**: 2026-10-12
- **Status**: Accepted
- **Context**: The CI `perf` job was red three ways. (1) `npm ci` failed: `package-lock.json` was synced with npm 11 (Node 25) while CI runs npm 10 (Node 22), which requires the `@floating-ui/dom@1.8.0` entry — fixed by regenerating the lockfile under npm 10. (2) The analyze build emitted nothing: ADR-060 moved `next build` to Turbopack (Next 16 default) but `@next/bundle-analyzer` is webpack-only and skips Turbopack builds entirely, so `scripts/perf-budget.ts` always errored on the missing `.next/analyze/client.html`. (3) The Sept 1 baseline no longer described reality: six weeks of `@sentry/nextjs` 10.x SDK drift moved the aggregate Sentry client gzip 51 KB → 160 KB with the import shape unchanged (still idle-deferred via `SentryClientProvider`, never in the initial chunk), and first-party parsed grew +27.6% across six weeks of shipped features.
- **Decision**: (1) `analyze` / `perf:baseline` / `perf:check` run `next build --webpack` (production `npm run build` and Vercel stay on Turbopack — the gate measures the same code through the only bundler the analyzer supports). (2) Sentry gzip ceiling 92 KB → 165 KB (~3% headroom over the measured 160.2 KB; still fails on future SDK bloat). (3) Baseline recaptured 2026-10-12 in `docs/perf/client-baseline.json`. Precedent: the 90 KB → 180 KB per-asset ceiling raise for the intentional hls.js dependency.
- **Rationale**: The 5%-regression signal is only meaningful when the build emits analysis and the baseline is current; a red-always gate teaches everyone to ignore it. Slimming the SDK (`@sentry/browser` instead of `@sentry/nextjs`) was considered but rejected for now — it changes error-monitoring coverage for a budget that already excludes the initial chunk by design; re-evaluate if Sentry grows again.
- **Consequences**: CI `perf` enforces the refreshed contract; any future ceiling move needs the same treatment (numbers + justification here, never a silent baseline refresh).

## ADR-064: Syllabus-driven exam pipeline — code-based versioned config + deterministic allocation (no new DB tables)

- **Date**: 2026-10-19
- **Status**: Accepted
- **Context**: Exam generation was driven by the per-request selection tree (`/api/exam/config` → `/api/exam/build`), which had no canonical notion of the *official* paper shape: the official BCS Preliminary marks (200 across 10 subjects, with official suballocations for some topics) and Bangladesh Bank Preliminary marks (100 across 6 subjects) lived only in prose docs, not in code. Consequences: subject weights could not be enforced, topic sub-quotas (e.g. International Affairs → 5 marks per region) could not be honoured, and there was no way to know whether a full official paper was even buildable from live inventory before a user started it. The task also forbids fabricated weights/marks and any destructive production migration.
- **Decision**: Add a **server-only, code-based, versioned exam-config registry** (`backend/services/exam-config/*`: `types.ts`, `bcs.ts`, `bank.ts`, `validate.ts`, `allocation.ts`, `registry.ts`, barrel `index.ts`) exposed additively through `GET /api/exam/config` (`examConfigSummary`, and `examConfig` with `?full=1`) and consumed by a new assembly service (`backend/services/exam-paper.ts`) + read-only inventory service (`backend/services/exam-inventory.ts`) behind `POST /api/exam/paper` (build) and `GET /api/exam/paper` (readiness). No DB tables, no migrations — config lives in code with `provenance` (`OFFICIAL`/`CURATED`/`UNKNOWN`) and `allocationSource` (`official`/`configured`/`inferred`) on every node. **Only officially-known figures are encoded**; anything not supplied by the task brief or the repo's authoritative syllabus is marked `inferred` and falls back to a documented neutral, capacity-capped even split — never raw question counts. `Math`/`Mental`/`Ethics` and all Bank domains are `inferred`. One reconciliation is recorded in code: the task brief gave International Affairs first-suballocation `4`, but both the subject total (25) and the repo's official syllabus give `5` per region → `5` is encoded, with a note. The brief's Bank "High/Medium/Low Yield" labels were **not** present in either source and are **not** fabricated; the type leaves a `weight?` field for a future curated source.
- **Rationale**: The repo's DB workflow is `prisma db push` against a live production Neon database with no migration history (only one baseline migration); adding config tables would require a destructive/one-shot production migration the task forbids. Code-based config is reviewable in PRs, versionable (`Map<version, ExamConfig>` with an `active` pointer), type-checked, and unit-testable without a database. Deterministic allocation (weighted largest-remainder, capped by live eligibility) makes "never fabricate inventory" mechanically true: a **subject** that lacks eligible questions yields a `SUBJECT_QUOTA_SHORTFALL` (severity `error`) — hard for a full paper, which then returns `422 EXAM_PAPER_INFEASIBLE` instead of a silently-short paper. An unmet official **topic** sub-quota yields an `OFFICIAL_TOPIC_QUOTA_SHORTFALL` (severity `warning`): the subject total is preserved exactly by redistributing the missing marks across the subject's other eligible leaves, disclosed via a `redistributed` outcome, so a buildable paper is never blocked by a sub-quota the inventory cannot fill. (Reconciliation: the task wording makes *subject* quotas hard; sub-quotas are guidance.)
- **Consequences**: Content-snapshot immutability is provided by the **existing** per-attempt question-set hash (`hashQuestionSet` in `backend/services/exam-submission.ts`, registered by `POST /api/exam/start`) rather than a new content-snapshot table — reported honestly as a deliberate reuse, not a new guarantee. Config changes ship as code deploys (bump `version`, move `active`). Verified live against the production taxonomy: the **BCS** full paper builds (200 unique questions; all ten subject quotas met) but discloses **six** official topic sub-quota redistributions (e.g. Science's `জীব_বিজ্ঞান`/`আধুনিক_বিজ্ঞান` domains hold no rows, so the subject's 15 marks draw from `ভৌত_বিজ্ঞান`); the **Bank** full paper is currently infeasible (Analytical Skills has 0 live questions; the 12 Financial Knowledge rows are unlinked — `path = ''`). Both are surfaced honestly by `GET /api/exam/paper`. Because Bangla is a shared BCS↔Bank pool (`backend/services/bangla-union.ts`), an official paper may draw Bangla rows from the sibling subject; the assembler attributes each pick to the **config** subject it bound, so the reported plan and the built paper always agree. A DB-backed versioning/content-snapshot table remains a future option if multi-version history or auditable config edits are required.

## ADR-065: CI-gated Vercel deploys via GitHub Actions — single deploy path

- **Date**: 2026-10-20
- **Status**: Accepted
- **Context**: Vercel's Git integration deployed `main` the moment it was pushed, racing the CI suite in `.github/workflows/ci.yml` — broken builds could ship before `test`/`e2e`/`perf`/`secret-scan` reported. There was no preview environment strategy and no post-deploy verification. `docs/DEPLOYMENT.md` also still claimed `prebuild` ran `db:deploy-sync` on every deploy; it does not (`prebuild` is `prisma generate` only), so schema sync ran *nowhere* on deploy — schema changes had to be pushed by hand.
- **Decision**:
  1. **One deploy path: GitHub Actions.** Vercel Git-integration deploys are disabled (`vercel.json` → `"github": { "enabled": false }`). `.github/workflows/deploy.yml` deploys: `pull_request` → preview (`vercel pull --environment=preview` → `build` → `deploy --prebuilt`, plus a sticky PR comment with the URL; same-repo PRs only, since fork PRs get no secrets); `workflow_run` on a successful `CI` run of `main` → production; `workflow_dispatch` → manual production deploy.
  2. **Production job ordering**: runs in the GitHub `production` environment → `npm ci` → `vercel pull --environment=production` → `vercel env pull` → `npm run db:deploy-sync` (schema push + seed via `DIRECT_DATABASE_URL`) **before** `vercel build` + `deploy --prebuilt --prod` → smoke test `GET /api/health` (curl with retries, must return `200 { "status": "ok" }`). Schema-before-code means a deploy can never boot against a stale schema; additive-first schema changes keep the old deployment correct while the new one builds.
  3. **Single source of env truth**: database credentials stay in Vercel only — the workflow pulls them at deploy time instead of duplicating them as GitHub secrets. Only `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` live in GitHub. Preview deployments build against a dedicated Neon **preview branch**, never production data.
  4. **Runtime/CLI pinning**: `package.json` `engines.node >= 22` (local = CI = Vercel) and Vercel CLI pinned to `64.7.0` in both jobs. CI gained least-privilege `permissions` and per-PR concurrency cancellation (superseded PR runs abort; `main` runs always complete because deploy gates on them).
- **Rationale**: The repo pushes straight to `main` and ships a live product — deploy gating on a green suite is the whole point of CI. `workflow_run` (rather than inlining deploy jobs into `ci.yml`) keeps the quality suite reusable for PRs while giving production deploys an environment-scoped secret/audit boundary and a manual-dispatch escape hatch. Pulling env from Vercel at deploy time keeps secrets in one place and out of GitHub.
- **Consequences**: Production deploys start ~2–3 min later (CI must finish first) — accepted for the guarantee. **One-time cutover required** (`docs/DEPLOYMENT.md` § One-time setup): the three `VERCEL_*` secrets and the Neon preview branch must exist before `github.enabled: false` merges, or `main` stops auto-deploying (production keeps serving the last build — degraded, not broken). `workflow_run`-triggered production runs hold repo secrets, which is why preview is restricted to same-repo PRs and production requires the `CI` success of `main` only. Rollback = Vercel promote-previous + `git revert`; schema rollback stays forward-fix.

## ADR-066: Perf baseline re-capture (Oct 20) + CI test-DB seeding fix

- **Date**: 2026-10-20
- **Status**: Accepted
- **Context**: CI had been red on every `main` push since at least Oct 14, which silently blocked the new deploy pipeline (ADR-065 gates production on green CI). Two failures: (1) the `perf` job's first-party parsed size grew +7.4% (1148.3 → 1233.1 KB) past the +5% tolerance — genuine shipped features from the Oct 12→20 window (ADR-064 exam-paper pipeline, the landing redesign's new client components, dashboard/i18n work), with no vendor growth (`@sentry` flat at 160.2 KB gzip under its 165 KB ceiling; `next-runtime` unchanged). (2) the `test` job failed at `tests/integration/bangla-vasha-import.integration.test.ts:82`: it asserts on seeded production-shape data (BCS + BANGLADESH_BANK ecosystems, taxonomy, and the imported Bangla-vasha MCQs), but the test job only ran `prisma db push` — never `db:seed` or the vasha import — so `examEcosystem.findMany` returned `[]`. The test had never passed in CI (added in f860da6 while CI was already red).
- **Decision**:
  1. **Re-capture the perf baseline** (`npm run perf:baseline`, committed to `docs/perf/client-baseline.json`): first-party 328.7 → 348.3 KB gzip (+6.0%) / 1148.3 → 1233.1 KB parsed (+7.4%); `@sentry` 160.2 KB gzip (unchanged, ceiling 165 KB intact); `framer-motion` +0.5 KB; `next-runtime` unchanged. The gate continues to enforce a +5% tolerance over the new baseline.
  2. **Seed the CI test database** the same way the e2e job already does: the `test` job now runs `prisma db push` → `npm run db:seed` → `npx tsx scripts/import-bangla-vasha.ts --yes` against its Postgres service before the suite (~25s total, measured locally against a scratch Postgres 16 with the identical sequence; the integration test then passes). `timeout-minutes` 15 → 20.
- **Rationale**: Per ADR-063's precedent, a baseline refresh is legitimate only with numbers and justification recorded here — the growth is real first-party product code, not SDK/vendor drift or a bundler artifact, and re-trimming it would mean removing shipped features. The integration test's guarantee (imported MCQs readable through the real `getQuestionsPage` path for both ecosystems) only means something against seeded data; weakening it to skip-on-empty would trade a true regression guard for a green checkmark.
- **Consequences**: `perf:check` is green again and will flag the *next* +5% regression from the Oct 20 floor. The `test` job's Postgres now mirrors production-shape data, so integration tests genuinely run in CI. Any future test that depends on imported/seeded data gets the same treatment — extend the prep step, never the assertions.

## ADR-067: E2E reliability — production runtime, honest gates, real a11y fixes

- **Date**: 2026-10-21
- **Status**: Accepted
- **Context**: With deploys gated on green CI (ADR-065), the `e2e` job was the last blocker — and it was not merely slow, it was *measuring the wrong runtime*. Three distinct classes of failure, each of which the suite reported as if it were a product bug:
  1. **Dev-runtime noise and latency.** The Playwright `webServer` ran `next dev`. Turbopack compiled routes on demand (cold navigations 10–90s, blowing the 20-min job budget on a serial `workers: 1` run), and Next's devtools per-component profiling (`app-page-turbo.runtime.dev.js`) called `performance.measure` with ZWSP-prefixed names and occasionally `end < start`, throwing uncaught "negative time stamp" pageerrors that the `browser-logs` fixture — correctly — fails audits on.
  2. **Rate-limit collisions from the test harness, not users.** Every full page load fires a boot `POST /api/auth/refresh`. The serial suite bursts past the per-IP default (`RL_REFRESH_PER_MIN=20`), so a boot refresh could be answered `429`; `AuthProvider`'s mount handler drops the user on *any* non-`401` failure, and the dashboard bounces to "Redirecting to login" mid-test — the "flaky session loss" that looked like a cookie/race bug. The pre-AuthExperience helpers also predated the wizard, filling the old flat `/login?register=true` form.
  3. **Genuine UI defects the audit exists to catch.** Six touch-target offenders below 44px (the audit's own baseline was 0) and a real WCAG AA contrast failure in the light dashboard theme.
  4. **A keyless-only product defect in the AI mock.** After the first three classes were fixed, CI still failed on the critical-journey spec: `নমুনা মক` generation returned `200 {"title":"Mock Test","questions":[]}` and the submit button never rendered. Root cause: `generateMockTest` calls `withFailover("solver", …)`, and the `MockProvider` is seeded by task name, so keyless `mockText("solver", …)` answered with the **solver** schema (`{"solution": …}`). `validateMockTestOutput` drops anything without a `questions` array, so the mock test came back empty. It only reproduced in CI because local dev has `GROQ_API_KEY` in `.env.local` — `env -u GROQ_API_KEY` in the shell does not suppress it (`next start` re-reads the file), so every "keyless" local run had silently been using Groq. The `401 (Unauthorized)` in the CI browser-log was an unrelated background request, not the cause.
- **Decision**:
  1. **Run e2e against the production runtime.** `playwright.config.ts` `webServer` is now `sh -c "test -f .next/BUILD_ID || npm run build; RL_REGISTER_PER_MIN=60 RL_REFRESH_PER_MIN=120 npm run start"`, with a 300s webServer timeout. The build runs once (`BUILD_ID` guard keeps local runs fast); CI starts from a clean checkout and pays ~2–3 min inside a 25-min job budget (20 → 25). No dev-only instrumentation, no per-route compile latency.
  2. **Scope rate-limit overrides to the e2e server only.** `RL_REGISTER_PER_MIN=60` (per-test user creation, default 3) and `RL_REFRESH_PER_MIN=120` (boot-refresh burst, default 20) — production defaults unchanged. The `AuthProvider` drop-on-`429` behaviour is left as-is: with a session-less boot there is no user to render, and the real-world burst rate is an order of magnitude below the default; the harness was the anomaly.
  3. **Share one honest auth helper.** `tests/e2e/auth-helpers.ts`: `registerViaApi` (API registration where auth is *setup* — byos, home-sprint, login) and `uiSignup`/`uiLogin` (the real AuthExperience wizard where the auth UI *is* the journey — the critical-journey spec). e2e registration auto-verifies because no email transport is configured.
  4. **Fix the defects, don't mask them.** Touch targets raised with real `min-h-11`/`min-w-11` on six components (no allowlist entries), and the light-theme `--text-muted` token darkened `oklch(0.55 0.025 80)` → `oklch(0.51 0.025 80)` (4.27:1 → 5.02:1 on the cream surface) so all ~896 muted-text usages clear AA. Spec-side determinism replaced races: explicit mode selection instead of relying on the one-shot `?mode=` intent, a bounded wait for the portaled confirm dialog (an instantaneous `isVisible()` raced the paint), and card-scoped, `exact`-where-needed BYOS assertions (strict-mode).
  5. **Teach the mock the mock-test schema.** `withFailover`/`resolveModelCandidates` take an optional `mockTask`; `generateMockTest` passes `mockTask: "mock-test"`, and `MockProvider` answers that seed with a valid `{title, questions:[…]}` payload (every question labelled `[MOCK]`). The solver path is untouched. A keyless mock test now renders a real, clearly-labelled test instead of an empty one. The spec captures the generation response so a future failure reports the status and body rather than a bare "button not visible", and `ai-registry.test.ts` pins both schemas.
- **Rationale**: A gate that fails on bundler instrumentation, harness-induced rate limits, or a missing `await` trains people to ignore it. Measuring the artefact that actually ships (the production build) and fixing the real violations keeps the check trustworthy — which is the precondition for gating production deploys on it. A keyless deployment silently rendering zero questions was a real bug the green-gate pressure surfaced, not a test artifact.
- **Consequences**: Full e2e went from 18 min / 14 failures to **2.3 min / 32 passing** locally (and keyless, against a seed-only CI-shape database). The `test` job runs `typecheck` → `lint` → `test --coverage` → `build`. The light-theme token change is a deliberate, slightly-darker muted that affects the whole dashboard (verified by `lint:tokens` + the audit's axe pass). `typecheck:tests` remains pre-existing-broken on `main` and is *not* a CI gate (out of scope, tracked separately).

## ADR-068: Bank taxonomy revision 2026-10-22 — regroup the Bangla grammar leaves, fold the dropped topics

- **Date**: 2026-10-22
- **Status**: Accepted
- **Context**: The Bangladesh Bank question bank had drifted away from its own architecture file. `database/data/bb-taxonomy.json` described a flat `ভাষা/` grammar branch (পদ, বাক্য, প্রত্যয়, সন্ধি, সমাস …) and five Math `Part_0x` groups, but the live data carried 13 flat Bangla grammar leaves, three literary-history leaves, 19 Math leaves the tree never had (Time/Work/Speed, Number Theory, Coordinate Geometry …) and an ICT `06_Database_and_Information_Systems` group. The practice picker therefore showed a tree that matched neither the architecture file nor the content, and the Bank exam config pointed at a `Part_06_Time_Work_and_Speed` domain that only existed because an importer had invented it. A revised architecture tree was supplied (`database/data/Bank/Taxonomy/Updated/Taxonomy.txt`): the Bangla root became `01_Bangla_Language_and_Literature` (matching the latin naming of the other five Bank subjects) and the flat grammar leaves were regrouped into শব্দতত্ত্ব · ধ্বনিতত্ত্ব · বাক্যতত্ত্ব · অর্থতত্ত্ব_ও_শব্দভাণ্ডার · অন্যান্য_আলোচ্য_বিষয়; the Math `Part_06` group and the ICT database / Digital-Bangladesh topics were dropped.
- **Decision**:
  1. **The revised tree is the single source of truth.** It is mirrored into the canonical architecture file (`Bank_Grade9_Question_Bank_Detailed.txt`), regenerated into `database/data/bb-taxonomy.json`, and the `Topic` tree is rebuilt from that JSON. Subject display names are the architecture node names verbatim (`BB_SUBJECT_META`).
  2. **Content follows the tree, never the other way round — and nothing is deleted.** `scripts/migrate-bank-taxonomy.ts` (dry run by default, `--yes` to apply) renames the Bank Bangla `Subject` row in place (same row id, so bookmarks/attempts/progress stay attached), rebuilds the `Topic` tree, re-points every Bank MCQ at a node of the new tree, prunes the removed topics and refreshes `Topic.questionCount`. The per-subject question count is asserted before and after, and every question keeps its row id. The mapping is data, not code: `scripts/bank-taxonomy-mapping.ts`.
  3. **A topic without a leaf counterpart folds onto the closest surviving node**, never onto a node outside the tree: legacy Math `Time/Work/Speed` → `Part_01_Arithmetic/Ratios_Proportions_and_Mixtures` (speed and work are proportion problems), `Number_System_and_Number_Theory` → `Part_01_Arithmetic/Real_Numbers`, ICT database / Digital-Bangladesh → `04_Networking_and_Web/World_Wide_Web_and_Cloud_Computing`; the Bangla literary-history sets (কথা-সাহিত্য / গদ্যের উৎপত্তি / নাটক) → the `আধুনিক যুগ` group node, because the revision has no leaf for literary history. Questions parked on the English *group* nodes (`Parts_of_Speech`, `Words_Vocabulary`, `Corrections_and_Agreement`) are distributed over their leaves by a content classifier.
  4. **The cross-ecosystem Bangla union requires BOTH trees to spell a leaf the same way.** The union pairs a leaf on one side with the leaf of the same relative path on the other side, so the regrouping alone would have silently dropped parts of the shared BCS + Bank Bangla pool (the BCS's বর্ণ leaf lost the Bank's 166, the literature leaves lost 324, one leaf picked up a whole sibling leaf's questions). The revision therefore realigned the BCS tree as well — same grouped grammar leaves, the same literary-history leaves on the Bank side — and NFC-normalised both architecture files, so every shared leaf matches byte-for-byte. `tests/unit/backend/bangla-taxonomy-parity.test.ts` guards the invariant; `scripts/migrate-bangla-taxonomy-alignment.ts` applies it to live data.
  5. **Importers target the new tree.** Every Bank importer (Bangla grammar / vasha / shondhi / samarthok / literature, English v1 + v2 + grammar, ICT v1 + v2, Math updated + updated-II) now writes to a node of the revised taxonomy; none of them creates a topic outside it any more.
- **Rationale**: The practice tree is a promise to the learner — "this is what the exam asks, grouped the way the syllabus groups it". A tree that silently disagrees with the architecture file (invented Math/ICT leaves) or with the content (13 flat grammar leaves) breaks that promise and makes every future migration guesswork. Folding the orphaned content into the closest surviving node keeps every MCQ reachable while making the file the single contract; keeping the subjects' MCQ rows (rather than re-importing them) is what preserves the ~14.5k Bank questions and their user data.
- **Consequences**: The Bank Bangla subject is renamed in the dashboard (`01_Bangla_Language_and_Literature`, like the other five Bank subjects) and the BCS Bangla subject now shows the same grouped grammar tree, so both ecosystems list identical Bangla topics with identical pools. The grammar branch is three levels deep, and a few leaves are deliberately coarse (e.g. `World_Wide_Web_and_Cloud_Computing` now also carries the ICT database and Digital-Bangladesh sets) because the revised tree has no finer node for them. Empty leaves (new grammar groups, author tiers, Financial Knowledge) stay in the tree but are pruned from the picker until content lands, exactly as before. The `bank.math.speed` exam domain was removed — its content is now covered by `bank.math.arithmetic`. The old mixed `বাক্য` leaf is split three ways (বাক্য_ও_বাক্যবিন্যাস · বাচ্য · এককথায়_প্রকাশ), so the 1,164-question pool is now reachable per topic instead of as one bucket — the total per topic is unchanged.

## ADR-069: সমার্থক_শব্দ placement — nest it under অর্থতত্ত্ব_ও_শব্দভাণ্ডার, restore the 382 rows a temp script displaced

- **Date**: 2026-10-25
- **Status**: Accepted
- **Context**: Two defects compounded on the same wrong path in both Bangla subjects (BCS 601, Bank 4958, both rooted at `01_বাংলা_ভাষা_ও_সাহিত্য`). (1) `scripts/seed-samarthok.ts` seeded the 200 synonym MCQs at `…/ভাষা/সমার্থক_শব্দ` — a direct child of the `ভাষা` branch — because its `LEAF` constant carried only the leaf name. ADR-068's grouped grammar tree puts that leaf under `অর্থতত্ত্ব_ও_শব্দভাণ্ডার`, so the Practice tab offered `সমার্থক_শব্দ` at the wrong level. (2) The seed also resolved its subjects by hardcoded `nameBn` (`বাংলা ভাষা ও সাহিত্য` / `01_Bangla_Language_and_Literature`), neither of which exists after ADR-068 renamed both to `01_বাংলা_ভাষা_ও_সাহিত্য` — the seed threw on lookup instead of seeding. A one-shot scratch script (`scripts/.tmp-set-samarthok.ts`, still untracked) then "fixed" the count by running `UPDATE "Question" SET path='…/ভাষা/সমার্থক_শব্দ', "topicId"=… WHERE id IN (200 RANDOM() ids)` per subject, dragging **192 BCS + 190 Bank** unrelated questions (সমাস, বাক্য_ও_বাক্যবিন্যাস, ধ্বনি_উচ্চারণপ্রণালী, আধুনিক_যুগ literature, author tiers …) into that path and orphaning them from their own leaves. Restoring `stored` vs live `Topic.questionCount` confirmed the damage: সমাস stored 461 vs live 448 (Δ 13 = its displaced rows), বাক্য 504 vs 483, ধ্বনি 381 vs 360 — i.e. the stale stored counts doubled as a checksum of exactly what had been moved.
- **Decision**:
  1. **Repair the placement, keep every row.** `scripts/repair-samarthok-placement.ts` (dry run by default, `--yes` to apply) moves 782 rows — 400 synonym rows (`path = direct ∧ subtopic = সমার্থক_শব্দ`) to `…/ভাষা/অর্থতত্ত্ব_ও_শব্দভাণ্ডার/সমার্থক_শব্দ`, and 382 displaced rows (`path = direct ∧ subtopic ≠ সমার্থক_শব্দ`) back to their own leaves — across 40 target paths, in one transaction with a pre-apply JSON snapshot of every touched row (`id, path, topicId, sourceKey`) for rollback. No row is deleted and nothing but `path`, `topicId`, and (below) `sourceKey` is written, so ids, options, answers and all user progress survive.
  2. **Displaced rows are restored by evidence, in a fixed order:** (a) *sibling evidence* — the mirrored row in the other ecosystem still sits at its canonical leaf, and that path's suffix (everything after the root segment) is matched onto this subject's own tree — 366 rows; (b) *unanimous subtopic majority* derived only from rows already resolved by (a) — 13; (c) a *unique `Topic` name* match for the row's `subtopic` (e.g. চণ্ডীমঙ্গল) — 1; (d) `classifyQuestion` from `scripts/untopiced-classifier.ts`, the same content rules `migrate-untopiced-questions.ts` already trusts — 2. Anything still unresolved is reported and skipped, never guessed: the applied run resolved 382/382.
  3. **`sourceKey` is rewritten only when it is provably derived from the damaged path** — i.e. `md5(subjectId|directPath|question)` still equals the stored value. That matched 200 rows (the BCS synonyms, whose keys the seed built at the wrong path) and they were re-keyed to `md5(subjectId|leafPath|question)`; legacy `sqlclone:<id>` keys and keys built from a row's *original* path were left byte-for-byte untouched, and a unique-constraint clash check drops any rewrite that would collide.
  4. **`Topic.questionCount` is refreshed for every Topic of both Bangla subjects** (stored := live subtree count), because strays leaving the `ভাষা` subtree change *ancestor* totals too — many restore into `সাহিত্য`, not `ভাষা`. The now-empty `…/ভাষা/সমার্থক_শব্দ` topic row is deliberately kept: it holds no questions, and `getExamSelectionTree` prunes zero-count nodes, so it disappears from the picker without dropping a taxonomy row.
  5. **The seed now nests and resolves instead of assuming.** `scripts/seed-samarthok.ts` walks the leaf segments one at a time (group node under `ভাষা`, leaf under the group, `depth = parent.depth + 1`) and resolves its subject + root prefix from the live topic tree — the unique subject owning a `<root>/ভাষা` branch — rather than a hardcoded `nameBn`/prefix; `subtopic` is set to the leaf name only. Re-running it against the repaired data is a no-op (`parsed=200 accepted=200`, `inserted=0` in both ecosystems).
  6. The repair script is a *writer* (`prisma.question.updateMany` / `tx.question.update`) that never touches text, so it is allowlisted in `tests/qb-import-gate-coverage.test.ts` with `allowedTextFields: []` — the gate still fails loudly if it ever grows one.
- **Rationale**: Path suffix matching across the two ecosystems is exact, not heuristic — the BCS and Bank Bangla trees are byte-aligned twins by design (ADR-068), so a row's sibling almost always *is* the row's own previous location; that resolved 96% of the damage and made the remaining steps a safety net rather than a guess. Reading the sibling's leaf instead of trusting `subtopic` matters because the temp script overwrote `topicId` but never `subtopic`, so the surviving label is independent evidence. Preferring `stored ≠ live` counts over re-deriving intent let the repair be checked *before* writing: restoring the displaced rows made live counts land exactly on the stored values (সমাস 461/461, বাক্য 504/504, ধ্বনি 381/381). Not forcing the leaf to exactly 200 is a data-integrity choice: six real BCS-paper synonym questions (44th–50th BCS) already live there and belong there, so the picker honestly shows **206**; trimming them to make a round number would be the same class of error as the temp script. Keeping the seed's segment walk (rather than hardcoding the two-level path) means the next taxonomy regroup moves the leaf by editing one constant.
- **Consequences**: The Practice tab now shows exactly one `সমার্থক_শব্দ` node per ecosystem, at `ভাষা › অর্থতত্ত্ব_ও_শব্দভাণ্ডার`, counting **206** (200 seeded + the 6 pre-existing BCS synonym rows); the stray `ভাষা/সমার্থক_শব্দ` node is pruned from the picker. The exam tree is served through `QueryCache`, so a running server reflects the repair at the next TTL expiry. `scripts/.tmp-set-samarthok.ts` remains in the tree, untracked and destructive — it must never be re-run (it selects 200 *random* rows per subject). Verification: `npm run typecheck` clean; `npm run test` reports the same 7 failures across `bangla-taxonomy-parity` / `bank-taxonomy-mapping` / `exam.test` that a pristine checkout of the parent commit already produces (they read static taxonomy JSON and mocked Prisma only — unrelated to this change), with the import-gate suite passing after the allowlist entry.

## ADR-070: Bangla root drift — align code and tests to `01_বাংলা_ভাষা_ও_সাহিত্য`

- **Date**: 2026-10-25
- **Status**: Accepted
- **Context**: The exact-canonical taxonomy commit (`f4222c6`, 2026-10-23) re-canonicalised **data only** — `database/data/bb-taxonomy.json`, `Subjects_Taxonomy(Bank).txt`, `Bank_Grade9_Question_Bank_Detailed.txt` and the BCS `taxonomy.json` all spell the Bank Bangla root `01_বাংলা_ভাষা_ও_সাহিত্য` (matching BCS and the live `Subject` rows: BCS 601 and Bank 4958 both carry that `nameBn`) — while the code sites consuming the ADR-068 latin spelling `01_Bangla_Language_and_Literature` were left untouched. `seedBbSubjects` matches `BB_SUBJECT_META.architectureName` against the JSON and throws `BB taxonomy drift: "01_Bangla_Language_and_Literature" not found in bb-taxonomy.json` (`scripts/seed-bb-subjects.ts:83`) before a single question is seeded, so the CI `test` and `e2e` jobs (both run `prisma db push` + `db:seed` + `import-bangla-vasha --yes` against a fresh Postgres) went red at `f4222c6` and stayed red — which, under the CI-gated deploy gate (ADR-065), left `Deploy` skipped on every push since. Six of the seven pre-existing unit failures were the same root (`bangla-taxonomy-parity` ×4, `bank-taxonomy-mapping` ×2). The same stale spelling was also a live-data defect: `exam-config/bank.ts`, `mapBankQuestionPath`, and the `nameBn`/path-prefix lookups in `import-bangla-grammar`, `import-bangla-vasha`, `seed-shondhi`, `seed-bangla-lit`, `mirror-bangla-bcs-to-bank` and `import-bank-exams` all targeted a root that no longer exists in the database, so they would resolve `null` (importers throw `Bangla subject missing in BCS/Bank`), emit paths outside the topic tree, or leave the Bank Bangla exam node unbound (`matchNameBn` misses, and its `paths` prefixes match no `Topic`).
- **Decision**:
  1. **`01_বাংলা_ভাষা_ও_সাহিত্য` is the one canonical Bank Bangla root and subject `nameBn`.** `BB_SUBJECT_META[0]` now carries it in both `nameBn` and `architectureName`, restoring the invariant `seed-bb-subjects.ts` depends on: the JSON root it matches *and* the `Subject` row it upserts on are the same string — so a seed run against production matches row 4958 instead of creating a second Bangla subject, and a fresh CI database creates the row production already has.
  2. **The latin spelling survives only as input.** `BB_BANGLA_ROOT` becomes canonical; `BB_BANGLA_ROOT_LATIN` (ADR-068) and `BB_BANGLA_ROOT_LEGACY` (`০১_…`, pre-revision) remain accepted *input* roots in `mapBankQuestionPath`, which always *emits* the canonical root — so a row written by an ADR-068-era importer still maps onto a real node.
  3. **All Bank-side consumers moved with it**: `backend/services/exam-config/bank.ts` (`BANGLA` → `rootSegment`, `matchNameBn` and the `ভাষা`/`সাহিত্য` domain path prefixes), the six Bangla importers (Bank `nameBn` lookup + Bank path prefix), and `classifyBankSubject`'s `BB_BANGLA` target.
  4. **Subject lookups accept every spelling the row has ever had** rather than exactly one: a shared `BANGLA_SUBJECT_NAMEBNS` list in `scripts/taxonomy.ts` is used on both ecosystems' lookups, because the BCS subject row reads `01_বাংলা_ভাষা_ও_সাহিত্য` in production while a freshly seeded database (and the content folder `database/data/ques/বাংলা ভাষা ও সাহিত্য/`) still reads `বাংলা ভাষা ও সাহিত্য` — the exact miss that made ADR-069's seed throw. The ecosystem id is always part of the query, so an alias can never cross the BCS/Bank boundary.
  5. **A test now guards the invariant that failed**: `bank-taxonomy-mapping.test.ts` asserts `BB_SUBJECT_META` `architectureName`/`nameBn` equal the `bb-taxonomy.json` roots exactly, so data and metadata can never again drift apart silently.
  6. **The selection tree keeps strict per-ecosystem counts.** The seventh failure was unrelated to the root: `exam.test.ts` still expected the sibling-fold that commit `d3dc858` deliberately removed (`fix: show strict per-ecosystem Bangla counts (no sibling fold)` — the picker reports each side's own rows; `buildCustomExam` and quick fetch still union). The stale assertion was rewritten to lock in the strict behaviour rather than reverting the product decision.
  7. **Left alone on purpose**: the one-shot migrations (`migrate-bank-taxonomy.ts`, `migrate-bank-subjects.ts`, `migrate-bangla-taxonomy-alignment.ts`) keep their historical constants — they address paths that no longer exist and are no-ops today; and the classifier plan keys in `untopiced-classifier.ts` / `repair-samarthok-placement.ts` are internal identifiers shared with `SUBJECT_PLANS`, not database names, so changing one without the other would break the lookup.
- **Rationale**: The data files and the production database agreed; only the code disagreed, and only on a handful of strings — so code follows data rather than reverting `f4222c6` and renaming the subject row again, which would repeat ADR-068's migration on live rows for no gain. Keeping the latin spelling as an *input* alias costs one `Set` membership and protects rows whose `path` was written while it was canonical. Accepting all three `nameBn` spellings rather than picking one keeps the importers runnable against every database shape that actually exists (production, freshly seeded CI, pre-ADR-068) without a data migration.
- **Consequences**: `prisma db seed` can run past `seedBbSubjects` again, which is what the CI `test` and `e2e` jobs were dying on, so the gated `Deploy` workflow can trigger. Bank Bangla paths written from here on carry the canonical root and therefore match live `Topic.path`s, and the Bank exam config binds to subject 4958 again. A residual gap is documented rather than fixed here: `SUBJECT_META[0].nameBn` stays `বাংলা ভাষা ও সাহিত্য` because it doubles as the content-folder name and the BCS fresh-seed row name, so a *fresh* database still creates the BCS Bangla subject under that name while production holds `01_বাংলা_ভাষা_ও_সাহিত্য` — harmless today (importers accept both spellings and `exam-config/bcs.ts` falls back to `rootSegment`), but the two must be reconciled before the BCS subject row is renamed again.

## ADR-071: Bangla shape — grouped `ভাষা/` is canonical; the flat branch was a data-only accident

- **Date**: 2026-10-25
- **Status**: Accepted
- **Context**: `f4222c6` ("adopt exact canonical Bangla taxonomy for BCS and Bank ecosystems") did two things, only one of which was intended to change behaviour. It re-canonicalised the Bangla **root** to `01_বাংলা_ভাষা_ও_সাহিত্য` (kept — ADR-070), and it **flattened the `ভাষা/` grammar branch** from ADR-068's five groups (শব্দতত্ত্ব · ধ্বনিতত্ত্ব · বাক্যতত্ত্ব · অর্থতত্ত্ব_ও_শব্দভাণ্ডার · অন্যান্য_আলোচ্য_বিষয়, 31 nodes) back to the canonical listings' 13 flat leaves (পদ · বাক্য · সন্ধি · সমাস …) — in both `taxonomy.json` and `bb-taxonomy.json`, and in all five architecture `.txt` listings that feed `scripts/generate-taxonomy.ts`. Nothing else in the data moved: outside `ভাষা/`, both JSONs were byte-identical to before, and the Bank `সাহিত্য/` branch was already at its final 52-node parity with BCS. The flattening left the repository split-brain: **production held the grouped shape** (per ecosystem: 31 grouped nodes carrying 3,954 questions on exact topic paths — ~7,908 under the group prefixes — while the 12 flat leaves the JSON now proposed carried **0 questions**), and so did every consumer of it: `mapBankQuestionPath` and the six Bangla importers emit grouped paths, `seed-samarthok`'s segment walk targets `অর্থতত্ত্ব_ও_শব্দভাণ্ডার/সমার্থক_শব্দ`, ADR-068 documented the grouping with a live migration already applied, ADR-069's সমার্থক_শব্দ nesting (and the repair run earlier the same day) only mean anything inside a group, and two unit failures were asserting exactly the grouped leaves that had disappeared. A fresh CI database built from the flat JSON would therefore have had none of the paths its own importers write.
- **Decision**:
  1. **The grouped `ভাষা/` tree is canonical**, confirmed 2026-10-25; the flat branch was a regeneration side effect, not a product decision. The Bengali root adopted by `f4222c6` stands (ADR-070) — root and shape are independent, and only the root had to move code.
  2. **The `.txt` sources were repaired first, then the JSONs regenerated** with `scripts/generate-taxonomy.ts` rather than hand-edited, so the `.txt` ↔ JSON round-trip stays byte-exact — a regeneration can never silently re-flatten the branch again. The grouped branch was restored in all five listings (`bcs_syllabus/BCS_Question_Bank_Detailed_9th-Grade_Architecture-Taxonomy.txt`, `Bank/Taxonomy/Bank_Grade9_Question_Bank_Detailed.txt` — the two the generator actually reads — plus `Subjects_Taxonomy(Bank).txt`, `BCS_Question_Taxonomy_Detailed_.txt`, `Bank_Question_Taxonomy_Detailed_.txt`), preserving each file's line endings.
  3. **Both ecosystems get BCS's spellings.** The pre-`f4222c6` Bank tree differed from the BCS one in exactly one leaf: `ধ্বনি_উচ্চারণপ্রণালী_ও_উচ্চারণের_স্থান` written with aspirated ছ/ফ instead of চ/প. Production already holds that mis-spelling as an **empty duplicate** topic beside the correct one, which carries all 381 questions — so restoring the mis-spelling would have failed `bangla-taxonomy-parity` (byte-identical leaf sets) *and* pointed at a zero-question row. Regenerated from the correct BCS branch, both JSONs now carry the spelling production's populated rows use.
  4. **Nothing outside `ভাষা/` was touched**: verified structurally identical to `HEAD` in both JSONs before committing.
  5. **Empty residue is reported, not written** (decision 2026-10-25): the ছ/ফ duplicate under `ধ্বনিতত্ত্ব`, the stray direct `ভাষা/সমার্থক_শব্দ` leaf left beside the groups in both ecosystems, and 26 Bank `সাহিত্য/` rows that exist only in production (20 of them mixed-script corruptions such as `03_জসীমউদ্দীν`, `14_हुमाय়ूν_آहমেদ`, `চর্যাপδ`, plus the stray `প্রাচীন_ও_মধ্যযুগ_সংক্ষিপ্ত` branch). **Zero questions sit on any of them**, so they are invisible to users; `seed-bb-subjects.ts` upserts only and never deletes, so a seed run leaves them in place. Clean-up is a separate, explicitly approved task.
- **Rationale**: The data files were the odd one out — production, the runtime path builders, the importers, the tests and both prior ADRs all agreed on grouped, and only 12 empty leaves argued for flat. Migrating ~8k live question paths per ecosystem to flat would have undone ADR-068's approved migration and ADR-069's সমার্থক_শব্দ nesting to satisfy a shape no code or user-facing screen asked for. Fixing the source `.txt` files rather than only the JSONs closes the loop that caused this: `f4222c6` flattened by regenerating from flat listings, so the listings themselves had to be right.
- **Consequences**: `prisma db seed` now builds the same grouped tree production already has, on a fresh CI database and against live data alike, so the `test` and `e2e` jobs can get past `db:seed` (their failure since `f4222c6`) and the CI-gated `Deploy` workflow can trigger. Local verification: `typecheck` clean, `lint:ui` clean, eslint zero errors on every non-ignored directory (the 71 remaining errors are gitignored `.vercel/output` artifacts that CI never sees; `scripts/**` is globally ignored by `eslint.config.mjs`), and **1833/1833 tests pass** (7 → 2 → 0 failures). Residual: the empty rows listed in decision 5 still exist in production until a separately approved cleanup.

## ADR-072: Four Bangla Grammar `.docx` sets imported into both ecosystems — two scoped gate waivers, re-point instead of copy

- **Date**: 2026-10-26
- **Status**: Accepted
- **Context**: Four `.docx` question sets supplied under `database/data/Bank/Bangla/Grammar/` — `Questions(Terminology)` (138 records), `Questions(বাগধারা)` (300), `Questions(পদ)` (200), `Questions(বাচ্য)` (100), **738 in all** — had to land in the Practice tab of *both* ecosystems under their proper `ভাষা/` leaves, with no MCQ duplicated against rows already in the database. Three things stood in the way. **(a)** `scanMca`'s import gate treats `EMPTY_EXPLANATION` and `DUPLICATE_OPTION` as fatal, and the sources genuinely carry both: 13 of the 138 Terminology records have no `ব্যাখ্যা` at all (equally absent in the older `.txt`, so this is the corpus, not an extraction loss), Terminology ১২২ keys `খ` and `ঘ` to the same word `কোষাধ্যক্ষ`, and পদ ৯৫ keys `ক` and `গ` to the same phrase — so a faithful import and a gated import were, on the face of it, mutually exclusive. **(b)** All 99 rows of বাচ্য content sat at the *unclassified* group node `01_বাংলা_ভাষা_ও_সাহিত্য/ভাষা` (`subtopic=""`, parked round-robin by `seed-questions.ts`) rather than at `বাক্যতত্ত্ব/বাচ্য` — skipping them would leave the section empty, copying them would duplicate them. **(c)** The dedup path keyed off the stored `Question.sourceKey`, which seeded rows carry as values like `sqlclone:64039`, so the `(subjectId, sourceKey)` lookup silently misses rows that are already there.
- **Decision**:
  1. **Pipeline mirrors the repo convention**: `.docx` → `scripts/docx-bangla-grammar-to-txt.py` → tracked one-record-per-line `.txt` under `database/data/Bank/Bangla/Grammar/txt/` → `scripts/import-bangla-grammar-ii.ts`. Nothing under `database/data/ques` walks this directory, so `db:seed` and `db:seed-questions` are unaffected — the new files are inert except to this importer.
  2. **Two gate waivers, each narrowed so a bug cannot hide behind them.** `EMPTY_EXPLANATION` is waived **only** when the source line carries no `ব্যাখ্যা:`/`Explanation:` marker *after the answer marker* — a record that has a marker but came back empty is a parsing defect and still blocks. `DUPLICATE_OPTION` is waived as-is: `correctAnswer` is stored as option **text**, so the keyed answer resolves unambiguously even when two options repeat. Any other fatal code still rejects. The rule lives in one exported function (`waiveGateCodes`) with unit coverage.
  3. **Re-point, never copy.** A row whose content already exists in the *same subject* at the unclassified `<root>/ভাষা` node is **moved** into its leaf (path, `topicId`, `topic`, `subtopic` updated — no new row). A row already at the right leaf is left alone; a row at any other leaf is left alone and reported with its path.
  4. **The stem index recomputes `sourceKey(subjectId, path, question)`** from each row's own columns instead of reading the stored column, and normalizes the stem (NFC + whitespace collapse) so two spellings of one question resolve to the same row. The stored value is still what the create path writes, so the unique index is never violated.
  5. **An empty source explanation never erases an existing one** — `buildUpdateData` falls back to the row's current `explanation`.
  6. **Answer repairs are done in-house, not via `parseLineTolerant`.** That function's Repairs 2 & 3 truncate everything after `Ans.`, dropping the explanation (logged as `P-D4`); this importer re-splices it. The 7 source quirks it repairs are logged individually: `colon` ×1, `stray-number` ×1, `gloss-answer` ×4, `letter-keyed` ×1.
- **Rationale**: The two waivers were approved explicitly, record by record, rather than by loosening the gate — the alternative (dropping 15 records) contradicts "import all of the MCQs as present", and inventing explanations or replacement options would have put content in the bank that no source contains. Re-pointing is the only move that satisfies both stated constraints at once: the বাচ্য rows become visible under their leaf *and* no second copy exists. Recomputing the stem key is what makes the no-duplicate guarantee hold against seeded rows whose stored key predates the current hashing scheme.
- **Consequences**: Live run (`--yes`), identical in BCS and Bangladesh Bank: **1476 record slots = 738 × 2 → 46 creates, 194 re-points, 1236 skips, 0 rejected, 0 unparsed**, with 7 repairs and 15 waivers. Per ecosystem the subject goes 6,099 → 6,122 rows and the leaves land at পরিভাষা **138** (exactly the document's record count), বাগধারা **171**, পদ **212**, বাচ্য **101**; the unclassified `ভাষা` node drops 99 → **2** rows. Verification on both ecosystems: **0 duplicate normalized stems** in any of the four leaves, **0 null `topicId`**, every `topic.questionCount` matches a prefix recount, and the 13 waived records are now the only rows in the subject with an empty explanation (a previously-held invariant, deliberately relaxed for exactly those 13). `typecheck` clean, `lint:ui` clean, eslint zero errors outside gitignored `.vercel/output`, **1844/1844 tests pass** including a new `tests/qb-import-bangla-grammar-ii.test.ts`. Residual: the 2 `ভাষা` rows whose content is not in any of the four documents are left where they are.

## ADR-073: Analytical Skills `.docx` import — Bank-only leaf routing, answer-suffix repair, and one row per question

- **Date**: 2026-10-26
- **Status**: Accepted
- **Context**: Two documents under `database/data/Bank/Analytical Skills/` — `Questions(Coding–Decoding and Symbolic Logic).docx` (300 records) and `Questions(Number, letter and mixed series).docx` (359 records), 659 in all — had to land in the Practice tab of the Analytical Skills subject. That subject (id 4961, displayName `Analytical Skills`) exists **only in the `BANGLADESH_BANK` ecosystem** — BCS has no `04_Analytical_Skills` subject at all — so, unlike the Bangla Grammar import, this is a single-target run. The Practice tree's nine Analytical leaves (four groups × nine leaves) already exist as `Topic` rows with eight of them empty; the Coding document has no leaf whose name matches its topic, and both documents repeat themselves heavily (see below).
- **Decision**:
  1. **Pipeline mirrors the Bangla import**: `.docx` → `scripts/docx-analytical-skills-to-txt.py` → tracked one-record-per-line `.txt` under `database/data/Bank/Analytical Skills/txt/` → `scripts/import-analytical-skills.ts`. The converter asserts exactly four options with letters `A B C D` in order before emitting and drops only section headings (`Part 1…4:`) and the four numbered titles with no answer marker (`199. Number Series`, `205. Number Series`, `246. Number Series`, `265. Alphabetical Series`) — which is exactly what separates a title from a question when the source numbers both identically.
  2. **Leaf routing**. Series → `04_Analytical_Skills/04_Numerical_and_Series_Ability/Number_and_Alphabet_Series` (exact match, empty before). Coding–Decoding + Symbolic Logic → `04_Analytical_Skills/01_Verbal_Reasoning/Logical_Deduction_and_Syllogism` — no new leaf is created, since `Statement_and_Assumptions` is not a closer fit and inventing one would contradict "do not invent architecture" from the project AGENTS contract; that leaf already carried 305 reasoning questions.
  3. **Two answer repairs, both logged.** `answer-suffix` ×5 moves a trailing bracketed note from the answer tail into the explanation: `Answer: A. 41 (Standard position sum: G=7, U=21, M=13 → 7+21+13=41)` becomes `correctAnswer = "41"` plus the bracket as the explanation, and `A. EGTELLOC (Wait, reverse of COLLEGE is EGELLOC)` keeps the letter key and EGTELLOC while its note becomes the explanation — so no source content is lost and no markerless record has its explanation silently dropped. `answer-letter` ×6 fires where the answer words disagree with the keyed letter and resolves to the letter's option (e.g. `77. … Answer: A. 13 B. 14 …` → the key points at a different step). For each repair and for each waived record the source line is printed in the run log.
  4. **One row per question.** Both documents repeat themselves: 659 records hold 455 distinct questions — the coding file's 300 records are really only 133 distinct questions (one of them appears eight times). A `foldStem` key (lowercase, punctuation removed — on this corpus that merges one quoted/unquoted restatement and nothing else) collapses every variant of a stem onto a single row; the variant carrying an explanation wins, otherwise the first occurrence, and all 97 repeat groups plus their variants are written to the run report. Of those, 66 groups restate the same answer with reworded explanations, 21 keep the answer key but swap the distractors, and **10 disagree on the answer key** (e.g. `If Z=26, NET=39, then NUT=?` is keyed 55 in one form and 50 in another; `If SCHOOL is coded as LOOHCS, how is COLLEGE coded?` 55→EGELLOC vs 50→EGTELLOC, where the EGELLOC variant was kept precisely because it is the one that explains itself). This records 455 new rows instead of 659 and drops no *distinct* question.
  5. **Bank-specific gate waivers, reused verbatim from ADR-072** (the policy was imported, not re-implemented, so both importers cannot drift): the same `waiveGateCodes` applies the single approved rule — `EMPTY_EXPLANATION` waived only when the source line has no `Explanation:` marker after the answer (a non-empty marker that normalize to empty still blocks), `DUPLICATE_OPTION` always waivable because `correctAnswer` is stored as option TEXT. All 10 no-explanation-after-the-suffix-fix records (5 plain + 5 suffix-bearing, which now have an explanation) resolve this way.
  6. **Dedup against the database uses the same three-check order** as the Bangla importer (identical content at this leaf → skip; identical content elsewhere in the subject → skip + report; same normalized stem → refresh in place; else create), with `sourceKey` recomputed from `(subjectId, path, question)` per row; the Bank Analytical corpus is untouched before this run (305 rows, all at the verbal-reasoning leaf).
  7. **Field conventions matched to the existing 305 rows**: `topic`/`subtopic` = leaf basename, `difficulty: "MEDIUM"`, `year: null`, `questionType: SINGLE_CHOICE`, `sourceExam` = `Bank Analytical · coding-decoding` / `Bank Analytical · number-series` (the existing rows say `Bank Analytical · verbal-reasoning`), `questionNumber` left null, and an empty source explanation never erases an explanation a row already carries. `topic.questionCount` was refreshed on every touched leaf and ancestor group node from a fresh count.
- **Rationale**: Keeping the Coding set on the existing logical-reasoning leaf (rather than a new one) avoids a taxonomy edit the user did not ask for while staying accurate (coding/decoding *is* a Verbal Reasoning, Logical Deduction topic). Moving the trailing brackets instead of discarding them is the only repair that does not invent content or silently drop it: the single `answer-letter` code point where a record already records the corrected answer inside its own parentheses (`195. If SCHOOL …`) still stores the letter's option, with the parenthetical kept as the explanation verbatim, so a future data review can either trust or replace both together. Collapsing the repeated stems is deliberate even though it drops 204 records: the Practice tab draws randomly from a leaf, and a 300-row bank with 133 distinct questions would repeat a question in roughly half of a 20-question session.
- **Consequences**: Live run (`--yes`) on `BANGLADESH_BANK`: 659 record slots → 455 inserted, 204 repeat-folded, 0 updated, 0 rejected, 0 unparsed, 11 repairs, 29 gate-waivers. Leaf counts go `Logical_Deduction_and_Syllogism` **305 → 438** and `Number_and_Alphabet_Series` **0 → 322** (subject total 305 → 760). The repair distribution is `answer-suffix` ×5 (16, 121, 137, 195 in Coding; 28 in Series) and `answer-letter` ×6 (Series 77, 108, 151, 303, 319, 320); the waivers are `EMPTY_EXPLANATION` ×5 (44, 154, 234, 299, 304) and `DUPLICATE_OPTION` ×24. Verification on both leaves: **0 duplicate normalized stems introduced by this import**, all `topicId` non-null, all `topic.questionCount` matching recompute, and an idempotent re-run writes nothing (`inserted=0, updated=0, skipped=455, repeats=204`). `typecheck` clean, `lint:ui` clean, eslint clean (`tests/qb-import-analytical-skills.test.ts` added, covering `splitOptions`, both repairs via `resolveAnswer`, the now-three skip paths via `parseRecord`, and the `waiveGateCodes` policy), and the full suite stays at 1864/1864 pass. Residual: the subject already held 3 stem-duplicate pairs under verbal-reasoning (six rows, identical question with different correct answers/explanations) — pre-existing, untouched, and logged as out of scope here. The 11 conflicting answer keys listed above survive in 11 pairs of dropped variants so a future data review can swap a kept variant in without re-extracting the documents.

## ADR-074: Question dedupe scoped to (subjectId, path) — cross-subject content is legal

- **Date**: 2026-11-19
- **Status**: Accepted
- **Context**: The first-release cleanup (`scripts/clean-broken-questions.ts`) treated a DUPLICATE as
  "same normalized (question | correctAnswer | explanation) anywhere in the database" and deleted the
  losing row. Stage 1 of that cleanup removed 9,744 rows; 9,142 of them were flagged DUPLICATE but were
  actually the *other ecosystems'* copies of content that legitimately lives in both a BANGLADESH_BANK and
  a BCS practice pool (the Bangla union serves both subjects merged — see ADR-072/073). The staged run
  wiped essentially the whole BANGLADESH_BANK copy of shared content, which the read-path integration test
  surfaced as "BANGLADESH_BANK rows missing". The deletion was then partially repaired from the pre-deletion
  pg_dump backup (questions + UserQuestionProgress re-insert + QuestionAttempt relink); the invariant and
  dedupe policy were also found to be global.
- **Decision**: Dedup and the "globally unique identity" verify check now scope to a leaf —
  `(subjectId, path)` — so identical content at *different* subjects is treated as per-ecosystem pool
  content, not duplicates; only identical content within the *same* leaf triggers DUPLICATE removal (keep
  the lowest id). Cross-subject / cross-path sharing is expected and must not be deduped away.
- **Rationale**: One DB-wide content key cannot express a schema where subjects are the per-ecosystem
  units of personalization. Scoping to the leaf preserves intentional cross-listings while still catching
  true double-imports.
- **Consequences**: The cleanup plan/dedup now uses (subjectId, path) keys; the invariant check
  (`verifyInvariant`) validates uniqueness within the leaf; the Bangla/GKB restore state was reconciled
  (post-restore question count 46,886 = 47,175 − 187 SAFE (true double-imports) − 102 GROUP_WIPED (corrupt or
  empty-explanation, correctly removed)). Follow-up work: stage-2 cleanup must resolve the remaining
  4,458 STRUCTURAL_BROKEN ANSWER_MISMATCH rows (letter-prefixed answers such as `"d. 3"`) before re-running
  the post-clean invariant.

## ADR-075: Adaptive Exam V2.0 persistence — additive snapshots, separate verified corpus, no answer column on papers

- **Date**: 2026-11-22
- **Status**: Accepted
- **Context**: ADR-064 deliberately kept the syllabus-driven exam pipeline table-free, reusing the
  per-attempt question-set hash for immutability and explicitly leaving "a DB-backed
  versioning/content-snapshot table ... as a future option if multi-version history or auditable
  config edits are required". Adaptive Exam V2.0 is exactly that case: it needs versioned post-level
  profiles, immutable blueprints and candidate papers, a pre-submission answer key with entitlement,
  a verified historical corpus whose source claims stay distinct from independently checked answers,
  and an append-only decision trail. The existing seam cannot express these: `ExamAttempt` has no
  config version, profile snapshot or per-answer FK; `Question` has one `correctAnswer` and no
  provenance/verification/duplicate-group fields; paper detail and export already expose answer keys
  without entitlement. No historical answer, source, year or statistic may be fabricated, so none
  may be seeded by this change.
- **Decision**: Add twelve **new, additive** Prisma models — `AdaptiveExamProfile`,
  `HistoricalImportBatch`, `HistoricalImportIssue`, `HistoricalQuestion`,
  `HistoricalAnalyticsSnapshot`, `AdaptiveBlueprint`, `AdaptivePaperSnapshot`,
  `AdaptiveAnswerKey`, `CandidatePerformanceSnapshot`, `AdaptiveExamSession`,
  `AdaptiveScoreReport`, `AdaptiveAuditEvent` — plus two back-relation fields on `User`. No existing
  table changes semantics; no migration files (the repo pushes schema directly); no data backfill;
  no writes to `Question` or `ExamAttempt` from the historical pipeline. Profile and blueprint
  snapshots are content-hashed and immutable. `AdaptivePaperSnapshot` has **no answer column** —
  answers live only in `AdaptiveAnswerKey`, referenced one-to-one by `paperId`. Status/shape fields
  are `String`, validated against the unions in `backend/services/adaptive-exam/contracts.ts`
  (mirroring `VocabImportBatch.status` and `AuditLog.action`), keeping the app layer the single
  validation authority. `AdaptiveExamSession.legacyAttemptId` is a soft `Int?` link to
  `ExamAttempt.id`, not an FK, so the canonical submission writer stays untouched. Every new FK has
  an explicit index.
- **Rationale**: Additive-only DDL is safe under ADR-065's schema-before-code deploy ordering — the
  old deployment keeps working against the new empty tables. Keeping the code registry as the seed
  source preserves ADR-064's reviewability and unit-testability while making the DB snapshot
  authoritative **for a committed attempt only**, so a later profile edit cannot rewrite history.
  Separating the answer key structurally (not just by convention) turns the no-leak rule into a
  schema property: no paper read path can select a correct option. Preserving `claimedAnswer` and
  `verifiedAnswer` as distinct columns prevents a source claim from being silently promoted to a
  verified answer. String status fields avoid a second, drifting source of truth next to the
  TypeScript unions and avoid enum-value migrations.
- **Consequences**: `npx prisma validate` passes; `npm run db:push` must run before the code that
  uses these tables (already enforced by the production workflow in ADR-065). All twelve tables
  start **empty** — this ADR claims no historical data, counts or years. ADR-064's "no new DB
  tables" scope is superseded **only for the adaptive pipeline**; the syllabus-driven config and
  paper-assembly path is unchanged and still code-based. App-layer enforcement remains mandatory:
  profile `verificationStatus`, answer-key entitlement and metadata redaction are not DB-enforced.
  No API route, service implementation or UI ships in this ADR; retention for `AdaptiveAuditEvent`
  and `HistoricalQuestion` exceptions will be defined with the ingestion phase.

## ADR-076: Historical ingestion — source claims stay ineligible, preview rows are hidden until import

- **Date**: 2026-11-22
- **Status**: Accepted
- **Context**: ADR-075 created the historical tables but deferred ingestion semantics and
  retention. The repository contains raw BCS Uttoron JSON and six Bangladesh Bank Senior
  Officer (General) text files. Their answer letters are source claims; several rows carry
  explicit mismatch/no-answer caveats, there is no independent verified answer key, and no
  source supplies difficulty bands. Existing importers synthesise `MEDIUM` difficulty, which
  would fabricate a fact the adaptive pipeline must not claim. There is no staging table
  distinct from `HistoricalQuestion`.
- **Decision**: Implement Phase 05 with an explicit source catalogue and a strict ingestion
  pipeline. Only catalogue ids are resolvable; free-form paths/URLs are refused. BCS Uttoron
  is `DISCOVERY_ONLY` in this phase. Parsers preserve source-claimed answers separately,
  mark explicit caveats `DISPUTED`, leave difficulty `unclassified`, and always set
  `eligibleForPyq = false`. Automated verification can produce only `SOURCE_CLAIMED`,
  `DISPUTED` or `UNVERIFIED`; `CROSS_CHECKED`/`HUMAN_VERIFIED` require a separate human
  verification process. Preview writes rows under a `PREVIEW` batch, but repository reads
  filter on `importBatch.status = IMPORTED`, so preview rows cannot enter analytics or paper
  selection. Approval requires an authenticated actor; import and rollback are explicit,
  audited state transitions. Analytics thresholds and the decay parameter are disclosed
  governance/configuration values, never historical facts; `recurrenceRate` is observed
  frequency over comparable years, explicitly not a future-appearance probability.
- **Rationale**: This uses the ADR-075 schema without another migration while keeping the
  answer boundary one-way. Source claims remain preserved for audit, but the strict
  repository gate means a candidate paper can only ever draw from imported rows that were
  independently verified and explicitly flagged eligible. Refusing synthesised difficulty
  and question types avoids converting absent data into statistics.
- **Consequences**: No historical row is eligible after this phase; official simulation also
  remains disabled because both profiles are still `reviewed`. `HistoricalQuestion.contentHash`
  is used as the normalised-text fingerprint because no dedicated column exists; that
  overload is documented and must be revisited if exact record hashing is needed.
  `questionTypeDistribution` is always empty and near-duplicate counts remain zero with an
  explicit gap until the corpus records those facts. No new API route or UI ships here.


## ADR-077 — Adaptive Exam V2 implementation decisions (2026-11-28)

- **Status**: Accepted
- **Context**: The audit found a full-featured panel inside Real Exam with simulated generation,
  no verified answer authority, no durable session/report/library, and no trustworthy historical
  corpus. `docs/ADAPTIVE_EXAM_IMPLEMENTATION_PLAN.md` records the ten defaults (D1–D10) approved
  before implementation; ADR-075/076 created and governed the persistence layer but did not
  authorize any profile or answer as official.
- **Decision** (D1–D10):
  1. Supplied BCS/Bank marks tables are **project-supplied baselines**, not official proof. Seeds are
     `reviewed`/`provisionally configured` and never `approved` without evidence.
  2. Missing profiles (BCS Special, Bank AD/Officer General/ICT/Cash/Assistant Manager) are seeded as
     provisional configurations using the supplied tables; official simulation stays disabled.
  3. "Others" uses extensible catalog rows (`OTHERS_PETROBANGLA`, `OTHERS_BEPZA`, `OTHERS_BEZA`,
     `OTHERS_BIDA`, `OTHERS_NSI`) with no unverified syllabus claim.
  4. `Question.correctAnswer` maps to `claimedAnswer` only. Only the verification workflow may set
     `verifiedAnswer`. Difficulty remains unclassified until sourced.
  5. AI answers are claims until an independent verifier agrees; a paper cannot be published on an
     unverified answer key. No zero-score or guessed `"A"` fallback exists.
  6. Generation is batched (5–10 questions per provider call) inside a durable job; no 200-call
     synchronous path. Provider/model/usage/duration are recorded through the shared AI
     ledger and a provenance-derived rollup on the job; no unmetered generation is allowed.
  7. Exact, near and template duplicates are rejected globally. `conceptKey(...)` coarse concepts
     use a per-paper multiset so repeats count against the cap; deliberate PYQ repetition is allowed
     only in explicit revision mode, never inside one paper.
  8. Published papers are public; upcoming papers expose metadata only until `availableFrom`;
     private attempts, answers and scores never enter another candidate's view.
  9. The standalone tab is registered through the existing dashboard tab seam; Real Exam keeps only
     a CTA. Submission recovery persists a pending payload before the request and reconciles through
     `submission-status` with the original idempotency key.
  10. `NEXT_PUBLIC_ADAPTIVE_EXAM_V2=false` hides the tab/entry points; the flag defaults to enabled
      unless explicitly disabled, and API authorization is independent of it.
- **Rationale**: This preserves the audit's evidence boundary while making the product usable:
  provisional profiles can be tested, unverified source answers can be audited, and no generated
  paper can leak an unverified key. The durable job/session seam respects serverless limits and
  keeps scoring server-authoritative. No new runtime dependency was added.
- **Consequences**: The immutable audit baseline remains unchanged; remediation is tracked in the
  implementation plan and tests. A working-database `db:push` succeeded including the additive
  telemetry column, and the `adaptive-exam` tab was added to the 20-tab Playwright baseline; the
  staged real-provider exit runs and production/live Vercel verification are still required before
  claiming full production readiness.

## ADR-078 — Vercel AI Gateway for Adaptive Exam generation (2026-11-29)
- **Status**: Accepted.
- **Context**: Groq's free key hit its daily token cap during staged Adaptive Exam runs, blocking
  verified paper generation. Vercel AI Gateway exposes a flat, OpenAI-compatible REST endpoint and
  lists `nvidia/nemotron-3.5-lightning-free` at zero token cost. The project already depends on
  `@ai-sdk/groq`, which talks OpenAI-compatible chat completions, so no new package is needed.
- **Decision**:
  1. Add a `gateway` provider (`backend/ai/providers/gateway.ts`) built on the existing
     `@ai-sdk/groq` client with `AI_GATEWAY_BASE_URL` (default `https://ai-gateway.vercel.sh/v1`)
     and `AI_GATEWAY_API_KEY`. It records the real provider/model names and per-model catalog pricing
     (zero for the free Nemotron model).
  2. Scope it to the two Adaptive Exam tasks only: when the key is present, `question_generation`
     and `exam_generation` lead with `gateway`; every other AI surface keeps its prior provider
     order. This avoids silently changing Tutor/Solver/default behavior.
  3. Keep verification independent at the model level: generation uses `AI_GATEWAY_MODEL`
     (`nvidia/nemotron-3.5-lightning-free`), the solver uses `AI_GATEWAY_SOLVER_MODEL`
     (`openai/gpt-oss-20b`). Both are recorded on provenance; mock output still cannot verify answers.
  4. Store the key only in gitignored `.env.local` and Vercel environment variables — never in git.
- **Rationale**: A configuration-only model swap preserves the provider seam, the verification gate,
  and honest provenance. No dependency, schema, or API change was needed.
- **Consequences**: Vercel requires a valid credit card on the team before the gateway will serve
  requests, including for zero-priced models; until then the gateway returns
  `403 customer_verification_required` and the existing Groq/mock failover applies. Provider/model
  resolution is covered by `tests/unit/backend/ai-gateway.test.ts`.

## ADR-079 — Streaming adaptive practice adapted into the V2 verified seam (2026-11-29)
- **Status**: Accepted.
- **Context**: A standalone 5-question generator spec was proposed with streaming JSONL,
  adaptive difficulty, previous-question exclusion and BCS/Bank targeting. Taken verbatim it
  conflicts with this project's contract: it sends `correctAnswer` to the browser, publishes
  unverified AI answers, adds new top-level `lib/`/`hooks/` directories, emits AI-SDK frames
  that the consuming hook cannot parse, and references undefined `timestamp`/`random` variables
  for question ids. The user chose to adapt it safely rather than ship an isolated demo.
- **Decision**:
  1. Implement the flow inside Adaptive Exam V2, reusing its ports (`ai`, `verification`,
     `duplicateGate`, `identity`, `registry`) instead of a bare AI SDK call. Every accepted
     question passes independent verification and the duplicate gate; unverified items are
     dropped and an empty set fails loud. No mock fallback can satisfy a verified answer.
  2. Stream only candidate-safe fields as NDJSON (`progress` → `question`* → `meta` or
     `error`) through `runAdaptiveStreamRoute`, a sibling of `runAdaptiveRoute` with the same
     auth / same-origin / rate-limit / strict-body boundary. Correct options and explanations
     live in a server-side practice record and are released **only** by the submit endpoint.
  3. Store short-lived practice records in Redis via the existing shared client (30-minute
     TTL, in-memory fallback for local/test), keyed by userId + setId. No Prisma schema change.
  4. Keep client helpers in `frontend/lib/hooks/` and `frontend/components/dashboard/` per
     the architecture rules — no new top-level directories.
  5. Adapt difficulty server-side from a bounded performance signal, derive stable question
     ids from the dedupe fingerprint, and record truthful provider/model/usage/mock provenance.
- **Rationale**: This keeps the spirit of the spec (streaming, five questions, adaptive bands,
  no repeats, BCS/Bank, free Nemotron) without weakening the verified-answer gate or the
  architecture boundary. The answer-key release rule stays identical to the full V2 exam.
- **Consequences**: Two new endpoints, a dashboard panel and test coverage were added;
  the route-invariant test now explicitly permits the streaming wrapper. Gateway billing
  was subsequently configured and a live authenticated run produced verified questions
  with `provider: "gateway"`, no answer-key leak in the stream and a successful submit —
  see ADR-080. The mock path remains labelled and cannot produce verified answers.

## ADR-080 — Disable Nemotron reasoning at the gateway fetch seam (2026-11-29)
- **Status**: Accepted.
- **Context**: With the gateway key configured, Adaptive Exam generation still failed over
  to Groq. Raw REST probes showed Nemotron spending its entire 3.5k `maxTokens` budget on
  reasoning (`finish_reason: "length"`, empty `content`), taking 60–145s per batch. The
  `@ai-sdk/groq` client used for the OpenAI-compatible gateway only forwards
  `reasoningFormat` from provider options, so the documented
  `reasoning: { enabled: false }` toggle could not be set through `generateText`.
- **Decision**:
  1. Inject `reasoning: { enabled: false }` in `GatewayProvider` via the SDK's supported
     custom `fetch` option, patching the JSON body on every gateway chat request. It is a
     request-shape toggle only — no model, key or verification behaviour changes.
  2. Treat a malformed/truncated or short batch as a transient generation failure and
     retry it once with the same provider before failover; strip harmless unknown keys
     (e.g. a stray `format`) but keep the strict four-option, exactly-one-answer shape.
  3. Replace the long inline JSON example in the system prompt with an explicit field
     list and a "stop after the closing brace" instruction, which removed the repetitive
     key-loop degeneration observed in live batches.
- **Rationale**: The user asked for the free Nemotron model to be integrated, not silently
  replaced. Disabling reasoning is the gateway-supported way to make that model usable
  within the existing token budget without weakening verification or dedupe gates.
- **Consequences**: `tests/unit/backend/ai-gateway.test.ts` asserts the reasoning toggle;
  `tests/unit/backend/adaptive-generation-adapter.test.ts` covers a five-question Nemotron
  batch with a stray key, a truncated batch that retries, and a short batch that fails loud.
  A live authenticated run confirmed `provider: "gateway"`,
  `model: "nvidia/nemotron-3.5-lightning-free"`, no answer-key leak and submit 200.
  Truthful provider/model/usage are reported from the generation port; Nemotron's
  zero-priced model reports `costUsd: 0`.
