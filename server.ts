import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import JSZip from 'jszip';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  // API endpoint for Smart AI Mockup and Etsy Listing Analysis
  app.post('/api/analyze-artwork', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg', dimensions, filename } = req.body;

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(200).json({
          fallback: true,
          message: 'GEMINI_API_KEY tidak dikonfigurasi, sistem menggunakan analisis heuristik tempatan.',
        });
      }

      const ai = new GoogleGenAI({ apiKey });

      const prompt = `Anda adalah Pakar Reka Bentuk Produk & Strategi Etsy (Top 1% Etsy Seller & Mockup Art Director).
Pengguna telah memuat naik karya seni / reka bentuk ini untuk dijual di kedai Etsy mereka.
Nama fail: "${filename || 'artwork.png'}".
Dimensi imej: ${dimensions?.width || 'tidak diketahui'} x ${dimensions?.height || 'tidak diketahui'} piksel.

Tugasan anda:
1. Analisis gaya visual reka bentuk (cth: Minimalist Line Art, Botanical Watercolor, Modern Typography, Vintage Illustration, Geometric Abstract, Logo/Badge, Cute Sticker, etc.).
2. Tentukan kategori mockup yang PALING SESUAI dan mempunyai potensi jualan tinggi di Etsy:
   - "wall_art" (Bingkai gambar di dinding ruang tamu/bilik tidur/studio)
   - "apparel" (T-shirt kapas flat-lay, hoodie, tote bag kanvas)
   - "drinkware" (Cawan seramik/mug di meja kafe, enamel mug)
   - "stationery" (Kad ucapan, jurnal/buku nota, cetakan poster)
   - "home_decor" (Kusyen/bantal sofa linen, canvas wrap)
3. Cadangkan tetapan mockup terbaik (cth: Bingkai Kayu Oak, T-shirt Putih, Cawan Seramik).
4. Berikan panduan Etsy khusus:
   - Tips imej listing mengikut format 4:3 Etsy (2700x2025 px)
   - Cadangan kata kunci (SEO tags) untuk tajuk listing Etsy
   - Kenapa mockup ini dipilih untuk menaikkan Conversion Rate (CTR).

Kembalikan respons dalam format JSON SAHAJA mengikut struktur berikut:
{
  "artworkStyle": "Gaya Seni Reka Bentuk",
  "recommendedCategories": ["wall_art", "apparel"],
  "primaryRecommendation": {
    "category": "wall_art",
    "mockupId": "scandi_oak_living",
    "mockupTitle": "Bingkai Kayu Skandinavia (Living Room)",
    "reasoning": "Sebab utama kenapa mockup ini paling laris dan menonjolkan karya ini mengikut psikologi pembeli Etsy"
  },
  "etsyListingTips": [
    "Tip listing 1 berkaitan foto utama Etsy",
    "Tip listing 2 berkaitan penataan dan skala",
    "Tip listing 3 berkaitan daya tarikan klik (CTR)"
  ],
  "suggestedTags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6"]
}`;

      const contents: any[] = [prompt];
      if (imageBase64) {
        contents.push({
          inlineData: {
            data: imageBase64.replace(/^data:image\/[a-z]+;base64,/, ''),
            mimeType: mimeType || 'image/jpeg',
          },
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const text = response.text || '{}';
      const parsed = JSON.parse(text);
      return res.json({ success: true, data: parsed });
    } catch (err: any) {
      console.error('Error analyzing artwork with Gemini:', err);
      return res.status(200).json({
        fallback: true,
        error: err.message || 'Ralat semasa analisis AI, menggunakan fallback',
      });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Etsy Mockup Studio API' });
  });

  // Setup Vite in development or static serve in production
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
