import { useCallback, useEffect, useRef, useState } from 'react';
import { ContinuousAudioEngine, type LiveMeterSnapshot } from './audio/dsp/playbackEngine';
import type { CompiledMvnFile, MvnSceneAct, MvnSourceProgram } from './engine/mvn/schema';
import { buildAgiQuietDawnProject } from './engine/presets';
import {
  applyReviewUpgradeToProject,
  buildOptimisticSeedProject,
  buildOptimisticScore,
  buildPlanBeatsFromProject,
  OPTIMISTIC_PALETTES,
  recommendProductionDecision,
  syncScriptToMvnProgram,
} from './engine/studio/sync';
import type {
  ModifyPlan,
  QuestionAnswerItem,
  QuestionRequest,
} from './engine/studio/modifyTypes';
import type {
  PipelineStageId,
  StudioProject,
  VideoReviewFinding,
} from './engine/studio/types';
import { analyzeContinuity } from './engine/voice/prosody';
import type { MasteringSettings, ProsodicMovement, VoiceScriptPlan } from './engine/voice/types';
import {
  analyzeBriefApi,
  answerQuestionApi,
  applyModificationApi,
  assembleShotKitBundleApi,
  generateScriptApi,
  getPendingQuestionApi,
  refineFeedbackApi,
  reviewVideoApi,
  rollbackModificationApi,
  synthesizeVoiceApi,
} from './services/api';
import { buildProjectAssetQuery } from './engine/studio/assetSync';
import { StageCanvas } from './components/StageCanvas';
import { PipelineRail } from './components/PipelineRail';
import {
  AnalyzeStagePanel,
  ClipsStagePanel,
  DecideStagePanel,
  PlanStagePanel,
  ScriptStagePanel,
} from './components/StagePanels';
import { MasteringRackPanel } from './components/MasteringRackPanel';
import { TimelineSyncPanel } from './components/TimelineSyncPanel';
import {
  PrepareExportPanel,
  PresentFeedbackPanel,
  ReviewStagePanel,
} from './components/ReviewAndExportPanels';
import { PresetsGallery } from './components/PresetsGallery';
import { ResearchStagePanel } from './components/ResearchStagePanel';
import { QuestionCard } from './components/QuestionCard';

type TopView = 'pipeline' | 'stage' | 'audio' | 'presets' | 'review';

const STORAGE_KEY = 'moven_studio_project_v2';
const SESSION_STORAGE_KEY = 'moven_studio_session_id_v1';

function loadOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[A-Za-z0-9_-]{1,80}$/.test(existing)) {
      return existing;
    }
    const created = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return 'default-session';
  }
}

function loadInitialProject(): StudioProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioProject;
      if (parsed?.mvnProgram?.acts?.length && parsed?.script?.movements?.length) {
        return parsed;
      }
    }
  } catch {
    // Fall back to flagship 60s AGI Quiet Dawn master film
  }
  return buildAgiQuietDawnProject();
}

export default function App() {
  const [project, setProject] = useState<StudioProject>(loadInitialProject);
  const [sessionId] = useState<string>(loadOrCreateSessionId);
  const [topView, setTopView] = useState<TopView>('pipeline');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [compiledBundle, setCompiledBundle] = useState<CompiledMvnFile | null>(null);

  // Audio DSP Engine
  const audioEngineRef = useRef<ContinuousAudioEngine | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [meter, setMeter] = useState<LiveMeterSnapshot | null>(null);

  // Async action states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isScripting, setIsScripting] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthError, setSynthError] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isRefining, setIsRefining] = useState(false);
  const [refineSuggestion, setRefineSuggestion] = useState<string | null>(null);
  const [pendingPlan, setPendingPlan] = useState<ModifyPlan | null>(null);
  const [pendingPlanFeedback, setPendingPlanFeedback] = useState<{ comment: string; feedbackId?: string } | null>(null);
  const [isApplyingPlan, setIsApplyingPlan] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<QuestionRequest | null>(null);
  const [isAnsweringQuestion, setIsAnsweringQuestion] = useState(false);

  useEffect(() => {
    const engine = new ContinuousAudioEngine();
    engine.setCallbacks(
      (snap) => setMeter(snap),
      () => setMeter((prev) => (prev ? { ...prev, isPlaying: false } : null))
    );
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
    };
  }, []);

  // Persist project state (omitting bulky audio base64 from localStorage quota)
  useEffect(() => {
    try {
      const toStore: StudioProject = { ...project, audioAsset: null };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore storage quota limits
    }
  }, [project]);

  // Silently hydrate live Moven Assets shot-kit bundle (backed by /api/v1/bundle + moven-assets.wasmer.app)
  const assetBundleKeyRef = useRef<string>('');
  useEffect(() => {
    const query = buildProjectAssetQuery(project, false);
    const cacheKey = JSON.stringify(query);
    if (assetBundleKeyRef.current === cacheKey) return;
    assetBundleKeyRef.current = cacheKey;

    let cancelled = false;
    void assembleShotKitBundleApi(query)
      .then((bundle) => {
        if (cancelled) return;
        setProject((prev) => {
          if (JSON.stringify(buildProjectAssetQuery(prev, false)) !== cacheKey) return prev;
          return { ...prev, assetBundle: bundle };
        });
      })
      .catch(() => {
        // Non-fatal: studio continues seamlessly with local deterministic engines
      });
    return () => {
      cancelled = true;
    };
  }, [project.id, project.decision.motionStyle, project.decision.durationTarget, project.decision.aspect, project.brief.brandName, project.brief.tagline, project.brief.idea, project.mvnProgram.duration]);

  // Check for pending agent clarification questions for this session
  useEffect(() => {
    let cancelled = false;
    void getPendingQuestionApi(sessionId)
      .then((res) => {
        if (!cancelled) setPendingQuestion(res.pending);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const handleAnswerQuestion = async (answers: QuestionAnswerItem[]) => {
    if (!pendingQuestion) return;
    setIsAnsweringQuestion(true);
    try {
      await answerQuestionApi({
        sessionId,
        questionRequestId: pendingQuestion.questionRequestId,
        answers,
      });
      setPendingQuestion(null);
    } finally {
      setIsAnsweringQuestion(false);
    }
  };

  const markComplete = useCallback((stage: PipelineStageId, next?: PipelineStageId) => {
    setProject((prev) => {
      const done = prev.completedStages.includes(stage)
        ? prev.completedStages
        : [...prev.completedStages, stage];
      return {
        ...prev,
        completedStages: done,
        activeStage: next ?? prev.activeStage,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const jumpToStage = useCallback((stage: PipelineStageId) => {
    setTopView('pipeline');
    setProject((prev) => ({ ...prev, activeStage: stage }));
  }, []);

  const handleSeek = useCallback((t: number) => {
    const safe = Math.max(0, Math.min(project.mvnProgram.duration, t));
    setCurrentTime(safe);
    if (project.audioAsset && audioEngineRef.current) {
      audioEngineRef.current.seek(safe);
    }
  }, [project.mvnProgram.duration, project.audioAsset]);

  // Stage 1: Analyze Request
  const handleBriefChange = (patch: Partial<StudioProject['brief']>) => {
    setProject((prev) => {
      const brief = { ...prev.brief, ...patch };
      const nextProgram = {
        ...prev.mvnProgram,
        author: brief.collaboratorName || prev.mvnProgram.author,
        subtitle: brief.tagline || prev.mvnProgram.subtitle,
        title: brief.brandName ? `${brief.brandName} — ${prev.script.title}` : prev.mvnProgram.title,
      };
      return { ...prev, brief, mvnProgram: nextProgram, updatedAt: new Date().toISOString() };
    });
  };

  const handleRunAnalyze = async (useAi: boolean) => {
    setAnalyzeError(null);
    if (!useAi) {
      const { analysis, decision } = recommendProductionDecision(project.brief);
      setProject((prev) => {
        const synced = syncScriptToMvnProgram(prev.mvnProgram, prev.script, {
          bpm: decision.bpm,
          aspect: decision.aspect,
          paletteKey: decision.motionStyle,
          brandName: prev.brief.brandName,
          collaboratorName: prev.brief.collaboratorName,
          tagline: prev.brief.tagline,
        });
        return {
          ...prev,
          analysis,
          decision,
          mvnProgram: synced,
          planBeats: buildPlanBeatsFromProject(prev.script, synced),
          completedStages: prev.completedStages.includes('analyze')
            ? prev.completedStages
            : [...prev.completedStages, 'analyze'],
        };
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const { analysis, decision, assetBundle } = await analyzeBriefApi(project.brief);
      setProject((prev) => {
        const synced = syncScriptToMvnProgram(prev.mvnProgram, prev.script, {
          bpm: decision.bpm,
          aspect: decision.aspect,
          paletteKey: decision.motionStyle,
          brandName: prev.brief.brandName,
          collaboratorName: prev.brief.collaboratorName,
          tagline: prev.brief.tagline,
        });
        return {
          ...prev,
          analysis,
          decision,
          assetBundle: assetBundle ?? prev.assetBundle ?? null,
          script: {
            ...prev.script,
            method: decision.method,
            purpose: decision.purpose,
            durationTarget: decision.durationTarget,
            voiceName: decision.voiceName,
            masteringPreset: { ...decision.mastering },
          },
          mvnProgram: synced,
          planBeats: buildPlanBeatsFromProject(prev.script, synced),
          completedStages: prev.completedStages.includes('analyze')
            ? prev.completedStages
            : [...prev.completedStages, 'analyze'],
        };
      });
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Stage 2: Update Decision (4 scripting × 4 delivery + voice + warmth + BPM + style)
  const handleUpdateDecision = (patch: Partial<StudioProject['decision']>) => {
    setProject((prev) => {
      const decision = { ...prev.decision, ...patch };
      const nextPalette = patch.motionStyle ? OPTIMISTIC_PALETTES[patch.motionStyle] : prev.mvnProgram.palette;
      const nextProgram: MvnSourceProgram = {
        ...prev.mvnProgram,
        bpm: decision.bpm,
        aspect: decision.aspect,
        palette: { ...nextPalette },
        defaultResolution: decision.resolution,
        defaultFps: decision.fps,
      };
      nextProgram.score = buildOptimisticScore(nextProgram.acts, nextProgram.duration, nextProgram.bpm, nextProgram.seed);
      return {
        ...prev,
        decision,
        script: {
          ...prev.script,
          method: decision.method,
          purpose: decision.purpose,
          durationTarget: decision.durationTarget,
          voiceName: decision.voiceName,
          ttsModel: decision.ttsModel,
          masteringPreset: { ...decision.mastering },
        },
        mvnProgram: nextProgram,
      };
    });
  };

  // Stage 4: Script edits & AI rewrite
  const handleUpdateMovement = (idx: number, patch: Partial<ProsodicMovement>) => {
    setProject((prev) => {
      const movements = prev.script.movements.map((m, i) => (i === idx ? { ...m, ...patch } : m));
      const script = { ...prev.script, movements };
      const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, script, {
        bpm: prev.decision.bpm,
        aspect: prev.decision.aspect,
        paletteKey: prev.decision.motionStyle,
        brandName: prev.brief.brandName,
        collaboratorName: prev.brief.collaboratorName,
        tagline: prev.brief.tagline,
      });
      return {
        ...prev,
        script,
        mvnProgram,
        planBeats: buildPlanBeatsFromProject(script, mvnProgram),
        continuityAudit: analyzeContinuity(script),
      };
    });
  };

  const handleAddMovement = () => {
    setProject((prev) => {
      const nextIdx = prev.script.movements.length + 1;
      const newMov: ProsodicMovement = {
        id: `m-${Date.now()}`,
        label: `Movement ${nextIdx}`,
        spokenText: 'And one more quiet detail makes all the difference. <breath> You feel it immediately.',
        displayText: 'And one more quiet detail makes all the difference. You feel it immediately.',
        voiceStyle: 'Warm, grounded, unhurried cadence.',
        emotionalIntensity: 0.6,
        pace: 'conversational',
        intentionalPauseMs: 550,
        pauseIntent: 'thought_settle',
        craftNote: 'Added movement.',
        crossfadeMs: 48,
      };
      const script = { ...prev.script, movements: [...prev.script.movements, newMov] };
      const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, script, {
        bpm: prev.decision.bpm,
        aspect: prev.decision.aspect,
        paletteKey: prev.decision.motionStyle,
        brandName: prev.brief.brandName,
        collaboratorName: prev.brief.collaboratorName,
        tagline: prev.brief.tagline,
      });
      return { ...prev, script, mvnProgram, planBeats: buildPlanBeatsFromProject(script, mvnProgram) };
    });
  };

  const handleDeleteMovement = (idx: number) => {
    setProject((prev) => {
      if (prev.script.movements.length <= 2) return prev;
      const movements = prev.script.movements.filter((_, i) => i !== idx);
      const script = { ...prev.script, movements };
      const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, script, {
        bpm: prev.decision.bpm,
        aspect: prev.decision.aspect,
        paletteKey: prev.decision.motionStyle,
        brandName: prev.brief.brandName,
        collaboratorName: prev.brief.collaboratorName,
        tagline: prev.brief.tagline,
      });
      return { ...prev, script, mvnProgram, planBeats: buildPlanBeatsFromProject(script, mvnProgram) };
    });
  };

  const handleGenerateAiScript = async () => {
    setScriptError(null);
    setIsScripting(true);
    try {
      const { plan, audit } = await generateScriptApi({
        idea: project.brief.idea,
        keyDetails: project.brief.keyDetails,
        method: project.decision.method,
        purpose: project.decision.purpose,
        durationTarget: project.decision.durationTarget,
        voiceName: project.decision.voiceName,
        ttsModel: project.decision.ttsModel,
        customDirection: project.analysis.emotionalArc,
      });
      setProject((prev) => {
        const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, plan, {
          bpm: prev.decision.bpm,
          aspect: prev.decision.aspect,
          paletteKey: prev.decision.motionStyle,
          brandName: prev.brief.brandName,
          collaboratorName: prev.brief.collaboratorName,
          tagline: prev.brief.tagline,
        });
        return {
          ...prev,
          script: plan,
          mvnProgram,
          planBeats: buildPlanBeatsFromProject(plan, mvnProgram),
          continuityAudit: audit,
          completedStages: prev.completedStages.includes('script')
            ? prev.completedStages
            : [...prev.completedStages, 'script'],
        };
      });
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'Script generation failed.');
    } finally {
      setIsScripting(false);
    }
  };

  // Stage 5: Clip edits
  const handleUpdateAct = (idx: number, patch: Partial<MvnSceneAct>) => {
    setProject((prev) => {
      const acts = prev.mvnProgram.acts.map((a, i) => (i === idx ? { ...a, ...patch } : a));
      const mvnProgram = {
        ...prev.mvnProgram,
        acts,
        chapters: acts.map((a) => ({ id: a.id, title: a.title, t: a.start })),
      };
      return {
        ...prev,
        mvnProgram,
        planBeats: buildPlanBeatsFromProject(prev.script, mvnProgram),
      };
    });
  };

  // Stage 6: Voice synthesis & mastering
  const handleMasteringChange = (mastering: MasteringSettings) => {
    audioEngineRef.current?.updateSettings(mastering);
    setProject((prev) => ({
      ...prev,
      decision: { ...prev.decision, mastering },
      script: { ...prev.script, masteringPreset: mastering },
    }));
  };

  const handleSynthesizeVoice = async () => {
    setSynthError(null);
    setIsSynthesizing(true);
    try {
      const { asset } = await synthesizeVoiceApi({
        plan: project.script,
        voiceName: project.decision.voiceName,
        ttsModel: project.decision.ttsModel,
      });
      if (audioEngineRef.current) {
        const loaded = await audioEngineRef.current.loadWavBase64(asset.wavBase64, project.decision.mastering);
        setPeaks(loaded.peaks);
      }
      setProject((prev) => {
        const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, prev.script, {
          bpm: prev.decision.bpm,
          aspect: prev.decision.aspect,
          paletteKey: prev.decision.motionStyle,
          movementTimings: asset.movementTimings,
          brandName: prev.brief.brandName,
          collaboratorName: prev.brief.collaboratorName,
          tagline: prev.brief.tagline,
        });
        return {
          ...prev,
          audioAsset: asset,
          mvnProgram,
          planBeats: buildPlanBeatsFromProject(prev.script, mvnProgram),
          completedStages: prev.completedStages.includes('voice')
            ? prev.completedStages
            : [...prev.completedStages, 'voice'],
        };
      });
    } catch (err) {
      setSynthError(err instanceof Error ? err.message : 'Voice synthesis failed.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Stage 7: Re-sync
  const handleResync = () => {
    setProject((prev) => {
      const mvnProgram = syncScriptToMvnProgram(prev.mvnProgram, prev.script, {
        bpm: prev.decision.bpm,
        aspect: prev.decision.aspect,
        paletteKey: prev.decision.motionStyle,
        movementTimings: prev.audioAsset?.movementTimings,
        brandName: prev.brief.brandName,
        collaboratorName: prev.brief.collaboratorName,
        tagline: prev.brief.tagline,
      });
      return {
        ...prev,
        mvnProgram,
        planBeats: buildPlanBeatsFromProject(prev.script, mvnProgram),
        completedStages: prev.completedStages.includes('integrate')
          ? prev.completedStages
          : [...prev.completedStages, 'integrate'],
      };
    });
  };

  // Stage 8: Direct Video Ingestion Review
  const handleRunVideoReview = async (payload: {
    useReferenceVideo?: boolean;
    videoBase64?: string;
    mimeType?: string;
  }) => {
    setReviewError(null);
    setIsReviewing(true);
    try {
      const { summary, findings } = await reviewVideoApi({
        ...payload,
        summaryContext: `${project.brief.brandName}: ${project.brief.idea}`,
      });
      setProject((prev) => ({
        ...prev,
        reviewSummary: summary,
        reviewFindings: findings,
        completedStages: prev.completedStages.includes('review')
          ? prev.completedStages
          : [...prev.completedStages, 'review'],
      }));
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Video review failed.');
    } finally {
      setIsReviewing(false);
    }
  };

  const handleApplyFinding = (finding: VideoReviewFinding) => {
    setProject((prev) => applyReviewUpgradeToProject(prev, finding));
    setCurrentTime(finding.timestampSec);
  };

  // Stage 10: Feedback
  const handleAddFeedback = (author: string, comment: string) => {
    setProject((prev) => ({
      ...prev,
      feedback: [
        {
          id: `fb-${Date.now()}`,
          author,
          timestampSec: Number(currentTime.toFixed(1)),
          comment,
          status: 'open',
          createdAt: new Date().toISOString(),
        },
        ...prev.feedback,
      ],
      completedStages: prev.completedStages.includes('present')
        ? prev.completedStages
        : [...prev.completedStages, 'present'],
    }));
  };

  const handleToggleFeedback = (id: string) => {
    setProject((prev) => ({
      ...prev,
      feedback: prev.feedback.map((n) =>
        n.id === id ? { ...n, status: n.status === 'open' ? 'resolved' : 'open' } : n
      ),
    }));
  };

  const handleRefineFeedback = async (comment: string, feedbackId?: string, timestampSec?: number) => {
    setIsRefining(true);
    setPendingPlan(null);
    setRefineSuggestion(null);
    try {
      const { suggestion, plan } = await refineFeedbackApi({
        feedback: comment,
        feedbackId,
        timestampSec,
        projectTitle: project.mvnProgram.title,
        project: { ...project, audioAsset: null },
      });
      if (plan) {
        setPendingPlan(plan);
        setPendingPlanFeedback({ comment, feedbackId });
        if (plan.questions && plan.questions.length > 0) {
          setPendingQuestion({
            questionRequestId: `plan-q-${Date.now()}`,
            sessionId,
            context: plan.rationale || plan.summary,
            questions: plan.questions,
            status: 'pending',
            createdAt: new Date().toISOString(),
          });
        }
      }
      setRefineSuggestion(suggestion);
    } catch (err) {
      setRefineSuggestion(err instanceof Error ? err.message : 'Unable to refine note right now.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleApplyPlan = async (plan: ModifyPlan) => {
    setIsApplyingPlan(true);
    try {
      const { project: updated } = await applyModificationApi({
        project: { ...project, audioAsset: null },
        plan,
        feedback: pendingPlanFeedback?.comment || plan.summary,
        feedbackId: pendingPlanFeedback?.feedbackId,
        sessionId,
      });
      setProject((prev) => ({
        ...updated,
        audioAsset: prev.audioAsset,
      }));
      setPendingPlan(null);
      setPendingPlanFeedback(null);
      setRefineSuggestion(`Applied revision: ${plan.summary}`);
    } catch (err) {
      setRefineSuggestion(err instanceof Error ? err.message : 'Unable to apply plan.');
    } finally {
      setIsApplyingPlan(false);
    }
  };

  const handleDiscardPlan = () => {
    setPendingPlan(null);
    setPendingPlanFeedback(null);
  };

  const handleRollbackRevision = async (revisionId: string) => {
    try {
      const { project: restored } = await rollbackModificationApi({
        project: { ...project, audioAsset: null },
        revisionId,
        sessionId,
      });
      setProject((prev) => ({
        ...restored,
        audioAsset: prev.audioAsset,
      }));
      setRefineSuggestion('Restored snapshot and recorded rollback revision.');
    } catch (err) {
      setRefineSuggestion(err instanceof Error ? err.message : 'Unable to rollback revision.');
    }
  };

  // Preset loaders
  const handleLoadAgiQuietDawn = () => {
    setProject(buildAgiQuietDawnProject());
    setCurrentTime(0);
    setIsPlaying(false);
    setTopView('pipeline');
  };

  const handleLoadOptimisticSeed = () => {
    setProject(buildOptimisticSeedProject());
    setCurrentTime(0);
    setIsPlaying(false);
    setTopView('pipeline');
  };

  const handleLoadMotionPreset = (prog: MvnSourceProgram) => {
    setProject((prev) => ({
      ...prev,
      mvnProgram: structuredClone(prog),
      decision: {
        ...prev.decision,
        bpm: prog.bpm,
        aspect: prog.aspect,
        resolution: prog.defaultResolution,
        fps: prog.defaultFps,
      },
      activeStage: 'clips',
    }));
    setCurrentTime(0);
    setIsPlaying(false);
    setTopView('stage');
  };

  const handleLoadAudioDemo = (demo: VoiceScriptPlan) => {
    setProject((prev) => {
      const nextDecision = {
        ...prev.decision,
        method: demo.method,
        purpose: demo.purpose,
        durationTarget: demo.durationTarget,
        voiceName: demo.voiceName,
        ttsModel: demo.ttsModel,
        mastering: { ...demo.masteringPreset },
      };
      const mvnProgram = syncScriptToMvnProgram(
        { ...prev.mvnProgram, rendererPreset: 'optimistic_story' },
        demo,
        {
          bpm: nextDecision.bpm,
          aspect: nextDecision.aspect,
          paletteKey: nextDecision.motionStyle,
          brandName: demo.title.split(' ')[0] || 'Moven',
          tagline: demo.subtitle,
        }
      );
      return {
        ...prev,
        brief: { ...prev.brief, idea: demo.topic, tagline: demo.subtitle, brandName: demo.title.split(' ')[0] || 'Moven' },
        decision: nextDecision,
        script: structuredClone(demo),
        mvnProgram,
        planBeats: buildPlanBeatsFromProject(demo, mvnProgram),
        continuityAudit: analyzeContinuity(demo),
        audioAsset: null,
        activeStage: 'script',
      };
    });
    setCurrentTime(0);
    setIsPlaying(false);
    setTopView('pipeline');
  };

  const renderActiveStageEditor = () => {
    switch (project.activeStage) {
      case 'analyze':
        return (
          <AnalyzeStagePanel
            project={project}
            onBriefChange={handleBriefChange}
            onRunAnalyze={handleRunAnalyze}
            isBusy={isAnalyzing}
            error={analyzeError}
            onNext={() => markComplete('analyze', 'decide')}
          />
        );
      case 'decide':
        return (
          <DecideStagePanel
            project={project}
            onUpdateDecision={handleUpdateDecision}
            onNext={() => markComplete('decide', 'research')}
          />
        );
      case 'research':
        return (
          <ResearchStagePanel
            sessionId={sessionId}
            project={project}
            onNext={() => markComplete('research', 'plan')}
          />
        );
      case 'plan':
        return (
          <PlanStagePanel
            project={project}
            onSeek={(t) => handleSeek(t)}
            onNext={() => markComplete('plan', 'script')}
          />
        );
      case 'script':
        return (
          <ScriptStagePanel
            project={project}
            onUpdateMovement={handleUpdateMovement}
            onAddMovement={handleAddMovement}
            onDeleteMovement={handleDeleteMovement}
            onGenerateAiScript={handleGenerateAiScript}
            isBusy={isScripting}
            error={scriptError}
            onNext={() => markComplete('script', 'voice')}
          />
        );
      case 'clips':
        return (
          <ClipsStagePanel
            project={project}
            onUpdateAct={handleUpdateAct}
            onSeek={(t) => handleSeek(t)}
            onNext={() => markComplete('clips', 'integrate')}
          />
        );
      case 'voice':
        return (
          <MasteringRackPanel
            settings={project.decision.mastering}
            onChange={handleMasteringChange}
            audioAsset={project.audioAsset}
            peaks={peaks}
            meter={meter}
            isSynthesizing={isSynthesizing}
            synthError={synthError}
            onSynthesize={handleSynthesizeVoice}
            onPlayVoiceOnly={() => audioEngineRef.current?.play(0)}
            onStopVoiceOnly={() => audioEngineRef.current?.pause()}
            audioEngine={audioEngineRef.current}
          />
        );
      case 'integrate':
        return (
          <TimelineSyncPanel
            project={project}
            currentTime={currentTime}
            onSeek={handleSeek}
            onResync={handleResync}
            onBpmChange={(bpm) => handleUpdateDecision({ bpm })}
            onNext={() => markComplete('integrate', 'review')}
          />
        );
      case 'review':
        return (
          <ReviewStagePanel
            project={project}
            onRunVideoReview={handleRunVideoReview}
            onApplyFinding={handleApplyFinding}
            onSeek={handleSeek}
            isReviewing={isReviewing}
            reviewError={reviewError}
          />
        );
      case 'prepare':
        return (
          <PrepareExportPanel
            project={project}
            bundle={compiledBundle}
            audioEngine={audioEngineRef.current}
            onUpdateStage={(stage) =>
              setProject((prev) => ({
                ...prev,
                mvnProgram: { ...prev.mvnProgram, stage },
              }))
            }
            onUpdateExportSpec={(patch) => handleUpdateDecision(patch)}
          />
        );
      case 'present':
        return (
          <PresentFeedbackPanel
            project={project}
            currentTime={currentTime}
            onSeek={handleSeek}
            onAddFeedback={handleAddFeedback}
            onToggleResolved={handleToggleFeedback}
            onRefineFeedback={handleRefineFeedback}
            refineSuggestion={refineSuggestion}
            isRefining={isRefining}
            pendingPlan={pendingPlan}
            onApplyPlan={handleApplyPlan}
            onDiscardPlan={handleDiscardPlan}
            onRollbackRevision={handleRollbackRevision}
            isApplyingPlan={isApplyingPlan}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#171816] flex flex-col">
      {/* Top Bar Contract: 3 zones, single-row, whitespace-nowrap */}
      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-[#E5E2DA]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setTopView('pipeline');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-[#171816] whitespace-nowrap shrink-0"
          >
            Moven Studio
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {([
              ['pipeline', 'Pipeline'],
              ['stage', 'Stage'],
              ['audio', 'Audio'],
              ['presets', 'Presets'],
              ['review', 'Review'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTopView(id);
                  if (id === 'review') setProject((p) => ({ ...p, activeStage: 'review' }));
                  if (id === 'audio') setProject((p) => ({ ...p, activeStage: 'voice' }));
                }}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  topView === id
                    ? 'border-[#18A94E] text-[#171816]'
                    : 'border-transparent text-[#5F5E58] hover:text-[#171816]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              setTopView('pipeline');
              setProject((p) => ({ ...p, activeStage: 'prepare' }));
            }}
            className="px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export Film
          </button>
        </div>

        {/* Compact mobile navigation row */}
        <div className="md:hidden flex items-center gap-4 px-4 pb-2.5 overflow-x-auto text-xs font-medium">
          {([
            ['pipeline', 'Pipeline'],
            ['stage', 'Stage'],
            ['audio', 'Audio'],
            ['presets', 'Presets'],
            ['review', 'Review'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTopView(id);
                if (id === 'review') setProject((p) => ({ ...p, activeStage: 'review' }));
                if (id === 'audio') setProject((p) => ({ ...p, activeStage: 'voice' }));
              }}
              className={`whitespace-nowrap shrink-0 ${
                topView === id ? 'text-[#18A94E] font-semibold' : 'text-[#5F5E58]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {topView === 'presets' ? (
          <PresetsGallery
            onLoadAgiQuietDawn={handleLoadAgiQuietDawn}
            onLoadOptimisticSeed={handleLoadOptimisticSeed}
            onLoadMotionPreset={handleLoadMotionPreset}
            onLoadAudioDemo={handleLoadAudioDemo}
          />
        ) : topView === 'stage' || theaterMode ? (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#171816]">
                  {project.mvnProgram.title}
                </h1>
                <p className="text-xs text-[#5F5E58] mt-1">
                  {project.decision.method} · {project.decision.purpose.replace('_', ' ')} · {project.decision.voiceName} · {project.mvnProgram.duration.toFixed(1)}s · {project.mvnProgram.bpm} BPM
                </p>
              </div>
              {theaterMode && (
                <button
                  type="button"
                  onClick={() => setTheaterMode(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E2DA] bg-white text-xs font-medium cursor-pointer"
                >
                  Exit Theater
                </button>
              )}
            </div>
            <StageCanvas
              program={project.mvnProgram}
              currentTime={currentTime}
              isPlaying={isPlaying}
              onTimeChange={setCurrentTime}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onBundleReady={setCompiledBundle}
              audioEngine={audioEngineRef.current}
              hasSynthesizedVoice={Boolean(project.audioAsset)}
              theaterMode={theaterMode}
              onToggleTheater={() => setTheaterMode((m) => !m)}
            />
            <TimelineSyncPanel
              project={project}
              currentTime={currentTime}
              onSeek={handleSeek}
              onResync={handleResync}
              onBpmChange={(bpm) => handleUpdateDecision({ bpm })}
              onNext={() => jumpToStage('review')}
            />
          </div>
        ) : topView === 'audio' ? (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#171816]">
                Voice &amp; Broadcast Mastering
              </h1>
              <p className="text-xs text-[#5F5E58] mt-1">
                {project.script.title} · {project.decision.voiceName} · Warmth {project.decision.mastering.warmthDb > 0 ? '+' : ''}{project.decision.mastering.warmthDb.toFixed(1)} dB · {project.decision.mastering.space.replace('_', ' ')}
              </p>
            </div>
            <MasteringRackPanel
              settings={project.decision.mastering}
              onChange={handleMasteringChange}
              audioAsset={project.audioAsset}
              peaks={peaks}
              meter={meter}
              isSynthesizing={isSynthesizing}
              synthError={synthError}
              onSynthesize={handleSynthesizeVoice}
              onPlayVoiceOnly={() => audioEngineRef.current?.play(0)}
              onStopVoiceOnly={() => audioEngineRef.current?.pause()}
              audioEngine={audioEngineRef.current}
            />
            <ScriptStagePanel
              project={project}
              onUpdateMovement={handleUpdateMovement}
              onAddMovement={handleAddMovement}
              onDeleteMovement={handleDeleteMovement}
              onGenerateAiScript={handleGenerateAiScript}
              isBusy={isScripting}
              error={scriptError}
              onNext={() => jumpToStage('integrate')}
            />
          </div>
        ) : topView === 'review' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
              <StageCanvas
                program={project.mvnProgram}
                currentTime={currentTime}
                isPlaying={isPlaying}
                onTimeChange={setCurrentTime}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                onBundleReady={setCompiledBundle}
                audioEngine={audioEngineRef.current}
                hasSynthesizedVoice={Boolean(project.audioAsset)}
                compact
                onToggleTheater={() => setTheaterMode(true)}
              />
              <PresentFeedbackPanel
                project={project}
                currentTime={currentTime}
                onSeek={handleSeek}
                onAddFeedback={handleAddFeedback}
                onToggleResolved={handleToggleFeedback}
                onRefineFeedback={handleRefineFeedback}
                refineSuggestion={refineSuggestion}
                isRefining={isRefining}
                pendingPlan={pendingPlan}
                onApplyPlan={handleApplyPlan}
                onDiscardPlan={handleDiscardPlan}
                onRollbackRevision={handleRollbackRevision}
                isApplyingPlan={isApplyingPlan}
              />
            </div>
            <div className="xl:col-span-7">
              <ReviewStagePanel
                project={project}
                onRunVideoReview={handleRunVideoReview}
                onApplyFinding={handleApplyFinding}
                onSeek={handleSeek}
                isReviewing={isReviewing}
                reviewError={reviewError}
              />
            </div>
          </div>
        ) : (
          /* Default unified 10-stage Pipeline workspace */
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#171816]">
                  {project.mvnProgram.title}
                </h1>
                <p className="text-xs text-[#5F5E58] mt-1">
                  {project.decision.method} · {project.decision.purpose.replace('_', ' ')} · {project.decision.voiceName} · {project.mvnProgram.duration.toFixed(1)}s · {project.mvnProgram.bpm} BPM · {project.mvnProgram.stage === 'final' ? 'Final cut' : 'Rough cut'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTopView('presets')}
                className="text-xs font-medium text-[#5F5E58] hover:text-[#171816] underline underline-offset-4 cursor-pointer"
              >
                Switch Preset
              </button>
            </div>

            <PipelineRail
              activeStage={project.activeStage}
              completedStages={project.completedStages}
              onSelectStage={jumpToStage}
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left primary stage workbench */}
              <div className="xl:col-span-7 space-y-5">
                {pendingQuestion && (
                  <QuestionCard
                    request={pendingQuestion}
                    onSubmitAnswers={handleAnswerQuestion}
                    isSubmitting={isAnsweringQuestion}
                  />
                )}
                {renderActiveStageEditor()}
              </div>

              {/* Right sticky live synchronized preview stage */}
              <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
                <StageCanvas
                  program={project.mvnProgram}
                  currentTime={currentTime}
                  isPlaying={isPlaying}
                  onTimeChange={setCurrentTime}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onBundleReady={setCompiledBundle}
                  audioEngine={audioEngineRef.current}
                  hasSynthesizedVoice={Boolean(project.audioAsset)}
                  compact
                  onToggleTheater={() => setTheaterMode(true)}
                />

                {/* Quiet Act Jump Index */}
                <div className="bg-white border border-[#E5E2DA] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#171816]">Chapters &amp; Beats</h3>
                    <span className="font-mono text-[11px] tabular-nums text-[#5F5E58]">
                      {project.mvnProgram.acts.length} acts
                    </span>
                  </div>
                  <div className="divide-y divide-[#EFEDE7]">
                    {project.mvnProgram.acts.map((act, idx) => {
                      const active = currentTime >= act.start && currentTime <= act.end;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => handleSeek(act.start + 0.35)}
                          className={`w-full py-2 px-2 flex items-center justify-between text-left text-xs rounded-md transition-colors cursor-pointer ${
                            active ? 'bg-[#18A94E]/10 text-[#0F6E32] font-semibold' : 'text-[#5F5E58] hover:bg-[#FAF9F7] hover:text-[#171816]'
                          }`}
                        >
                          <span className="truncate pr-2">
                            {idx + 1}. {act.title}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] shrink-0">
                            {act.start.toFixed(1)}s
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
