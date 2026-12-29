import { MvnSourceProgram } from '../mvn/schema';
import { AGI_STORY_PROGRAM } from './agiFilm';
import { AGI_QUIET_DAWN_PROGRAM } from './agiQuietDawn';
import { MOVEN_LOGO_IDENT_PROGRAM, MOVEN_PRODUCT_REEL_PROGRAM } from './movenReel';

export { AGI_QUIET_DAWN_PROGRAM, buildAgiQuietDawnProject, AGI_QUIET_DAWN_VIDEO_URL } from './agiQuietDawn';
export { AGI_STORY_PROGRAM } from './agiFilm';
export { MOVEN_LOGO_IDENT_PROGRAM, MOVEN_PRODUCT_REEL_PROGRAM } from './movenReel';

export const PRESET_PROGRAMS: MvnSourceProgram[] = [
  AGI_QUIET_DAWN_PROGRAM,
  AGI_STORY_PROGRAM,
  MOVEN_PRODUCT_REEL_PROGRAM,
  MOVEN_LOGO_IDENT_PROGRAM,
];
