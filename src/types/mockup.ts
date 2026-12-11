export type MockupCategory = string;

export interface CategoryDefinition {
  id: string;
  label: string;
  isDefault?: boolean;
}

export type AspectRatioType = 'portrait' | 'landscape' | 'square' | 'flexible';

export interface PlacementArea {
  x: number; // percentage 0 - 100 or px in standard 2700x2025 canvas
  y: number;
  width: number;
  height: number;
  rotation?: number; // base rotation of product in deg (e.g. tilted card)
  cornerRadius?: number;
  mattingWidth?: number; // passepartout margin in px
  mattingColor?: string;
  frameBorderWidth?: number;
  frameColor?: string;
  frameType?: 'wood_oak' | 'wood_dark' | 'metal_black' | 'metal_gold' | 'frameless_canvas' | 'none';
  shape?: 'rect' | 'circle' | 'pillow' | 'tshirt' | 'mug' | 'tote';
}

export interface MockupTemplate {
  id: string;
  title: string;
  category: MockupCategory;
  categoryLabel: string;
  description: string;
  aspectRatioType: AspectRatioType;
  idealArtworkRatio: number; // width / height, e.g. 0.75 for 3:4 portrait
  bestFor: string;
  tags: string[];
  sceneStyle: string; // e.g. "Skandinavia Moden", "Boho Estetik", "Kafe Minimalis"
  canvasWidth: number; // Standard Etsy resolution: 2700
  canvasHeight: number; // Standard Etsy resolution: 2025
  placement: PlacementArea;
  // Real Photography attributes
  isRealPhoto?: boolean;
  photoUrl?: string;
  thumbnailUrl?: string;
  blendMode?: GlobalCompositeOperation | 'multiply' | 'source-over' | 'darken';
  artworkOpacity?: number; // 0 to 1
  isCustomUpload?: boolean;
  // Procedural drawing functions (fallback or overlay)
  renderSceneBackground: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    garmentColor?: 'white' | 'cream' | 'heather_grey' | 'black'
  ) => void;
  renderProductOverlay?: (ctx: CanvasRenderingContext2D, width: number, height: number, p: PlacementArea) => void;
}

export interface UserArtwork {
  id: string;
  file?: File;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: 'portrait' | 'landscape' | 'square';
  hasTransparency: boolean;
  dominantColor?: string;
  palette?: string[];
  fileSize?: number;
}

export interface PlacedClipart {
  id: string; // unique layer instance ID
  artworkId: string; // reference to UserArtwork id
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  hasTransparency: boolean;
  transform: ArtworkTransform;
  visible?: boolean;
}

export type PrintBlendMode = 'multiply' | 'source-over' | 'darken' | 'overlay' | 'soft-light';

export interface ArtworkTransform {
  scale: number; // 0.1 to 3.0
  rotation: number; // -180 to 180 deg
  offsetX: number; // px offset from center of placement area
  offsetY: number; // px offset from center of placement area
  fitMode: 'custom' | 'fit' | 'fill' | 'original';
  flipHorizontal?: boolean; // Flip horizontally (left / right mirror)
  brightness?: number; // 40 to 160% (default 100)
  contrast?: number; // 60 to 140% (default 100)
  opacity?: number; // 20 to 100% (default 95)
  blendMode?: PrintBlendMode;
  fabricTextureIntensity?: number; // 0 to 100% (default 65% for authentic weave transmission)
  fabricWeaveType?: 'waffle' | 'cotton' | 'linen' | 'canvas' | 'none';
  svgColor?: string; // Hex color override for SVG cliparts (undefined = original color)
}

export interface EtsyPreset {
  id: string;
  name: string;
  ratio: string;
  width: number;
  height: number;
  recommendedRole: string;
  description: string;
  isDefault?: boolean;
}

export interface AIAnalysisResult {
  artworkStyle: string;
  recommendedCategories: MockupCategory[];
  primaryRecommendation: {
    category: MockupCategory;
    mockupId: string;
    mockupTitle: string;
    reasoning: string;
  };
  etsyListingTips: string[];
  suggestedTags: string[];
}
