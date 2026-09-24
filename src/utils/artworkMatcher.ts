import { UserArtwork } from '../types/mockup';

/**
 * Intelligently matches which artwork from the user's library was used in a rendered batch mockup snapshot.
 * Compares sampled pixel colors from the placement area of the rendered mockup against the
 * artwork library's dominant colors and palettes in < 15ms.
 */
export async function matchArtworkFromRenderedImage(
  renderedDataUrl: string,
  artworks: UserArtwork[]
): Promise<UserArtwork | null> {
  if (!artworks || artworks.length === 0) return null;
  if (artworks.length === 1) return artworks[0];

  return new Promise((resolve) => {
    const img = new Image();
    // Do not set anonymous crossOrigin on base64 data URLs to prevent security/taint issues
    if (renderedDataUrl.startsWith('http://') || renderedDataUrl.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.src = renderedDataUrl;

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const W = 160;
        const H = 120;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(artworks[0]);
          return;
        }

        ctx.drawImage(img, 0, 0, W, H);

        // Center placement region where the clipart sits on the mockup
        const startX = Math.round(W * 0.28);
        const endX = Math.round(W * 0.72);
        const startY = Math.round(H * 0.30);
        const endY = Math.round(H * 0.80);

        const cropW = endX - startX;
        const cropH = endY - startY;
        const imgData = ctx.getImageData(startX, startY, cropW, cropH);
        const data = imgData.data;

        // Sample saturated, non-neutral pixels that belong to the clipart design
        let totalR = 0;
        let totalG = 0;
        let totalB = 0;
        let saturatedCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Check difference between color channels to skip neutral grey/fabric/beige background
          const diffRG = Math.abs(r - g);
          const diffGB = Math.abs(g - b);
          const diffRB = Math.abs(r - b);

          if (diffRG > 16 || diffGB > 16 || diffRB > 16) {
            totalR += r;
            totalG += g;
            totalB += b;
            saturatedCount++;
          }
        }

        // If no highly saturated pixels found, average all center pixels
        if (saturatedCount === 0) {
          for (let i = 0; i < data.length; i += 4) {
            totalR += data[i];
            totalG += data[i + 1];
            totalB += data[i + 2];
            saturatedCount++;
          }
        }

        const avgR = totalR / (saturatedCount || 1);
        const avgG = totalG / (saturatedCount || 1);
        const avgB = totalB / (saturatedCount || 1);

        // Compare with each artwork's dominant color or palette
        let bestArt = artworks[0];
        let minDistance = Infinity;

        for (const art of artworks) {
          // Candidates: dominantColor, or first colors in palette
          const candidates: string[] = [];
          if (art.dominantColor) candidates.push(art.dominantColor);
          if (art.palette && art.palette.length > 0) {
            candidates.push(...art.palette);
          }
          if (candidates.length === 0) candidates.push('#888888');

          let bestArtDist = Infinity;
          for (const hex of candidates) {
            const hexClean = hex.replace('#', '');
            const r = parseInt(hexClean.substring(0, 2), 16) || 128;
            const g = parseInt(hexClean.substring(2, 4), 16) || 128;
            const b = parseInt(hexClean.substring(4, 6), 16) || 128;

            const dist = Math.hypot(avgR - r, avgG - g, avgB - b);
            if (dist < bestArtDist) {
              bestArtDist = dist;
            }
          }

          if (bestArtDist < minDistance) {
            minDistance = bestArtDist;
            bestArt = art;
          }
        }

        resolve(bestArt);
      } catch (err) {
        console.warn('Ralat mengecam seni daripada mockup:', err);
        resolve(artworks[0]);
      }
    };

    img.onerror = () => {
      resolve(artworks[0]);
    };
  });
}
