import { MockupTemplate, PlacementArea } from '../types/mockup';
import {
  drawPhotorealisticFloor,
  drawPhotorealisticDenim,
  drawPhotorealisticSunglasses,
  drawPhotorealisticTShirtBody,
  applyPhotorealisticFabricBlend,
  applyCeramicGlossHighlight,
  applyGlassReflection,
} from '../utils/photoRealisticEngine';

// Helper to draw realistic wooden texture
function drawWoodTable(ctx: CanvasRenderingContext2D, y: number, w: number, h: number, tone: 'warm' | 'dark' | 'light' = 'warm') {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (tone === 'warm') {
    grad.addColorStop(0, '#d8bca2');
    grad.addColorStop(0.3, '#c9a888');
    grad.addColorStop(0.7, '#ba9674');
    grad.addColorStop(1, '#a88360');
  } else if (tone === 'light') {
    grad.addColorStop(0, '#f2ede4');
    grad.addColorStop(0.5, '#e5dccf');
    grad.addColorStop(1, '#d8cdbe');
  } else {
    grad.addColorStop(0, '#4a3b32');
    grad.addColorStop(0.5, '#3b2e27');
    grad.addColorStop(1, '#2c221c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, w, h);

  // Soft wood grain lines
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const ly = y + (h / 24) * i + (Math.sin(i) * 6);
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.bezierCurveTo(w * 0.3, ly + 4, w * 0.7, ly - 4, w, ly + 2);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle table edge shadow/highlight
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.fillRect(0, y, w, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fillRect(0, y + 4, w, 2);
}

// Helper to draw wall background with soft ambient lighting
function drawAmbientWall(ctx: CanvasRenderingContext2D, w: number, h: number, colorTop: string, colorBottom: string) {
  const grad = ctx.createRadialGradient(w * 0.3, h * 0.2, 100, w * 0.5, h * 0.5, w * 0.85);
  grad.addColorStop(0, colorTop);
  grad.addColorStop(1, colorBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft window shadow from top-left
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(w * 0.05, 0);
  ctx.lineTo(w * 0.45, 0);
  ctx.lineTo(w * 0.85, h);
  ctx.lineTo(w * 0.45, h);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.55, 0);
  ctx.lineTo(w * 0.85, 0);
  ctx.lineTo(w * 1.15, h);
  ctx.lineTo(w * 0.85, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Helper to draw plants/botanical elements in scene
function drawEucalyptusBranch(ctx: CanvasRenderingContext2D, startX: number, startY: number, scale = 1) {
  ctx.save();
  ctx.translate(startX, startY);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#4a5347';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(-40, 150, -80, 0);
  ctx.quadraticCurveTo(-110, -100, -130, -220);
  ctx.stroke();

  // Leaves
  const leaves = [
    { x: -20, y: 220, r: 24, rot: -0.4 },
    { x: 10, y: 190, r: 26, rot: 0.3 },
    { x: -50, y: 140, r: 28, rot: -0.5 },
    { x: -10, y: 100, r: 30, rot: 0.4 },
    { x: -70, y: 50, r: 32, rot: -0.4 },
    { x: -30, y: 10, r: 32, rot: 0.3 },
    { x: -95, y: -40, r: 30, rot: -0.6 },
    { x: -55, y: -80, r: 28, rot: 0.5 },
    { x: -115, y: -140, r: 26, rot: -0.5 },
    { x: -80, y: -170, r: 24, rot: 0.4 },
    { x: -130, y: -220, r: 22, rot: -0.3 },
  ];

  ctx.fillStyle = '#6b7a67';
  leaves.forEach((l) => {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, l.r * 1.2, l.r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Inner leaf vein
    ctx.strokeStyle = '#556352';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

// 14 Hand-crafted, ultra-realistic mockup templates for Etsy listing dominance
export const MOCKUP_TEMPLATES: MockupTemplate[] = [
  // ================= REAL PHOTO 1: MUG IN SWEATER HANDS (DEFAULT) =================
  {
    id: 'photo_mug_holding',
    title: 'Cawan Kopi Dipegang Tangan Sweater (Foto Sebenar)',
    category: 'drinkware',
    categoryLabel: 'Cawan & Dapur',
    description: 'Foto fotografi gaya hidup santai: Tangan memakai baju panas sweater mengenggam cawan seramik berkilat.',
    aspectRatioType: 'flexible',
    idealArtworkRatio: 1.0,
    bestFor: 'Clipart Arnab, Jenaka Kopi, Logo & Tipografi',
    tags: ['foto sebenar', 'mug', 'cawan', 'tangan', 'sweater', 'kopi'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/mug_holding_1.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.94,
    placement: {
      x: 930,
      y: 700,
      width: 840,
      height: 820,
      shape: 'mug',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#e8eaed';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 2: CERAMIC MUG ON CAFE TABLE =================
  {
    id: 'photo_mug_cafe',
    title: 'Cawan Seramik Kafe Meja Kayu (Foto Sebenar)',
    category: 'drinkware',
    categoryLabel: 'Cawan & Dapur',
    description: 'Foto fotografi kafe sebenar: Cawan kopi seramik putih di atas meja kayu rustik dengan kedalaman bokeh.',
    aspectRatioType: 'flexible',
    idealArtworkRatio: 1.0,
    bestFor: 'Grafik Cawan Kopi, Petikan Kata & Seni Garisan',
    tags: ['foto sebenar', 'mug', 'cawan', 'kafe', 'meja kayu'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/coffee_mug_table.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.95,
    placement: {
      x: 880,
      y: 840,
      width: 940,
      height: 900,
      shape: 'mug',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#dcd5cc';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 3: T-SHIRT BLANK MOCKUP =================
  {
    id: 'photo_tshirt_hanger',
    title: 'Baju T-Shirt Putih (Penyidai Kayu Sebenar)',
    category: 'apparel',
    categoryLabel: 'Pakaian & Beg',
    description: 'Foto fotografi komersial sebenar: Baju t-shirt kapas putih bersih sedia untuk rekaan grafik dan tipografi anda.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 1.0,
    bestFor: 'Clipart Arnab, Grafik T-Shirt, Tipografi & Vektor Comel',
    tags: ['foto sebenar', 't-shirt', 'baju', 'hanger', 'baby', 'kids', 'kapas'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/tshirt_white_hanger.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.95,
    placement: {
      x: 850,
      y: 700,
      width: 1000,
      height: 950,
      shape: 'tshirt',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f5f3ef';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 4: CANVASS TOTE BAG =================
  {
    id: 'photo_tote_canvas',
    title: 'Beg Tote Kanvas Organik (Foto Sebenar)',
    category: 'apparel',
    categoryLabel: 'Pakaian & Beg',
    description: 'Foto fotografi studio sebenar: Beg tote kanvas kain mentah (ecru) dengan kedutan semula jadi dan pencahayaan studio.',
    aspectRatioType: 'square',
    idealArtworkRatio: 1.0,
    bestFor: 'Clipart Anak Burung, Ilustrasi Kanvas, Tipografi & Corak',
    tags: ['foto sebenar', 'tote bag', 'beg kanvas', 'ecru', 'organik'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/tote_bag_canvas.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.95,
    placement: {
      x: 800,
      y: 750,
      width: 1100,
      height: 1050,
      shape: 'tote',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#eee9e0';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 5: SCANDI OAK WALL FRAME =================
  {
    id: 'photo_frame_scandi',
    title: 'Bingkai Poster Kayu Oak Dinding (Foto Sebenar)',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Foto fotografi dalaman sebenar: Bingkai kayu oak semula jadi tergantung kemas di dinding ruang santai.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.75,
    bestFor: 'Cetakan Dinding, Lukisan Botani, Poster Digital & Galeri',
    tags: ['foto sebenar', 'bingkai', 'poster', 'oak', 'dinding'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/frame_scandinavian_wall.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.96,
    placement: {
      x: 880,
      y: 340,
      width: 940,
      height: 1260,
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#eae6df';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 6: GALLERY LIVING ROOM FRAME =================
  {
    id: 'photo_frame_gallery',
    title: 'Bingkai Galeri Ruang Tamu Mewah (Foto Sebenar)',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Foto fotografi seni bina dalaman: Bingkai potret di atas perabot moden dengan pencahayaan sinaran matahari.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.75,
    bestFor: 'Karya Seni Kanvas, Poster Seni & Lukisan Abstrak',
    tags: ['foto sebenar', 'galeri', 'bingkai', 'ruang tamu'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/frame_minimal_interior.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.96,
    placement: {
      x: 860,
      y: 440,
      width: 980,
      height: 1260,
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f0ece6';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 7: LINEN PILLOW ON COUCH =================
  {
    id: 'photo_pillow_couch',
    title: 'Bantal Kusyen Linen di Sofa (Foto Sebenar)',
    category: 'home_decor',
    categoryLabel: 'Hiasan Rumah',
    description: 'Foto fotografi tekstil rumah: Sarung bantal kusyen linen tenunan lembut bersandar di sofa ruang tamu.',
    aspectRatioType: 'square',
    idealArtworkRatio: 1.0,
    bestFor: 'Corak Tekstil, Clipart Arnab, Monogram & Tipografi',
    tags: ['foto sebenar', 'bantal', 'kusyen', 'linen', 'sofa'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/pillow_linen_couch.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.95,
    placement: {
      x: 860,
      y: 640,
      width: 980,
      height: 980,
      shape: 'pillow',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#ece8e1';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= REAL PHOTO 8: RELAXED AESTHETIC HANGER =================
  {
    id: 'photo_tshirt_aesthetic',
    title: 'Baju T-Shirt Santai Estetik Hanger (Foto Sebenar)',
    category: 'apparel',
    categoryLabel: 'Pakaian & Beg',
    description: 'Foto fotografi fesyen komersial: Baju t-shirt kapas pada penyidai kayu dengan latar belakang cerah estetik.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 1.0,
    bestFor: 'Clipart Kanak-kanak, Grafik Kartun & Tipografi',
    tags: ['foto sebenar', 't-shirt', 'pakaian', 'baju', 'estetik'],
    sceneStyle: 'Fotografi Sebenar',
    canvasWidth: 2700,
    canvasHeight: 2025,
    isRealPhoto: true,
    photoUrl: '/mockups/tshirt_hanger_aesthetic.jpg',
    blendMode: 'multiply',
    artworkOpacity: 0.95,
    placement: {
      x: 780,
      y: 560,
      width: 1140,
      height: 1050,
      shape: 'tshirt',
    },
    renderSceneBackground: (ctx, w, h) => {
      ctx.fillStyle = '#f4f1ec';
      ctx.fillRect(0, 0, w, h);
    },
  },

  // ================= WALL ART 1: SCANDI OAK LIVING =================
  {
    id: 'scandi_oak_living',
    title: 'Bingkai Kayu Oak Skandinavia',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Suasana ruang tamu minimalis dengan bingkai kayu oak semula jadi, pasu seramik & dedaun eucalyptus.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.75, // 3:4
    bestFor: 'Cetakan Seni Digital, Lukisan Botani, Poster Menegak 3:4 & 4:5',
    tags: ['frame', 'wood', 'scandinavian', 'living_room', 'plants', 'aesthetic'],
    sceneStyle: 'Skandinavia Moden',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 880,
      y: 260,
      width: 940,
      height: 1250,
      cornerRadius: 4,
      mattingWidth: 55,
      mattingColor: '#faf8f5',
      frameBorderWidth: 32,
      frameColor: '#c79f72',
      frameType: 'wood_oak',
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Wall
      drawAmbientWall(ctx, w, h, '#f7f4ef', '#e5dfd5');

      // Parquet floor or credenza table bottom
      const credenzaY = 1680;
      drawWoodTable(ctx, credenzaY, w, h - credenzaY, 'light');

      // Soft credenza top shadow on wall
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, credenzaY - 12, w, 12);

      // Ceramic vase on bottom-left
      ctx.save();
      const vaseX = 420;
      const vaseY = credenzaY - 220;
      // Vase shadow
      ctx.beginPath();
      ctx.ellipse(vaseX + 20, credenzaY + 10, 90, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      ctx.fill();

      // Vase body
      ctx.beginPath();
      ctx.moveTo(vaseX - 35, vaseY);
      ctx.bezierCurveTo(vaseX - 90, vaseY + 100, vaseX - 80, vaseY + 220, vaseX - 45, vaseY + 220);
      ctx.lineTo(vaseX + 45, vaseY + 220);
      ctx.bezierCurveTo(vaseX + 80, vaseY + 220, vaseX + 90, vaseY + 100, vaseX + 35, vaseY);
      ctx.closePath();
      const vaseGrad = ctx.createLinearGradient(vaseX - 90, vaseY, vaseX + 90, vaseY);
      vaseGrad.addColorStop(0, '#d1c7bc');
      vaseGrad.addColorStop(0.3, '#f2ece4');
      vaseGrad.addColorStop(0.7, '#e4dbd1');
      vaseGrad.addColorStop(1, '#b8aca0');
      ctx.fillStyle = vaseGrad;
      ctx.fill();
      ctx.restore();

      // Eucalyptus branch emerging from vase
      drawEucalyptusBranch(ctx, 420, credenzaY - 220, 1.4);

      // Little ceramic bowl on right
      ctx.save();
      const bowlX = 2240;
      const bowlY = credenzaY + 15;
      ctx.beginPath();
      ctx.ellipse(bowlX, bowlY, 110, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bowlX, credenzaY - 40, 70, 0, Math.PI);
      ctx.fillStyle = '#4a4038';
      ctx.fill();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Frame drop shadow on the wall
      ctx.save();
      ctx.shadowColor = 'rgba(40, 30, 20, 0.28)';
      ctx.shadowBlur = 45;
      ctx.shadowOffsetX = 18;
      ctx.shadowOffsetY = 24;
      // Frame outer edge
      const totalBorder = (p.frameBorderWidth || 30);
      const outerX = p.x - totalBorder;
      const outerY = p.y - totalBorder;
      const outerW = p.width + totalBorder * 2;
      const outerH = p.height + totalBorder * 2;

      // Realistic Oak Frame Outer Bevel
      ctx.fillStyle = '#a67d53';
      ctx.fillRect(outerX, outerY, outerW, outerH);
      ctx.restore();

      // Oak wood grain frame
      const fg = ctx.createLinearGradient(outerX, outerY, outerX + outerW, outerY + outerH);
      fg.addColorStop(0, '#c79e70');
      fg.addColorStop(0.2, '#dfbb91');
      fg.addColorStop(0.5, '#b98f62');
      fg.addColorStop(0.8, '#d4ae83');
      fg.addColorStop(1, '#a1784c');
      ctx.fillStyle = fg;
      ctx.fillRect(outerX, outerY, outerW, outerH);

      // Frame inner bevel shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(outerX + totalBorder - 4, outerY + totalBorder - 4, p.width + 8, p.height + 8);

      // Passepartout / Mat board
      if (p.mattingWidth && p.mattingWidth > 0) {
        ctx.fillStyle = p.mattingColor || '#faf8f5';
        ctx.fillRect(p.x, p.y, p.width, p.height);

        // Mat board inner cut bevel shadow
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(p.x + p.mattingWidth - 2, p.y + p.mattingWidth - 2, p.width - p.mattingWidth * 2 + 4, p.height - p.mattingWidth * 2 + 4);
      }

      // Glass highlight diagonal sheen (ultra realistic & subtle)
      ctx.save();
      ctx.globalAlpha = 0.07;
      const glassGrad = ctx.createLinearGradient(p.x, p.y, p.x + p.width, p.y + p.height);
      glassGrad.addColorStop(0, '#ffffff');
      glassGrad.addColorStop(0.3, '#ffffff');
      glassGrad.addColorStop(0.45, 'transparent');
      glassGrad.addColorStop(0.7, '#ffffff');
      glassGrad.addColorStop(0.85, 'transparent');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.restore();
    },
  },

  // ================= WALL ART 2: MODERN BLACK GALLERY =================
  {
    id: 'modern_black_gallery',
    title: 'Bingkai Galeri Hitam Matte',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Bingkai logam hitam berprofil nipis kontemporari pada dinding bertekstur simen halus dengan bayang monstera.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.67, // 2:3
    bestFor: 'Fotografi Moden, Lukisan Garisan Abstrak, Tipografi Hitam Putih',
    tags: ['frame', 'black', 'modern', 'gallery', 'minimalist', 'architectural'],
    sceneStyle: 'Galeri Kontemporari',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 920,
      y: 220,
      width: 860,
      height: 1290,
      cornerRadius: 2,
      mattingWidth: 60,
      mattingColor: '#ffffff',
      frameBorderWidth: 20,
      frameColor: '#171717',
      frameType: 'metal_black',
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Off-white plaster wall
      drawAmbientWall(ctx, w, h, '#f3f4f6', '#d1d5db');

      // Monstera leaf shadow on the right
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(w * 0.82, h * 0.2);
      ctx.bezierCurveTo(w * 0.95, h * 0.1, w * 1.05, h * 0.4, w * 0.9, h * 0.65);
      ctx.bezierCurveTo(w * 0.75, h * 0.8, w * 0.65, h * 0.5, w * 0.82, h * 0.2);
      ctx.fill();
      ctx.restore();

      // Modern bench / console table edge on bottom
      const benchY = 1720;
      ctx.fillStyle = '#262626';
      ctx.fillRect(0, benchY, w, 16);
      ctx.fillStyle = '#171717';
      ctx.fillRect(0, benchY + 16, w, h - benchY - 16);

      // Soft bench shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, benchY - 20, w, 20);
    },
    renderProductOverlay: (ctx, w, h, p) => {
      const fb = p.frameBorderWidth || 20;
      const ox = p.x - fb;
      const oy = p.y - fb;
      const ow = p.width + fb * 2;
      const oh = p.height + fb * 2;

      // Realistic deep wall drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 55;
      ctx.shadowOffsetX = 15;
      ctx.shadowOffsetY = 30;
      ctx.fillStyle = '#171717';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.restore();

      // Metal frame bevel reflection
      const frameGrad = ctx.createLinearGradient(ox, oy, ox + ow, oy);
      frameGrad.addColorStop(0, '#262626');
      frameGrad.addColorStop(0.25, '#404040');
      frameGrad.addColorStop(0.5, '#171717');
      frameGrad.addColorStop(0.75, '#262626');
      frameGrad.addColorStop(1, '#0a0a0a');
      ctx.fillStyle = frameGrad;
      ctx.fillRect(ox, oy, ow, oh);

      // Matting
      if (p.mattingWidth && p.mattingWidth > 0) {
        ctx.fillStyle = p.mattingColor || '#ffffff';
        ctx.fillRect(p.x, p.y, p.width, p.height);

        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(p.x + p.mattingWidth - 2, p.y + p.mattingWidth - 2, p.width - p.mattingWidth * 2 + 4, p.height - p.mattingWidth * 2 + 4);
      }

      // Crisp glass reflection
      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.width * 0.4, p.y);
      ctx.lineTo(p.x + p.width, p.y + p.height * 0.6);
      ctx.lineTo(p.x + p.width, p.y + p.height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },

  // ================= WALL ART 3: BOHO BEDROOM SQUARE =================
  {
    id: 'boho_bedroom_square',
    title: 'Bingkai Kayu Segi Empat Boho',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Bingkai 1:1 di atas kepala katil linen bertekstur hangat dengan hiasan rumput pampas & pencahayaan matahari senja.',
    aspectRatioType: 'square',
    idealArtworkRatio: 1.0, // 1:1
    bestFor: 'Karya Seni Segi Empat (1:1), Mandala, Geometri Boho, Seni Berpola',
    tags: ['frame', 'square', 'boho', 'bedroom', 'warm', 'earthy'],
    sceneStyle: 'Boho Chic Estetik',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 850,
      y: 200,
      width: 1000,
      height: 1000,
      cornerRadius: 4,
      mattingWidth: 60,
      mattingColor: '#f7f2ea',
      frameBorderWidth: 28,
      frameColor: '#b2875b',
      frameType: 'wood_oak',
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Warm terracotta/cream wall
      drawAmbientWall(ctx, w, h, '#fcf8f2', '#ede1d1');

      // Headboard of bed on bottom
      const headboardY = 1420;
      // Headboard back cushion
      ctx.fillStyle = '#e8dccb';
      ctx.beginPath();
      ctx.roundRect(150, headboardY, w - 300, h - headboardY, [40, 40, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#cbbb9f';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Bed linen pillows
      ctx.fillStyle = '#f8f4ee';
      ctx.beginPath();
      ctx.ellipse(w * 0.35, 1720, 320, 160, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0d5c3';
      ctx.stroke();

      ctx.fillStyle = '#d97d54'; // Terracotta accent cushion
      ctx.beginPath();
      ctx.ellipse(w * 0.65, 1740, 260, 140, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Pampas grass on the right
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#c4b59d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.95, h);
      ctx.quadraticCurveTo(w * 0.9, h * 0.6, w * 0.84, h * 0.3);
      ctx.stroke();
      // Fluff
      for (let i = 0; i < 30; i++) {
        const fy = h * 0.3 + i * 16;
        const fx = w * 0.84 + (i * 3.5);
        ctx.fillStyle = i % 2 === 0 ? '#ded4c3' : '#ede5d8';
        ctx.beginPath();
        ctx.ellipse(fx - 20, fy, 40, 14, -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      const fb = p.frameBorderWidth || 28;
      const ox = p.x - fb;
      const oy = p.y - fb;
      const ow = p.width + fb * 2;
      const oh = p.height + fb * 2;

      ctx.save();
      ctx.shadowColor = 'rgba(70, 50, 35, 0.25)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetX = 12;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = '#a67b4c';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.restore();

      // Oak texture
      const woodGrad = ctx.createLinearGradient(ox, oy, ox + ow, oy + oh);
      woodGrad.addColorStop(0, '#c49564');
      woodGrad.addColorStop(0.5, '#e0b584');
      woodGrad.addColorStop(1, '#a67949');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(ox, oy, ow, oh);

      // Inner Mat
      if (p.mattingWidth) {
        ctx.fillStyle = p.mattingColor || '#f7f2ea';
        ctx.fillRect(p.x, p.y, p.width, p.height);

        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(p.x + p.mattingWidth - 2, p.y + p.mattingWidth - 2, p.width - p.mattingWidth * 2 + 4, p.height - p.mattingWidth * 2 + 4);
      }
    },
  },

  // ================= WALL ART 4: LANDSCAPE LIVING ROOM =================
  {
    id: 'landscape_sofa_frame',
    title: 'Bingkai Melintang Ruang Tamu Mewah',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Bingkai melintang lebar (Landscape 4:3 / 16:9) di atas sofa kain kontemporari dengan lampu lantai estetik.',
    aspectRatioType: 'landscape',
    idealArtworkRatio: 1.5, // 3:2 or 16:10
    bestFor: 'Lukisan Pemandangan, Panorama Alam, Poster Melintang Lebar',
    tags: ['frame', 'landscape', 'panoramic', 'sofa', 'modern', 'living_room'],
    sceneStyle: 'Ruang Tamu Kontemporari',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 620,
      y: 220,
      width: 1460,
      height: 970,
      cornerRadius: 4,
      mattingWidth: 50,
      mattingColor: '#ffffff',
      frameBorderWidth: 26,
      frameColor: '#2b2927',
      frameType: 'metal_black',
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Warm grey textured wall
      drawAmbientWall(ctx, w, h, '#f0ede6', '#d6d1c7');

      // Designer sofa backrest
      const sofaY = 1380;
      ctx.save();
      ctx.fillStyle = '#64748b'; // Modern slate grey woven fabric
      ctx.beginPath();
      ctx.roundRect(240, sofaY, w - 480, h - sofaY, [30, 30, 0, 0]);
      ctx.fill();

      // Fabric texture highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(240, sofaY, w - 480, 20);

      // Cushions on sofa
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(540, sofaY + 180, 160, 110, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d97706'; // Mustard accent cushion
      ctx.beginPath();
      ctx.ellipse(w - 560, sofaY + 190, 140, 100, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Minimalist arched floor lamp on top-left
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(120, h);
      ctx.lineTo(120, 600);
      ctx.bezierCurveTo(120, 200, 360, 150, 480, 250);
      ctx.stroke();
      // Lamp shade
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(480, 260, 60, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      const fb = p.frameBorderWidth || 26;
      const ox = p.x - fb;
      const oy = p.y - fb;
      const ow = p.width + fb * 2;
      const oh = p.height + fb * 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetX = 16;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.restore();

      // Matting
      if (p.mattingWidth) {
        ctx.fillStyle = p.mattingColor || '#ffffff';
        ctx.fillRect(p.x, p.y, p.width, p.height);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fillRect(p.x + p.mattingWidth - 2, p.y + p.mattingWidth - 2, p.width - p.mattingWidth * 2 + 4, p.height - p.mattingWidth * 2 + 4);
      }
    },
  },

  // ================= WALL ART 5: CANVAS WRAP 3D =================
  {
    id: 'canvas_wrap_studio',
    title: 'Cetakan Kanvas Galeri 3D',
    category: 'wall_art',
    categoryLabel: 'Seni Dinding',
    description: 'Kanvas berbalut galeri tanpa bingkai (Frameless Canvas Wrap) dengan ketebalan 3D dan bayang semula jadi.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.75,
    bestFor: 'Lukisan Minyak, Akrilik, Cetakan Kanvas Bertekstur',
    tags: ['canvas', 'gallery_wrap', 'frameless', 'art_studio', 'textured'],
    sceneStyle: 'Studio Galeri Seni',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 880,
      y: 280,
      width: 940,
      height: 1250,
      cornerRadius: 6,
      mattingWidth: 0,
      frameBorderWidth: 0,
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Warm studio concrete wall
      drawAmbientWall(ctx, w, h, '#f8f6f0', '#d8d4ca');

      // Light wooden floor at bottom
      const floorY = 1760;
      drawWoodTable(ctx, floorY, w, h - floorY, 'warm');
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Realistic 3D Canvas Side Bevel & Drop Shadow
      ctx.save();
      // Drop shadow
      ctx.shadowColor = 'rgba(30, 25, 20, 0.38)';
      ctx.shadowBlur = 55;
      ctx.shadowOffsetX = 24;
      ctx.shadowOffsetY = 32;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.width, p.height, p.cornerRadius || 4);
      ctx.fill();
      ctx.restore();

      // Canvas 3D edge depth (right side)
      ctx.fillStyle = '#c7beaf';
      ctx.beginPath();
      ctx.moveTo(p.x + p.width, p.y);
      ctx.lineTo(p.x + p.width + 18, p.y + 12);
      ctx.lineTo(p.x + p.width + 18, p.y + p.height + 12);
      ctx.lineTo(p.x + p.width, p.y + p.height);
      ctx.closePath();
      ctx.fill();

      // Canvas 3D edge depth (bottom side)
      ctx.fillStyle = '#a89f90';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.height);
      ctx.lineTo(p.x + 18, p.y + p.height + 12);
      ctx.lineTo(p.x + p.width + 18, p.y + p.height + 12);
      ctx.lineTo(p.x + p.width, p.y + p.height);
      ctx.closePath();
      ctx.fill();

      // Subtle canvas fabric grain overlay
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#000000';
      for (let i = 0; i < p.height; i += 6) {
        ctx.fillRect(p.x, p.y + i, p.width, 1.5);
      }
      for (let j = 0; j < p.width; j += 6) {
        ctx.fillRect(p.x + j, p.y, 1.5, p.height);
      }
      ctx.restore();
    },
  },

  // ================= APPAREL 1: T-SHIRT FLAT LAY =================
  {
    id: 'apparel_tshirt_flatlay',
    title: 'T-Shirt Kapas Premium (Flat Lay)',
    category: 'apparel',
    categoryLabel: 'Pakaian & Beg',
    description: 'T-shirt kapas unisex flat-lay di atas lantai kayu oak cerah bersama seluar jean dan aksesori estetik.',
    aspectRatioType: 'square',
    idealArtworkRatio: 0.85,
    bestFor: 'Reka Bentuk Baju, Grafik Vektor, Tipografi Quote, Logo Berlatar Lutsinar (PNG)',
    tags: ['tshirt', 'apparel', 'clothing', 'flatlay', 'cotton', 'fashion'],
    sceneStyle: 'Flat Lay Butik',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 1040,
      y: 640,
      width: 620,
      height: 780,
      cornerRadius: 0,
      mattingWidth: 0,
      shape: 'tshirt',
    },
    renderSceneBackground: (ctx, w, h, garmentColor = 'white') => {
      // 1. Photorealistic Scandinavian hardwood parquet floor
      drawPhotorealisticFloor(ctx, w, h);

      // 2. Photorealistic folded washed denim jeans with golden stitching, rivets & pocket arc
      drawPhotorealisticDenim(ctx, 220, 620, 480, 880);

      // 3. Photorealistic tortoiseshell designer sunglasses with polarized gradient lenses & gold hinge
      drawPhotorealisticSunglasses(ctx, 2060, 540);

      // 4. Photorealistic sculpted organic cotton t-shirt body with soft fabric ripples & 3D collar
      const sx = 780;
      const sy = 240;
      const sw = 1140;
      const sh = 1540;
      drawPhotorealisticTShirtBody(ctx, sx, sy, sw, sh, garmentColor);
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Direct-To-Garment (DTG) authentic cotton weave texture & organic wrinkle shading
      applyPhotorealisticFabricBlend(ctx, p.x, p.y, p.width, p.height);
    },
  },

  // ================= APPAREL 2: ORGANIC CANVAS TOTE BAG =================
  {
    id: 'apparel_canvas_tote',
    title: 'Beg Kanvas Organik (Tote Bag)',
    category: 'apparel',
    categoryLabel: 'Pakaian & Beg',
    description: 'Tote bag kanvas kapas asli tergantung pada cangkuk kayu dinding limewash bertekstur lembut.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.85,
    bestFor: 'Grafik Tipografi, Ilustrasi Botani, Logo Jenama, Seni Minimalis',
    tags: ['tote_bag', 'canvas', 'organic', 'eco_friendly', 'cotton', 'hanging'],
    sceneStyle: 'Estetik Semula Jadi',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 970,
      y: 720,
      width: 760,
      height: 820,
      cornerRadius: 12,
      mattingWidth: 0,
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Limewash beige wall
      drawAmbientWall(ctx, w, h, '#fbf8f3', '#e8dfd2');

      // Wooden peg on top
      const pegX = 1350;
      const pegY = 220;
      ctx.save();
      ctx.fillStyle = '#a67d53';
      ctx.beginPath();
      ctx.ellipse(pegX, pegY, 32, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      // Peg shadow
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(pegX + 8, pegY + 16, 28, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tote straps hanging from peg
      ctx.save();
      ctx.strokeStyle = '#e4dac9';
      ctx.lineWidth = 36;
      ctx.beginPath();
      ctx.moveTo(pegX - 10, pegY);
      ctx.bezierCurveTo(pegX - 220, pegY + 200, 1050, 480, 1070, 680);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pegX + 10, pegY);
      ctx.bezierCurveTo(pegX + 220, pegY + 200, 1650, 480, 1630, 680);
      ctx.stroke();
      ctx.restore();

      // Tote bag main canvas pouch
      ctx.save();
      // Deep shadow behind bag
      ctx.shadowColor = 'rgba(60, 45, 30, 0.28)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetX = 20;
      ctx.shadowOffsetY = 30;

      const bx = 900;
      const by = 650;
      const bw = 900;
      const bh = 1080;

      // Organic cotton bag texture
      const bagGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      bagGrad.addColorStop(0, '#ece3d3');
      bagGrad.addColorStop(0.3, '#f7f0e3');
      bagGrad.addColorStop(0.7, '#f4ece0');
      bagGrad.addColorStop(1, '#dfd5c4');
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, [10, 10, 30, 30]);
      ctx.fill();
      ctx.restore();

      // Dried lavender branch leaning on the side
      ctx.save();
      ctx.strokeStyle = '#7c8a74';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(600, h);
      ctx.quadraticCurveTo(720, 1400, 840, 1100);
      ctx.stroke();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Natural fabric canvas texture & vertical folds
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#000000';
      // Vertical creasing
      ctx.fillRect(p.x + p.width * 0.32, p.y, 8, p.height);
      ctx.fillRect(p.x + p.width * 0.68, p.y, 10, p.height);
      ctx.restore();
    },
  },

  // ================= DRINKWARE 1: CERAMIC COFFEE MUG =================
  {
    id: 'mug_cafe_table',
    title: 'Cawan Kopi Seramik di Kafe',
    category: 'drinkware',
    categoryLabel: 'Cawan & Dapur',
    description: 'Mug seramik 11oz di atas meja kayu kafe estetik bersama secawan latte & buku catatan.',
    aspectRatioType: 'square',
    idealArtworkRatio: 1.0,
    bestFor: 'Quote Kopi, Seni Garisan, Corak Kartun, Logo & Ilustrasi Comel',
    tags: ['mug', 'coffee', 'ceramic', 'cafe', 'lifestyle', 'drinkware'],
    sceneStyle: 'Kafe Moden',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 1040,
      y: 650,
      width: 620,
      height: 680,
      cornerRadius: 16,
      mattingWidth: 0,
      shape: 'mug',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Rustic warm wood table full view
      drawWoodTable(ctx, 0, w, h, 'warm');

      // Latte cup on the left
      ctx.save();
      const lx = 480;
      const ly = 1200;
      // Saucer
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 220, 150, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cup rim
      ctx.fillStyle = '#451a03'; // Coffee
      ctx.beginPath();
      ctx.ellipse(lx, ly - 30, 160, 110, 0, 0, Math.PI * 2);
      ctx.fill();
      // Latte heart art
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(lx - 25, ly - 40, 35, 0, Math.PI * 2);
      ctx.arc(lx + 25, ly - 40, 35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Open sketchbook on top-right
      ctx.save();
      ctx.fillStyle = '#fdfbf7';
      ctx.beginPath();
      ctx.roundRect(1850, 240, 680, 520, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Ceramic Mug main body
      ctx.save();
      const mx = 920;
      const my = 480;
      const mw = 860;
      const mh = 980;

      // Mug bottom drop shadow
      ctx.beginPath();
      ctx.ellipse(mx + mw * 0.44, my + mh + 20, 360, 70, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 15, 10, 0.32)';
      ctx.fill();

      // Mug handle on right
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 68;
      ctx.beginPath();
      ctx.ellipse(mx + mw * 0.88, my + mh * 0.52, 130, 220, 0, -0.4 * Math.PI, 0.4 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Mug cylinder body
      const mugGrad = ctx.createLinearGradient(mx, my, mx + mw * 0.8, my);
      mugGrad.addColorStop(0, '#e2e8f0');
      mugGrad.addColorStop(0.15, '#f8fafc');
      mugGrad.addColorStop(0.65, '#ffffff');
      mugGrad.addColorStop(0.9, '#f1f5f9');
      mugGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = mugGrad;

      ctx.beginPath();
      ctx.roundRect(mx, my, mw * 0.8, mh, [0, 0, 40, 40]);
      ctx.fill();

      // Mug top rim oval
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(mx + mw * 0.4, my, mw * 0.4, 60, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Cylinder glossy ceramic highlight
      ctx.save();
      ctx.globalAlpha = 0.14;
      const gloss = ctx.createLinearGradient(p.x, p.y, p.x + p.width, p.y);
      gloss.addColorStop(0, '#000000');
      gloss.addColorStop(0.2, '#ffffff');
      gloss.addColorStop(0.4, 'transparent');
      gloss.addColorStop(0.85, '#ffffff');
      gloss.addColorStop(1, '#000000');
      ctx.fillStyle = gloss;
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.restore();
    },
  },

  // ================= STATIONERY 1: GREETING CARD & ENVELOPE =================
  {
    id: 'card_stationery_desk',
    title: 'Kad Ucapan & Sampul Surat Kraft',
    category: 'stationery',
    categoryLabel: 'Alat Tulis & Kad',
    description: 'Kad ucapan saiz 5x7 di atas meja marmar mewah bersama sampul surat kraft & pena vintaj.',
    aspectRatioType: 'portrait',
    idealArtworkRatio: 0.71, // 5:7
    bestFor: 'Kad Hari Jadi, Kad Jemputan Kahwin, Poskad Seni, Nota Terima Kasih',
    tags: ['card', 'stationery', 'greeting_card', 'kraft', 'envelope', 'wedding'],
    sceneStyle: 'Meja Mewah Marble',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 1020,
      y: 440,
      width: 740,
      height: 1040,
      cornerRadius: 6,
      mattingWidth: 0,
      shape: 'rect',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Carrara marble table surface
      const marble = ctx.createLinearGradient(0, 0, w, h);
      marble.addColorStop(0, '#fafafa');
      marble.addColorStop(0.5, '#f4f4f5');
      marble.addColorStop(1, '#e4e4e7');
      ctx.fillStyle = marble;
      ctx.fillRect(0, 0, w, h);

      // Subtle marble veins
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(100, 0);
      ctx.bezierCurveTo(400, 300, 200, 800, 600, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1800, 0);
      ctx.bezierCurveTo(2100, 600, 1900, 1200, 2400, h);
      ctx.stroke();
      ctx.restore();

      // Kraft paper envelope positioned behind the card tilted
      ctx.save();
      ctx.translate(880, 520);
      ctx.rotate(-0.12);
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 35;
      ctx.shadowOffsetY = 15;
      // Kraft paper envelope
      ctx.fillStyle = '#c8a27a';
      ctx.beginPath();
      ctx.roundRect(0, 0, 780, 1080, 10);
      ctx.fill();
      // Flap crease
      ctx.strokeStyle = '#b08b65';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(390, 360);
      ctx.lineTo(780, 0);
      ctx.stroke();
      ctx.restore();

      // Gold brass paperclip on bottom right
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(1960, 1240, 60, 140, 28);
      ctx.stroke();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Realistic card paper fold and drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(20, 20, 20, 0.28)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetX = 12;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.width, p.height, p.cornerRadius || 6);
      ctx.fill();
      ctx.restore();

      // Card center crease/fold shadow
      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#000000';
      ctx.fillRect(p.x, p.y, 16, p.height);
      ctx.restore();
    },
  },

  // ================= HOME DECOR 1: LINEN THROW PILLOW =================
  {
    id: 'pillow_linen_sofa',
    title: 'Kusyen / Bantal Sofa Linen',
    category: 'home_decor',
    categoryLabel: 'Hiasan Rumah',
    description: 'Bantal sofa kain linen empuk bertekstur dengan lipatan semula jadi di atas sofa moden neutral.',
    aspectRatioType: 'square',
    idealArtworkRatio: 1.0,
    bestFor: 'Corak Geometri, Ilustrasi Bunga, Seni Moden Berpola (1:1 Square)',
    tags: ['pillow', 'cushion', 'sofa', 'linen', 'home_decor', 'living_room'],
    sceneStyle: 'Hiasan Dalaman Moden',
    canvasWidth: 2700,
    canvasHeight: 2025,
    placement: {
      x: 940,
      y: 560,
      width: 820,
      height: 820,
      cornerRadius: 60,
      mattingWidth: 0,
      shape: 'pillow',
    },
    renderSceneBackground: (ctx, w, h) => {
      // Modern neutral living room couch backdrop
      drawAmbientWall(ctx, w, h, '#f8fafc', '#e2e8f0');

      // Textured sofa fabric
      const sofaY = 820;
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, sofaY, w, h - sofaY);

      // Pillow deep shadow
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(1350, 1420, 480, 100, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fill();
      ctx.restore();

      // Pillow base body
      ctx.save();
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(880, 500, 940, 940, 80);
      ctx.fill();
      ctx.restore();
    },
    renderProductOverlay: (ctx, w, h, p) => {
      // Soft fabric pinch creases and puffiness highlight
      ctx.save();
      ctx.globalAlpha = 0.12;
      const puffGrad = ctx.createRadialGradient(
        p.x + p.width * 0.5,
        p.y + p.height * 0.5,
        50,
        p.x + p.width * 0.5,
        p.y + p.height * 0.5,
        p.width * 0.55
      );
      puffGrad.addColorStop(0, '#ffffff');
      puffGrad.addColorStop(0.7, 'transparent');
      puffGrad.addColorStop(1, '#000000');
      ctx.fillStyle = puffGrad;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.width, p.height, p.cornerRadius || 40);
      ctx.fill();
      ctx.restore();
    },
  },
];
