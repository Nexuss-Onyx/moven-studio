import { Composition } from 'remotion';
import { GOLDEN_MVS_FIXTURES } from '../engine/mvs/fixtures';
import { buildMvFromMvs } from '../engine/mv/fromMvs';
import { compileMvToMvn } from '../engine/mvn/compiler';
import { MvnComposition } from './MvnComposition';
import { computeFrameCount, resolveOutputDimensions, type MvnCompositionProps } from './types';

function createDefaultBundle() {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary, {
    aspect: '16:9',
    fps: 30,
    resolution: '720p',
  });
  const compiled = compileMvToMvn(mv);
  if (!compiled.ok || !compiled.bundle) {
    throw new Error('Failed to build default Remotion composition bundle.');
  }
  return compiled.bundle;
}

const DEFAULT_PROPS: MvnCompositionProps = {
  bundle: createDefaultBundle(),
  showSafeZones: false,
  resolution: '720p',
  fps: 30,
  quality: 'normal',
};

export function RemotionRoot() {
  return (
    <Composition
      id="MvnFilm"
      component={MvnComposition as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={computeFrameCount(DEFAULT_PROPS.bundle.program.duration, 30)}
      fps={30}
      width={1280}
      height={720}
      defaultProps={DEFAULT_PROPS as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const typed = props as unknown as MvnCompositionProps;
        const bundle = typed.bundle;
        const fps = typed.fps ?? bundle.exportProfile?.fps ?? bundle.program.defaultFps ?? 30;
        const res = typed.resolution ?? bundle.exportProfile?.resolution ?? bundle.program.defaultResolution ?? '720p';
        const aspect = bundle.renderPlan?.aspect ?? bundle.program.aspect ?? '16:9';
        const dims = resolveOutputDimensions(aspect, res);
        const duration = bundle.renderPlan?.duration ?? bundle.program.duration;
        return {
          fps,
          width: dims.width,
          height: dims.height,
          durationInFrames: computeFrameCount(duration, fps),
        };
      }}
    />
  );
}
