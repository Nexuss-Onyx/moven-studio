/**
 * Moven Script Format — `.mvs` Parser, Validator & Normalizer
 */

import {
  MVS_ASSET_HINT_KINDS,
  MVS_EMPHASIS_LEVELS,
  MVS_MAGIC,
  MVS_METHODS,
  MVS_PAUSE_INTENTS,
  MVS_PURPOSES,
  MVS_SCENE_ROLES,
  MVS_VERSION,
  type MvsAssetHint,
  type MvsAssetHintKind,
  type MvsDiagnostic,
  type MvsDocument,
  type MvsEmphasisLevel,
  type MvsMethod,
  type MvsParseResult,
  type MvsPauseIntent,
  type MvsPurpose,
  type MvsScene,
  type MvsSceneRole,
  type MvsValidationResult,
} from './schema';

const ROLE_SET = new Set<string>(MVS_SCENE_ROLES);
const METHOD_SET = new Set<string>(MVS_METHODS);
const PURPOSE_SET = new Set<string>(MVS_PURPOSES);
const PAUSE_SET = new Set<string>(MVS_PAUSE_INTENTS);
const EMPHASIS_SET = new Set<string>(MVS_EMPHASIS_LEVELS);
const ASSET_KIND_SET = new Set<string>(MVS_ASSET_HINT_KINDS);

const FORBIDDEN_CODE_KEYS = ['renderFn', 'script', 'eval', 'code', 'callback', 'onFrame'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Strip control chars and collapse whitespace cleanly. */
export function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove spoken-only markup tags such as <breath> or <pause:400ms> for clean display text. */
export function stripSpokenMarkup(text: string): string {
  return cleanText(text.replace(/<[^>]+>/g, ' ').replace(/\s+([.,!?;:])/g, '$1'));
}

export function slugifyId(input: string, fallback = 'item'): string {
  const slug = cleanText(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

/**
 * Validate an unknown value as a strict MvsDocument.
 * Every diagnostic carries an actionable `path` and plain-language `reason`.
 */
export function validateMvs(input: unknown): MvsValidationResult {
  const diagnostics: MvsDiagnostic[] = [];
  const err = (code: string, path: string, reason: string) => {
    diagnostics.push({ level: 'error', code, path, reason });
  };
  const warn = (code: string, path: string, reason: string) => {
    diagnostics.push({ level: 'warning', code, path, reason });
  };

  if (!isRecord(input)) {
    err('MVS_E001', '$', 'Document root must be a JSON object.');
    return { ok: false, diagnostics };
  }

  // Reject executable code or frame-math bleed inside script layer
  for (const bad of FORBIDDEN_CODE_KEYS) {
    if (bad in input) {
      err('MVS_E090', `$.${bad}`, `.mvs holds meaning/script only; "${bad}" is not allowed in this layer.`);
    }
  }

  if (input.mvs !== MVS_MAGIC) {
    err('MVS_E002', '$.mvs', `Expected magic header "${MVS_MAGIC}", received ${JSON.stringify(input.mvs)}.`);
  }
  if (typeof input.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(input.version)) {
    err('MVS_E003', '$.version', 'Version must be a semver string (e.g. "1.0.0").');
  } else if (input.version.split('.')[0] !== MVS_VERSION.split('.')[0]) {
    err('MVS_E004', '$.version', `Unsupported major version "${input.version}"; expected major version 1.x.x.`);
  }

  if (!cleanText(input.id)) {
    err('MVS_E010', '$.id', 'Document id is required and must be a non-empty string.');
  }
  if (!cleanText(input.title)) {
    err('MVS_E011', '$.title', 'Document title is required and must be a non-empty string.');
  }
  if (typeof input.subtitle !== 'string') {
    err('MVS_E012', '$.subtitle', 'Subtitle must be a string (may be empty).');
  }

  // brief
  if (!isRecord(input.brief)) {
    err('MVS_E020', '$.brief', 'brief must be an object with idea, audience, and keyDetails.');
  } else {
    if (!cleanText(input.brief.idea)) {
      err('MVS_E021', '$.brief.idea', 'brief.idea must be a non-empty string describing the film.');
    }
    if (!cleanText(input.brief.audience)) {
      err('MVS_E022', '$.brief.audience', 'brief.audience must be a non-empty string.');
    }
    if (typeof input.brief.keyDetails !== 'string') {
      err('MVS_E023', '$.brief.keyDetails', 'brief.keyDetails must be a string.');
    }
  }

  // intent
  if (!isRecord(input.intent)) {
    err('MVS_E030', '$.intent', 'intent must be an object with method, purpose, toneKeywords, corePromise, and emotionalArc.');
  } else {
    if (typeof input.intent.method !== 'string' || !METHOD_SET.has(input.intent.method)) {
      err('MVS_E031', '$.intent.method', `method must be one of: ${MVS_METHODS.join(', ')}.`);
    }
    if (typeof input.intent.purpose !== 'string' || !PURPOSE_SET.has(input.intent.purpose)) {
      err('MVS_E032', '$.intent.purpose', `purpose must be one of: ${MVS_PURPOSES.join(', ')}.`);
    }
    if (!Array.isArray(input.intent.toneKeywords) || input.intent.toneKeywords.filter((k) => cleanText(k)).length === 0) {
      err('MVS_E033', '$.intent.toneKeywords', 'toneKeywords must be a non-empty array of strings.');
    }
    if (!cleanText(input.intent.corePromise)) {
      err('MVS_E034', '$.intent.corePromise', 'corePromise must be a non-empty string.');
    }
    if (!cleanText(input.intent.emotionalArc)) {
      err('MVS_E035', '$.intent.emotionalArc', 'emotionalArc must be a non-empty string.');
    }
  }

  // voice
  if (!isRecord(input.voice)) {
    err('MVS_E040', '$.voice', 'voice must be an object.');
  } else if (input.voice.pronunciationNotes !== undefined) {
    if (!Array.isArray(input.voice.pronunciationNotes)) {
      err('MVS_E041', '$.voice.pronunciationNotes', 'pronunciationNotes must be an array.');
    } else {
      input.voice.pronunciationNotes.forEach((note, idx) => {
        if (!isRecord(note) || !cleanText(note.term) || !cleanText(note.pronunciation)) {
          err('MVS_E042', `$.voice.pronunciationNotes[${idx}]`, 'Each pronunciation note requires non-empty term and pronunciation.');
        }
      });
    }
  }

  // scenes
  if (!Array.isArray(input.scenes) || input.scenes.length === 0) {
    err('MVS_E050', '$.scenes', 'scenes must be a non-empty array containing at least one scene.');
  } else {
    const seenIds = new Set<string>();
    input.scenes.forEach((scene, i) => {
      const p = `$.scenes[${i}]`;
      if (!isRecord(scene)) {
        err('MVS_E051', p, 'Each scene must be an object.');
        return;
      }
      const id = cleanText(scene.id);
      if (!id) {
        err('MVS_E052', `${p}.id`, 'Scene id is required.');
      } else if (seenIds.has(id)) {
        err('MVS_E053', `${p}.id`, `Duplicate scene id "${id}". Scene ids must be unique.`);
      } else {
        seenIds.add(id);
      }
      if (!cleanText(scene.label)) {
        err('MVS_E054', `${p}.label`, 'Scene label is required.');
      }
      if (typeof scene.role !== 'string' || !ROLE_SET.has(scene.role)) {
        err('MVS_E055', `${p}.role`, `Scene role must be one of: ${MVS_SCENE_ROLES.join(', ')}.`);
      }
      if (!isRecord(scene.narration)) {
        err('MVS_E056', `${p}.narration`, 'Scene narration must be an object with spokenText and displayText.');
      } else {
        if (typeof scene.narration.spokenText !== 'string') {
          err('MVS_E057', `${p}.narration.spokenText`, 'spokenText must be a string.');
        }
        if (typeof scene.narration.displayText !== 'string') {
          err('MVS_E058', `${p}.narration.displayText`, 'displayText must be a string.');
        }
        if (!cleanText(scene.narration.spokenText) && !cleanText(scene.narration.displayText)) {
          warn('MVS_W001', `${p}.narration`, 'Scene has no narration text; ensure visual intent carries the beat.');
        }
      }
      if (!isRecord(scene.onScreenText)) {
        err('MVS_E059', `${p}.onScreenText`, 'onScreenText must be an object.');
      }
      if (!cleanText(scene.visualIntent)) {
        err('MVS_E060', `${p}.visualIntent`, 'visualIntent is required and must describe what should be seen.');
      }
      if (typeof scene.pauseIntent !== 'string' || !PAUSE_SET.has(scene.pauseIntent)) {
        err('MVS_E061', `${p}.pauseIntent`, `pauseIntent must be one of: ${MVS_PAUSE_INTENTS.join(', ')}.`);
      }
      if (typeof scene.emphasis !== 'string' || !EMPHASIS_SET.has(scene.emphasis)) {
        err('MVS_E062', `${p}.emphasis`, `emphasis must be one of: ${MVS_EMPHASIS_LEVELS.join(', ')}.`);
      }
      if (!Array.isArray(scene.assetHints)) {
        err('MVS_E063', `${p}.assetHints`, 'assetHints must be an array.');
      } else {
        scene.assetHints.forEach((hint, hi) => {
          const hp = `${p}.assetHints[${hi}]`;
          if (!isRecord(hint)) {
            err('MVS_E064', hp, 'Each asset hint must be an object.');
            return;
          }
          if (typeof hint.kind !== 'string' || !ASSET_KIND_SET.has(hint.kind)) {
            err('MVS_E065', `${hp}.kind`, `asset hint kind must be one of: ${MVS_ASSET_HINT_KINDS.join(', ')}.`);
          }
          if (!cleanText(hint.description)) {
            err('MVS_E066', `${hp}.description`, 'asset hint description is required.');
          }
        });
      }
    });

    const lastScene = input.scenes[input.scenes.length - 1];
    if (isRecord(lastScene) && lastScene.role !== 'resolve') {
      warn('MVS_W002', `$.scenes[${input.scenes.length - 1}].role`, 'Closing scene role is not "resolve"; verify the ending lands intentionally.');
    }
    const firstScene = input.scenes[0];
    if (isRecord(firstScene) && firstScene.role !== 'hook') {
      warn('MVS_W003', '$.scenes[0].role', 'Opening scene role is not "hook"; verify frame 0 immediately draws attention.');
    }
  }

  // captions
  if (!isRecord(input.captions) || typeof input.captions.enabled !== 'boolean') {
    err('MVS_E070', '$.captions', 'captions must be an object with boolean "enabled".');
  }

  // metadata
  if (!isRecord(input.metadata)) {
    err('MVS_E080', '$.metadata', 'metadata must be an object with createdAt, updatedAt, and authoringSource.');
  } else {
    if (!cleanText(input.metadata.createdAt)) {
      err('MVS_E081', '$.metadata.createdAt', 'metadata.createdAt must be a non-empty ISO timestamp string.');
    }
    if (!cleanText(input.metadata.updatedAt)) {
      err('MVS_E082', '$.metadata.updatedAt', 'metadata.updatedAt must be a non-empty ISO timestamp string.');
    }
    const allowedSources = ['human', 'ai_director', 'fixture', 'import', 'studio'];
    if (typeof input.metadata.authoringSource !== 'string' || !allowedSources.includes(input.metadata.authoringSource)) {
      err('MVS_E083', '$.metadata.authoringSource', `authoringSource must be one of: ${allowedSources.join(', ')}.`);
    }
  }

  return {
    ok: !diagnostics.some((d) => d.level === 'error'),
    diagnostics,
  };
}

/**
 * Deterministic normalizer: cleans text, ensures unique slugified scene IDs,
 * syncs spoken/display narration fallbacks, and preserves canonical structure.
 */
export function normalizeMvs(doc: MvsDocument): MvsDocument {
  const usedIds = new Set<string>();
  const normalizedScenes: MvsScene[] = doc.scenes.map((scene, idx) => {
    let baseId = slugifyId(scene.id || scene.label, `scene-${idx + 1}`);
    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId}-${suffix++}`;
    }
    usedIds.add(uniqueId);

    const rawSpoken = cleanText(scene.narration.spokenText);
    const rawDisplay = cleanText(scene.narration.displayText);
    const spokenText = rawSpoken || rawDisplay;
    const displayText = rawDisplay || stripSpokenMarkup(rawSpoken);

    const role: MvsSceneRole = ROLE_SET.has(scene.role) ? scene.role : idx === 0 ? 'hook' : idx === doc.scenes.length - 1 ? 'resolve' : 'build';
    const pauseIntent: MvsPauseIntent = PAUSE_SET.has(scene.pauseIntent) ? scene.pauseIntent : idx === doc.scenes.length - 1 ? 'landing_hold' : 'breath_catch';
    const emphasis: MvsEmphasisLevel = EMPHASIS_SET.has(scene.emphasis) ? scene.emphasis : 'steady';

    const assetHints: MvsAssetHint[] = scene.assetHints.map((h, hi) => ({
      id: h.id ? slugifyId(h.id, `${uniqueId}-hint-${hi + 1}`) : `${uniqueId}-hint-${hi + 1}`,
      kind: (ASSET_KIND_SET.has(h.kind) ? h.kind : 'image') as MvsAssetHintKind,
      description: cleanText(h.description),
      ...(h.mood ? { mood: cleanText(h.mood) } : {}),
      required: Boolean(h.required ?? true),
    }));

    const onScreenText: MvsScene['onScreenText'] = {};
    if (cleanText(scene.onScreenText.headline)) onScreenText.headline = cleanText(scene.onScreenText.headline);
    if (cleanText(scene.onScreenText.subtitle)) onScreenText.subtitle = cleanText(scene.onScreenText.subtitle);
    if (cleanText(scene.onScreenText.caption)) onScreenText.caption = cleanText(scene.onScreenText.caption);

    return {
      id: uniqueId,
      label: cleanText(scene.label) || `Scene ${idx + 1}`,
      role,
      narration: {
        spokenText,
        displayText,
      },
      onScreenText,
      visualIntent: cleanText(scene.visualIntent),
      pauseIntent,
      emphasis,
      ...(cleanText(scene.notes) ? { notes: cleanText(scene.notes) } : {}),
      assetHints,
    };
  });

  const toneKeywords = Array.from(
    new Set(doc.intent.toneKeywords.map((k) => cleanText(k).toLowerCase()).filter(Boolean))
  );

  const method: MvsMethod = METHOD_SET.has(doc.intent.method) ? doc.intent.method : 'narrative';
  const purpose: MvsPurpose = PURPOSE_SET.has(doc.intent.purpose) ? doc.intent.purpose : 'documentary';

  const voice: MvsDocument['voice'] = {
    ...(cleanText(doc.voice.voiceName) ? { voiceName: cleanText(doc.voice.voiceName) } : {}),
    ...(cleanText(doc.voice.language) ? { language: cleanText(doc.voice.language) } : { language: 'en-US' }),
    ...(cleanText(doc.voice.paceNotes) ? { paceNotes: cleanText(doc.voice.paceNotes) } : {}),
    ...(doc.voice.pronunciationNotes && doc.voice.pronunciationNotes.length > 0
      ? {
          pronunciationNotes: doc.voice.pronunciationNotes.map((p) => ({
            term: cleanText(p.term),
            pronunciation: cleanText(p.pronunciation),
          })),
        }
      : {}),
  };

  return {
    mvs: MVS_MAGIC,
    version: MVS_VERSION,
    id: slugifyId(doc.id, 'film'),
    title: cleanText(doc.title),
    subtitle: cleanText(doc.subtitle),
    brief: {
      idea: cleanText(doc.brief.idea),
      audience: cleanText(doc.brief.audience),
      keyDetails: cleanText(doc.brief.keyDetails),
      ...(cleanText(doc.brief.brandName) ? { brandName: cleanText(doc.brief.brandName) } : {}),
      ...(cleanText(doc.brief.collaboratorName) ? { collaboratorName: cleanText(doc.brief.collaboratorName) } : {}),
      ...(cleanText(doc.brief.tagline) ? { tagline: cleanText(doc.brief.tagline) } : {}),
    },
    intent: {
      method,
      purpose,
      toneKeywords,
      corePromise: cleanText(doc.intent.corePromise),
      emotionalArc: cleanText(doc.intent.emotionalArc),
    },
    voice,
    scenes: normalizedScenes,
    captions: {
      enabled: Boolean(doc.captions.enabled),
      ...(doc.captions.styleHint ? { styleHint: doc.captions.styleHint } : { styleHint: 'editorial_clean' }),
    },
    metadata: {
      createdAt: cleanText(doc.metadata.createdAt),
      updatedAt: cleanText(doc.metadata.updatedAt),
      authoringSource: doc.metadata.authoringSource,
      ...(typeof doc.metadata.revision === 'number' ? { revision: doc.metadata.revision } : { revision: 1 }),
      ...(doc.metadata.tags && doc.metadata.tags.length > 0
        ? { tags: Array.from(new Set(doc.metadata.tags.map((t) => cleanText(t).toLowerCase()).filter(Boolean))) }
        : {}),
    },
  };
}

/**
 * Parse a JSON string (or object) into a validated, normalized MvsDocument.
 */
export function parseMvs(raw: string | unknown): MvsParseResult {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.replace(/^\/\/[^\n]*\n/, '').trim();
    try {
      candidate = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        document: null,
        diagnostics: [
          {
            level: 'error',
            code: 'MVS_E000',
            path: '$',
            reason: `Malformed .mvs JSON: ${(err as Error).message}`,
          },
        ],
      };
    }
  }

  const validation = validateMvs(candidate);
  if (!validation.ok) {
    return {
      ok: false,
      document: null,
      diagnostics: validation.diagnostics,
    };
  }

  const normalized = normalizeMvs(candidate as MvsDocument);
  return {
    ok: true,
    document: normalized,
    diagnostics: validation.diagnostics,
  };
}
