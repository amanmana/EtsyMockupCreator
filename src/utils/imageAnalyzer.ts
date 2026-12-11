import { MockupCategory, UserArtwork, MockupTemplate } from '../types/mockup';

/**
 * Checks whether an artwork or clipart is an SVG file based on its dataUrl or filename.
 */
export function isSvgArtwork(dataUrl?: string, name?: string): boolean {
  if (dataUrl && dataUrl.startsWith('data:image/svg+xml')) return true;
  if (name && name.toLowerCase().trim().endsWith('.svg')) return true;
  return false;
}

/**
 * Helper to convert File to a permanent base64 DataURL that persists across page refreshes.
 */
export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca fail'));
    reader.readAsDataURL(file);
  });
}

/**
 * Fast client-side image analyzer
 * Operates in < 15ms locally without any network latency
 */
export async function analyzeLocalArtwork(fileOrUrl: File | string, fileName?: string): Promise<UserArtwork> {
  let permanentDataUrl: string;
  if (typeof fileOrUrl === 'string') {
    permanentDataUrl = fileOrUrl;
  } else {
    permanentDataUrl = await fileToDataUrl(fileOrUrl);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = permanentDataUrl;

    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      const ratio = width / height;

      let orientation: 'portrait' | 'landscape' | 'square' = 'square';
      if (ratio < 0.88) {
        orientation = 'portrait';
      } else if (ratio > 1.14) {
        orientation = 'landscape';
      } else {
        orientation = 'square';
      }

      // Check transparency and sample colors using an offscreen canvas
      const canvas = document.createElement('canvas');
      const sampleSize = 64;
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      let hasTransparency = false;
      let dominantColor = '#ffffff';
      const palette: string[] = [];

      if (ctx) {
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
        const data = imageData.data;

        let transparentPixelCount = 0;
        let rTotal = 0;
        let gTotal = 0;
        let bTotal = 0;
        let opaquePixelCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 240) {
            transparentPixelCount++;
          } else {
            rTotal += data[i];
            gTotal += data[i + 1];
            bTotal += data[i + 2];
            opaquePixelCount++;
          }
        }

        // If more than 3% pixels are transparent, mark as transparent graphic
        if (transparentPixelCount > (sampleSize * sampleSize) * 0.03) {
          hasTransparency = true;
        }

        if (opaquePixelCount > 0) {
          const avgR = Math.round(rTotal / opaquePixelCount);
          const avgG = Math.round(gTotal / opaquePixelCount);
          const avgB = Math.round(bTotal / opaquePixelCount);
          dominantColor = `rgb(${avgR}, ${avgG}, ${avgB})`;
        }
      }

      resolve({
        id: `art_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        file: typeof fileOrUrl !== 'string' ? fileOrUrl : undefined,
        name: fileName || (typeof fileOrUrl !== 'string' ? fileOrUrl.name : 'artwork.jpg'),
        dataUrl: permanentDataUrl, // Permanent base64 string, survives reloads & backups!
        width,
        height,
        aspectRatio: ratio,
        orientation,
        hasTransparency,
        dominantColor,
        palette,
        fileSize: typeof fileOrUrl !== 'string' ? fileOrUrl.size : undefined,
      });
    };

    img.onerror = (err) => {
      reject(new Error('Gagal memuat naik imej. Sila pastikan format imej adalah sah.'));
    };
  });
}

/**
 * Score each mockup template based on how naturally it matches the user's artwork.
 * Higher score = higher ranking in "Cadangan Pintar (Smart Recommendations)".
 */
export function calculateMockupScore(mockup: MockupTemplate, artwork: UserArtwork): number {
  let score = 50;

  // 1. Orientation alignment
  const artworkRatio = artwork.aspectRatio;
  const mockupIdealRatio = mockup.idealArtworkRatio;

  // Ratio similarity: 1 - |artRatio - mockupRatio| / max
  const ratioDiff = Math.abs(artworkRatio - mockupIdealRatio);
  if (ratioDiff < 0.15) {
    score += 40; // Near perfect aspect ratio match!
  } else if (ratioDiff < 0.35) {
    score += 25;
  } else if (ratioDiff < 0.6) {
    score += 10;
  } else {
    score -= 15; // Aspect ratio mismatch
  }

  // Same orientation category bonus
  if (
    (artwork.orientation === 'portrait' && mockup.aspectRatioType === 'portrait') ||
    (artwork.orientation === 'landscape' && mockup.aspectRatioType === 'landscape') ||
    (artwork.orientation === 'square' && mockup.aspectRatioType === 'square')
  ) {
    score += 25;
  }

  // 2. Transparency suitability
  if (artwork.hasTransparency) {
    // Transparent PNGs look stellar on apparel, mugs, totes, and stickers
    if (mockup.category === 'apparel') {
      score += 45;
    } else if (mockup.category === 'drinkware') {
      score += 35;
    } else if (mockup.id.includes('tote') || mockup.id.includes('pillow')) {
      score += 30;
    } else if (mockup.category === 'wall_art') {
      // Wall art frames usually feature solid paintings or prints
      score -= 10;
    }
  } else {
    // Opaque photos / rectangular digital prints look best in frames, canvases, posters, greeting cards
    if (mockup.category === 'wall_art') {
      score += 40;
    } else if (mockup.category === 'stationery') {
      score += 25;
    } else if (mockup.category === 'home_decor') {
      score += 15;
    }
  }

  return Math.max(10, Math.min(100, Math.round(score)));
}
