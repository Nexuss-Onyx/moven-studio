/**
 * Moven External Ecosystem Integration Contracts
 *
 * Clean, strongly-typed adapter interfaces ready to connect:
 * 1. Moven-Assets Repository (https://moven-assets.wasmer.app/ & github.com/nexuss-onyx/moven)
 * 2. Autonomous AI Agent Authoring Pipeline (idea -> plan -> .mvn AST -> compile -> export)
 *
 * Runs 100% standalone right now via the ProceduralAssetResolver fallback.
 */

import { MvnAssetRef, MvnSourceProgram, VideoType } from './schema';

export interface AssetSearchQuery {
  query: string;
  kind: MvnAssetRef['kind'];
  limit?: number;
  styleTag?: 'minimalist' | 'optimistic' | 'sleek' | 'geometric' | 'editorial';
}

export interface ResolvedAsset {
  id: string;
  kind: MvnAssetRef['kind'];
  source: 'procedural' | 'moven-assets';
  label: string;
  uri?: string;
  ready: boolean;
}

export interface MovenAssetResolver {
  readonly endpoint: string;
  readonly connected: boolean;
  search(query: AssetSearchQuery): Promise<ResolvedAsset[]>;
  resolve(ref: MvnAssetRef): Promise<ResolvedAsset>;
}

/**
 * Local standalone resolver active until external asset repository hook is wired.
 */
export class ProceduralAssetResolver implements MovenAssetResolver {
  readonly endpoint = 'https://moven-assets.wasmer.app/';
  readonly connected = false;

  async search(query: AssetSearchQuery): Promise<ResolvedAsset[]> {
    return [
      {
        id: `proc-${query.kind}-${query.query.toLowerCase().replace(/\s+/g, '-')}`,
        kind: query.kind,
        source: 'procedural',
        label: `Procedural ${query.kind} (${query.query})`,
        ready: true,
      },
    ];
  }

  async resolve(ref: MvnAssetRef): Promise<ResolvedAsset> {
    return {
      id: ref.id,
      kind: ref.kind,
      source: 'procedural',
      label: ref.fallbackPreset ?? ref.query,
      uri: ref.uri,
      ready: true,
    };
  }
}

export interface AgentDirectorRequest {
  idea: string;
  videoType: VideoType;
  targetDurationSec: number;
  brandName?: string;
  tagline?: string;
  tone?: 'optimistic' | 'bold' | 'intimate' | 'technical';
}

export interface AgentAuthoringAdapter {
  readonly ready: boolean;
  generateProgram(request: AgentDirectorRequest): Promise<MvnSourceProgram>;
}
