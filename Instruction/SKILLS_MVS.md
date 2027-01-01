# `.mvs` API & Authoring Reference (`SKILLS_MVS.md` — v1.0.0)

`.mvs` (**Moven Script**) is the human- and AI-readable **meaning/script source layer**.

## Ownership Boundaries
- **Owns:** script, spoken/display narration, on-screen text, visual intent, rhetorical method, purpose, tone keywords, audience, key facts, pause/landing intent, emphasis, and asset hints.
- **Does NOT own:** frame math, easing/spring code, renderer execution, export encoding, or arbitrary runtime code.

Keys such as `eval`, `renderFn`, `script`, `code`, `callback`, and `onFrame` are rejected by validation (`MVS_E090`).

## File Envelope
```text
// MVS1 | MOVEN SCRIPT v1.0.0 | ID <slug>
{ ...MvsDocument JSON... }
```

## Required Top-Level Fields
| Field | Type | Rule |
|---|---|---|
| `mvs` | `"MVS1"` | Required magic header |
| `version` | `"1.0.0"` | Semver, major version `1` |
| `id` | `string` | Non-empty slug |
| `title` | `string` | Non-empty film title |
| `subtitle` | `string` | May be empty |
| `brief` | `{ idea, audience, keyDetails, brandName?, collaboratorName?, tagline? }` | `idea` & `audience` non-empty |
| `intent` | `{ method, purpose, toneKeywords[], corePromise, emotionalArc }` | `method`: `narrative \| descriptive \| expository \| persuasive`; `purpose`: `product_ad \| lesson_lecture \| documentary \| informative_formality` |
| `voice` | `{ voiceName?, language?, paceNotes?, pronunciationNotes?[] }` | Optional metadata |
| `scenes[]` | `MvsScene[]` | At least 1 scene, unique `id` |
| `captions` | `{ enabled: boolean, styleHint? }` | `editorial_clean \| cinema_lower_third \| minimal_center \| lecture_crisp` |
| `metadata` | `{ createdAt, updatedAt, authoringSource, revision?, tags? }` | `authoringSource`: `human \| ai_director \| fixture \| import \| studio` |

## Scene Schema (`scenes[i]`)
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Unique across document; normalized to lowercase kebab-case |
| `label` | `string` | Human scene name |
| `role` | `hook \| build \| tension \| turn \| proof \| climax \| resolve` | First scene should be `hook`, last should be `resolve` |
| `narration` | `{ spokenText, displayText }` | `spokenText` may include `<breath>` or `<pause:500ms>`; `displayText` is clean viewer text |
| `onScreenText` | `{ headline?, subtitle?, caption? }` | Explicit screen copy |
| `visualIntent` | `string` | Plain-language visual direction |
| `pauseIntent` | `none \| breath_catch \| thought_settle \| dramatic_turn \| scene_drift \| landing_hold` | Informs beat spacing |
| `emphasis` | `quiet \| warm \| steady \| bright \| tense \| triumphant` | Energy cue |
| `notes` | `string?` | Optional director note |
| `assetHints[]` | `{ id?, kind, description, mood?, required? }[]` | `kind`: `video \| image \| overlay \| graphic \| font \| lut \| audio_music \| audio_sfx \| voice` |

## Runtime API
- `parseMvs(raw)` -> `{ ok, document, diagnostics }` (`src/engine/mvs/parser.ts`)
- `validateMvs(doc)` -> `{ ok, diagnostics }` with exact `path` + `reason` + `code`
- `normalizeMvs(doc)` -> canonicalized `MvsDocument`
- `serializeMvs(doc)` -> byte-stable `.mvs` text
- `mvsToScenePlan(doc)` -> `MvsScenePlan` input for `.mv` authoring

## Golden Copy-Paste Fixtures
See `src/engine/mvs/fixtures.ts` and `Instruction/Fixtures/*.mvs`:
- `documentary` (`doc-coastal-light.mvs`)
- `product` (`prod-cadence-timer.mvs`)
- `lesson` (`lesson-cubic-splines.mvs`)
- `informative` (`info-grid-resilience.mvs`)
