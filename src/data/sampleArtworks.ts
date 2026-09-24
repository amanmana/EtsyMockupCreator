/**
 * Pre-bundled sample artworks with varied aspect ratios and transparency modes
 * to test immediately without having to locate files.
 */

// 1. Portrait 3:4 Minimalist Botanical Line Art (Opaque)
const sampleBotanicalSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" width="1200" height="1600">
  <rect width="1200" height="1600" fill="#f5f0ea"/>
  <circle cx="600" cy="720" r="380" fill="#e8ded2"/>
  <path d="M480 1350 C490 1000, 560 700, 620 320" fill="none" stroke="#2c2a29" stroke-width="8" stroke-linecap="round"/>
  <!-- Leaf 1 -->
  <path d="M620 320 Q560 380 570 470 Q640 430 620 320" fill="#3a4738" opacity="0.85"/>
  <!-- Leaf 2 -->
  <path d="M610 440 Q710 420 730 490 Q650 530 610 440" fill="#4d5c4b" opacity="0.85"/>
  <!-- Leaf 3 -->
  <path d="M590 580 Q480 580 470 660 Q550 680 590 580" fill="#3a4738" opacity="0.9"/>
  <!-- Leaf 4 -->
  <path d="M580 720 Q690 710 710 800 Q620 820 580 720" fill="#586756" opacity="0.85"/>
  <!-- Leaf 5 -->
  <path d="M560 880 Q440 900 450 990 Q540 980 560 880" fill="#3a4738" opacity="0.9"/>
  <!-- Leaf 6 -->
  <path d="M530 1040 Q640 1050 640 1140 Q550 1140 530 1040" fill="#4d5c4b" opacity="0.85"/>
  <!-- Sun accent -->
  <circle cx="780" cy="460" r="90" fill="#d97a53" opacity="0.75"/>
  <!-- Caption -->
  <text x="600" y="1460" font-family="'Plus Jakarta Sans', sans-serif" font-size="28" letter-spacing="12" fill="#756f68" text-anchor="middle" font-weight="600">BOTANIQUE NO. 04</text>
  <text x="600" y="1505" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" letter-spacing="6" fill="#99928a" text-anchor="middle">ATELIER NATUREL</text>
</svg>`;

// 2. Square 1:1 Boho Terracotta Geometry (Opaque)
const sampleBohoSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1500" width="1500" height="1500">
  <rect width="1500" height="1500" fill="#faf6f0"/>
  <!-- Arch -->
  <path d="M350 1200 V650 A400 400 0 0 1 1150 650 V1200 Z" fill="#c46d4e"/>
  <!-- Sun -->
  <circle cx="750" cy="620" r="220" fill="#e89d66"/>
  <!-- Inner Moon -->
  <path d="M750 400 A220 220 0 0 0 750 840 A180 180 0 0 1 750 400 Z" fill="#edd6b8"/>
  <!-- Abstract wavy lines -->
  <path d="M420 1120 Q750 1020 1080 1120" stroke="#fdfbf7" stroke-width="12" fill="none" stroke-linecap="round"/>
  <path d="M450 1160 Q750 1070 1050 1160" stroke="#fdfbf7" stroke-width="8" fill="none" stroke-linecap="round"/>
  <!-- Floating stars -->
  <circle cx="480" cy="380" r="16" fill="#2c2725"/>
  <circle cx="1020" cy="420" r="22" fill="#2c2725"/>
  <circle cx="950" cy="320" r="12" fill="#2c2725"/>
  <!-- Label -->
  <text x="750" y="1360" font-family="'Playfair Display', Georgia, serif" font-style="italic" font-size="44" fill="#2c2725" text-anchor="middle">Soleil &amp; Terre</text>
</svg>`;

// 3. Transparent PNG/SVG T-Shirt Graphic: "Stay Wild & Free Mountain Compass" (Transparent Alpha)
const sampleTShirtGraphicSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
  <!-- Mountain graphic -->
  <circle cx="600" cy="600" r="460" fill="none" stroke="#1f2937" stroke-width="18" stroke-dasharray="14 14"/>
  <circle cx="600" cy="600" r="410" fill="none" stroke="#1f2937" stroke-width="6"/>
  <!-- Mountain silhouette -->
  <polygon points="600,280 410,680 790,680" fill="#1f2937"/>
  <polygon points="600,280 530,460 600,430 670,470" fill="#f3f4f6"/>
  <!-- Second peak -->
  <polygon points="430,420 280,720 580,720" fill="#374151"/>
  <polygon points="430,420 370,540 430,520 480,550" fill="#ffffff"/>
  <!-- Pine trees -->
  <polygon points="340,700 320,740 360,740" fill="#111827"/>
  <polygon points="390,690 370,740 410,740" fill="#111827"/>
  <polygon points="760,700 740,750 780,750" fill="#111827"/>
  <polygon points="810,690 790,750 830,750" fill="#111827"/>
  <!-- Sun rays -->
  <circle cx="600" cy="380" r="45" fill="#f59e0b"/>
  <!-- Typography curved and bold -->
  <text x="600" y="830" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-weight="900" font-size="52" letter-spacing="14" fill="#111827" text-anchor="middle">STAY WILD</text>
  <text x="600" y="885" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-weight="600" font-size="28" letter-spacing="8" fill="#d97706" text-anchor="middle">EST. 2026 &bull; OUTDOOR CO.</text>
</svg>`;

// 4. Landscape 16:9 / 4:3 Horizon Watercolor (Opaque)
const sampleLandscapeSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fdba74"/>
      <stop offset="40%" stop-color="#fed7aa"/>
      <stop offset="75%" stop-color="#fef3c7"/>
      <stop offset="100%" stop-color="#e0f2fe"/>
    </linearGradient>
    <linearGradient id="lakeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="60%" stop-color="#0284c7"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#skyGrad)"/>
  <!-- Sun -->
  <circle cx="800" cy="460" r="140" fill="#f97316" opacity="0.9"/>
  <!-- Distant mountains -->
  <path d="M0 620 Q300 480 600 560 T1100 510 T1600 580 L1600 1000 L0 1000 Z" fill="#64748b" opacity="0.4"/>
  <!-- Middle mountains -->
  <path d="M0 660 Q400 540 850 620 T1600 600 L1600 1000 L0 1000 Z" fill="#334155" opacity="0.75"/>
  <!-- Lake -->
  <rect y="680" width="1600" height="320" fill="url(#lakeGrad)" opacity="0.9"/>
  <!-- Sun reflection ripples on lake -->
  <ellipse cx="800" cy="740" rx="160" ry="12" fill="#fed7aa" opacity="0.7"/>
  <ellipse cx="800" cy="780" rx="130" ry="10" fill="#fef3c7" opacity="0.6"/>
  <ellipse cx="800" cy="830" rx="90" ry="8" fill="#ffffff" opacity="0.5"/>
  <!-- Foreground shore and pine silhouettes -->
  <path d="M-50 1000 L180 840 L380 920 L580 870 L720 1000 Z" fill="#0f172a"/>
  <polygon points="120,780 100,840 140,840" fill="#0f172a"/>
  <polygon points="170,750 150,830 190,830" fill="#0f172a"/>
  <polygon points="220,770 200,850 240,850" fill="#0f172a"/>
</svg>`;

// 5. Coffee Enthusiast Typography & Doodle (Transparent Alpha)
const sampleCoffeeSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
  <!-- Coffee cup silhouette -->
  <path d="M380 440 H740 C740 680 680 820 560 820 C440 820 380 680 380 440 Z" fill="#451a03"/>
  <!-- Cup handle -->
  <path d="M720 490 C840 490 840 670 710 670" fill="none" stroke="#451a03" stroke-width="48" stroke-linecap="round"/>
  <!-- Saucer -->
  <path d="M320 840 H800 C800 870 750 900 560 900 C370 900 320 870 320 840 Z" fill="#78350f"/>
  <!-- Steam lines -->
  <path d="M480 380 Q450 320 480 260" fill="none" stroke="#b45309" stroke-width="20" stroke-linecap="round"/>
  <path d="M560 360 Q590 290 560 220" fill="none" stroke="#b45309" stroke-width="24" stroke-linecap="round"/>
  <path d="M640 380 Q610 320 640 260" fill="none" stroke="#b45309" stroke-width="20" stroke-linecap="round"/>
  <!-- Text inside cup -->
  <text x="560" y="580" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="64" letter-spacing="4" fill="#fef3c7" text-anchor="middle">FIRST</text>
  <text x="560" y="660" font-family="'Playfair Display', Georgia, serif" font-style="italic" font-weight="700" font-size="78" fill="#fbbf24" text-anchor="middle">I Drink</text>
  <text x="560" y="740" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="64" letter-spacing="4" fill="#fef3c7" text-anchor="middle">COFFEE</text>
</svg>`;

// 6. Cute Clipart Bunny (like user's bunny5 and mug)
const sampleBunnySvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
  <g fill="#1a1a1a">
    <!-- Floating heart on left -->
    <path d="M220 480 C180 430, 140 470, 160 510 C180 540, 220 570, 220 570 C220 570, 260 540, 280 510 C300 470, 260 430, 220 480 Z" transform="rotate(-15 220 500)"/>
    
    <!-- Left upright ear -->
    <path d="M370 420 C340 280, 360 120, 440 80 C500 50, 520 200, 470 380 Z"/>
    
    <!-- Right floppy ear -->
    <path d="M540 380 C580 200, 680 180, 720 240 C750 290, 700 420, 640 450 C600 470, 560 440, 540 380 Z"/>
    
    <!-- Head -->
    <circle cx="500" cy="520" r="180"/>
    
    <!-- Body -->
    <ellipse cx="500" cy="720" rx="190" ry="170"/>
    
    <!-- Left foot -->
    <ellipse cx="380" cy="850" rx="75" ry="40" transform="rotate(-10 380 850)"/>
    
    <!-- Right foot -->
    <ellipse cx="620" cy="850" rx="75" ry="40" transform="rotate(10 620 850)"/>
  </g>
  
  <!-- Face details (white cuts) -->
  <g fill="#ffffff">
    <!-- Left wide eye with double highlight -->
    <circle cx="430" cy="490" r="28"/>
    <!-- Right winking eye arch -->
  </g>
  <g fill="#1a1a1a">
    <circle cx="434" cy="488" r="15"/>
    <circle cx="424" cy="498" r="6" fill="#ffffff"/>
  </g>
  <!-- Winking right eye -->
  <path d="M545 490 Q575 465 605 490" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round"/>
  
  <!-- Cute nose and mouth -->
  <path d="M500 528 L492 518 Q500 514 508 518 Z" fill="#ffffff"/>
  <path d="M485 536 Q500 546 500 536 Q500 546 515 536" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
  
  <!-- Inner belly paws -->
  <path d="M430 680 C440 730, 480 730, 490 680" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
  <path d="M510 680 C520 730, 560 730, 570 680" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
</svg>`;

// 7. Cute Penguin with Star Clipart (like user's tote bag)
const samplePenguinSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
  <g fill="#1a1a1a">
    <!-- Penguin body & head -->
    <circle cx="500" cy="440" r="200"/>
    <path d="M500 240 Q515 190 535 220 Q545 180 560 230" fill="#1a1a1a" stroke="#1a1a1a" stroke-width="16" stroke-linecap="round"/>
    <!-- Torso -->
    <ellipse cx="500" cy="680" rx="230" ry="190"/>
    <!-- Left wing peace sign -->
    <path d="M290 580 Q250 540 260 510 Q280 480 320 540 Z"/>
    <circle cx="230" cy="560" r="16"/>
    <!-- Right wing holding star -->
    <path d="M680 620 Q760 670 700 740 Q620 760 630 680 Z"/>
    <!-- Left foot -->
    <path d="M380 840 C340 840 330 780 400 770 C430 770 450 840 380 840 Z"/>
    <!-- Right foot -->
    <path d="M620 840 C580 840 570 780 640 770 C670 770 690 840 620 840 Z"/>
    <!-- Tail -->
    <path d="M710 740 Q750 780 720 810 Z"/>
  </g>
  <!-- Face expressions -->
  <!-- Cute crescent curved eyes -->
  <path d="M420 480 Q450 440 480 480" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/>
  <path d="M550 480 Q580 440 610 480" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/>
  <!-- Beak -->
  <ellipse cx="515" cy="505" rx="34" ry="20" fill="#ffffff"/>
  <ellipse cx="515" cy="507" rx="22" ry="12" fill="#1a1a1a"/>
  <!-- Rosy cheeks -->
  <circle cx="380" cy="520" r="18" fill="#ffffff" opacity="0.9"/>
  <circle cx="650" cy="520" r="18" fill="#ffffff" opacity="0.9"/>
  <!-- Smiling Star held in belly -->
  <g transform="translate(460, 620)">
    <polygon points="60,0 76,40 120,44 86,72 96,116 60,92 24,116 34,72 0,44 44,40" fill="#ffffff"/>
    <!-- Star happy face -->
    <path d="M45 58 Q50 50 55 58" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>
    <path d="M65 58 Q70 50 75 58" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>
    <path d="M52 68 Q60 76 68 68" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;

export interface SampleArtworkDef {
  id: string;
  name: string;
  categoryHint: string;
  orientation: 'portrait' | 'landscape' | 'square';
  hasTransparency: boolean;
  aspectRatio: number;
  width: number;
  height: number;
  dataUrl: string;
  badgeLabel: string;
}

function svgToDataUrl(svgString: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgString.trim())}`;
}

export const SAMPLE_ARTWORKS: SampleArtworkDef[] = [
  {
    id: 'sample_cute_bunny',
    name: 'Arnab Comel Berkedip (PNG Clipart)',
    categoryHint: 'Sesuai untuk Baju Kanak-kanak, Cawan & Beg',
    orientation: 'square',
    hasTransparency: true,
    aspectRatio: 1,
    width: 1000,
    height: 1000,
    dataUrl: svgToDataUrl(sampleBunnySvg),
    badgeLabel: 'Clipart Arnab',
  },
  {
    id: 'sample_cute_penguin',
    name: 'Anak Burung Bintang (PNG Clipart)',
    categoryHint: 'Sesuai untuk Beg Kanvas, T-Shirt & Mug',
    orientation: 'square',
    hasTransparency: true,
    aspectRatio: 1,
    width: 1000,
    height: 1000,
    dataUrl: svgToDataUrl(samplePenguinSvg),
    badgeLabel: 'Clipart Bintang',
  },
  {
    id: 'sample_botanical',
    name: 'Seni Botani Minimalis (3:4)',
    categoryHint: 'Sesuai untuk Bingkai Dinding & Kad',
    orientation: 'portrait',
    hasTransparency: false,
    aspectRatio: 1200 / 1600, // 0.75
    width: 1200,
    height: 1600,
    dataUrl: svgToDataUrl(sampleBotanicalSvg),
    badgeLabel: '3:4 Menegak',
  },
  {
    id: 'sample_tshirt_mountain',
    name: 'Grafik Stay Wild Outdoor (PNG)',
    categoryHint: 'Sesuai untuk T-Shirt, Hoodie & Cawan',
    orientation: 'square',
    hasTransparency: true,
    aspectRatio: 1,
    width: 1200,
    height: 1200,
    dataUrl: svgToDataUrl(sampleTShirtGraphicSvg),
    badgeLabel: 'Lutsinar PNG',
  },
  {
    id: 'sample_boho_terracotta',
    name: 'Geometri Boho Earthy (1:1)',
    categoryHint: 'Sesuai untuk Bingkai Square & Kusyen',
    orientation: 'square',
    hasTransparency: false,
    aspectRatio: 1,
    width: 1500,
    height: 1500,
    dataUrl: svgToDataUrl(sampleBohoSvg),
    badgeLabel: '1:1 Segi Empat',
  },
  {
    id: 'sample_landscape_lake',
    name: 'Pemandangan Tasik Sunset (16:10)',
    categoryHint: 'Sesuai untuk Bingkai Ruang Tamu Lebar',
    orientation: 'landscape',
    hasTransparency: false,
    aspectRatio: 1600 / 1000,
    width: 1600,
    height: 1000,
    dataUrl: svgToDataUrl(sampleLandscapeSvg),
    badgeLabel: 'Melintang Lebar',
  },
  {
    id: 'sample_coffee_typography',
    name: 'Coffee Lover Typo (PNG)',
    categoryHint: 'Sesuai untuk Mug Seramik & Tote Bag',
    orientation: 'square',
    hasTransparency: true,
    aspectRatio: 1,
    width: 1200,
    height: 1200,
    dataUrl: svgToDataUrl(sampleCoffeeSvg),
    badgeLabel: 'Lutsinar PNG',
  },
];
