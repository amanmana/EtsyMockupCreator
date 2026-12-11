export type VideoTransitionType = 'fade' | 'slide-left' | 'slide-up' | 'zoom-in' | 'none';

export interface VideoTransitionOption {
  id: VideoTransitionType;
  label: string;
  shortLabel: string;
  description: string;
}

export const VIDEO_TRANSITION_OPTIONS: VideoTransitionOption[] = [
  {
    id: 'fade',
    label: 'Pudar Lembut (Fade)',
    shortLabel: 'Fade',
    description: 'Peralihan pudar halus antara mockup',
  },
  {
    id: 'slide-left',
    label: 'Geser Kiri (Slide Left)',
    shortLabel: 'Slide Kiri',
    description: 'Mockup baharu meluncur masuk dari kanan',
  },
  {
    id: 'slide-up',
    label: 'Geser Atas (Slide Up)',
    shortLabel: 'Slide Atas',
    description: 'Mockup baharu meluncur naik dari bawah',
  },
  {
    id: 'zoom-in',
    label: 'Zum Masuk (Zoom)',
    shortLabel: 'Zoom',
    description: 'Peralihan zum masuk lembut sinematik',
  },
  {
    id: 'none',
    label: 'Tiada (Cut)',
    shortLabel: 'Cut',
    description: 'Tukar terus tanpa animasi transisi',
  },
];

export interface VideoAspectPreset {
  id: string;
  name: string;
  ratio: string;
  width: number;
  height: number;
  description: string;
  recommended?: boolean;
}

export const ETSY_VIDEO_PRESETS: VideoAspectPreset[] = [
  {
    id: 'etsy_4_3',
    name: 'Etsy 4:3 HD',
    ratio: '4:3',
    width: 1440,
    height: 1080,
    description: 'Padan sempurna dengan mockup 4:3 tanpa dipotong',
    recommended: true,
  },
  {
    id: 'etsy_1_1',
    name: 'Square 1:1 HD',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    description: 'Terbaik untuk carian mobile & thumbnail petak Etsy',
  },
  {
    id: 'etsy_4_5',
    name: 'Portrait 4:5 HD',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    description: 'Paparan menegak penuh pada telefon pintar',
  },
];

export interface VideoSlide {
  id: string;
  sourceId?: string; // SavedBatchMockupRecord.id if from saved collection
  sourceType: 'mockup' | 'external';
  title: string;
  dataUrl: string;
  durationSec: number;
  transitionToNext: VideoTransitionType;
  enabled: boolean;
}

export interface VideoExportSettings {
  preset: VideoAspectPreset;
  fps: number;
  transitionDurationSec: number;
  enableKenBurns: boolean;
}

export const ETSY_VIDEO_LIMITS = {
  MIN_DURATION_SEC: 3,
  RECOMMENDED_MIN_SEC: 5,
  MAX_DURATION_SEC: 15,
  MAX_FILE_SIZE_MB: 100,
  MIN_RESOLUTION_PX: 500,
  IDEAL_RESOLUTION_PX: 1080,
  MAX_VIDEOS_PER_LISTING: 2,
} as const;
