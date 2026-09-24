import { EtsyPreset } from '../types/mockup';

/**
 * Official Etsy Listing Image Guidelines (Garis Panduan Imej Etsy)
 * Reference: Etsy Seller Handbook - Listing Image Requirements
 * 1. Rekomendasi saiz: 2000px pada sisi terpendek (minimum) sehingga 3000px.
 * 2. Nisbah aspek optimum: 4:3 (cth: 2700 x 2025 px) untuk listing photo pertama (Hero Image).
 * 3. Format fail: JPG atau PNG (saiz maksimum 20MB). JPG adalah disyorkan untuk loading laju.
 * 4. Resolusi disyorkan: 72 - 300 DPI, berkualiti tinggi supaya fungsi Zoom Etsy tidak kabur.
 * 5. Zon Selamat (Thumbnail Safe Zone): Etsy akan memotong thumbnail carian kepada nisbah tengah / 1:1 atau 4:3 bergantung pada peranti pembeli.
 */

export const ETSY_PRESETS: EtsyPreset[] = [
  {
    id: 'etsy-4-3-optimal',
    name: 'Etsy Standard 4:3 (Disyorkan)',
    ratio: '4:3',
    width: 2700,
    height: 2025,
    recommendedRole: 'Foto Utama (Hero Listing Photo)',
    description: 'Format standard rasmi Etsy. Nisbah 4:3 memaparkan produk penuh tanpa dipotong di desktop & aplikasi Etsy.',
    isDefault: true,
  },
  {
    id: 'etsy-1-1-square',
    name: 'Etsy Segi Empat 1:1 (Square)',
    ratio: '1:1',
    width: 2000,
    height: 2000,
    recommendedRole: 'Gambar Variasi & Close-up',
    description: 'Sangat sesuai untuk paparan grid carian Etsy dan media sosial (Instagram/Pinterest).',
  },
  {
    id: 'etsy-5-4-classic',
    name: 'Etsy Klasik 5:4',
    ratio: '5:4',
    width: 2500,
    height: 2000,
    recommendedRole: 'Galeri Produk Tambahan',
    description: 'Nisbah proporsional klasik dengan lebar 2500px yang melepasi had minimum 2000px Etsy.',
  },
  {
    id: 'etsy-3-2-photo',
    name: 'Etsy Fotografi 3:2',
    ratio: '3:2',
    width: 3000,
    height: 2000,
    recommendedRole: 'Lifestyle Mockup Lebar',
    description: 'Nisbah kamera DSLR 3:2 dengan resolusi ultra tajam 3000 x 2000 piksel.',
  },
  {
    id: 'etsy-4-3-fast',
    name: 'Etsy Ringan 4:3 (2000 x 1500)',
    ratio: '4:3',
    width: 2000,
    height: 1500,
    recommendedRole: 'Listing Standard Pantas',
    description: 'Memenuhi had minimum 2000px dengan saiz fail lebih kecil untuk muat naik pantas.',
  },
];

export interface EtsyGuidelinePoint {
  title: string;
  summary: string;
  detail: string;
  badge: string;
}

export const ETSY_GUIDELINES: EtsyGuidelinePoint[] = [
  {
    title: 'Resolusi Minimum 2000px Sisi Terpendek',
    summary: 'Wajib melepasi 2000px untuk mengaktifkan fungsi Etsy Zoom pembeli.',
    detail: 'Etsy menasihatkan penjual menggunakan imej dengan sisi terpendek sekurang-kurangnya 2000px. Ini memastikan pembeli boleh zoom masuk melihat perincian seni atau tekstur produk tanpa menjadi kabur atau pecah.',
    badge: 'Kualiti Tajam',
  },
  {
    title: 'Nisbah Aspek 4:3 untuk Gambar Utama',
    summary: 'Mengelakkan produk terpotong di halaman carian Etsy.',
    detail: 'Etsy menetapkan nisbah 4:3 (cth: 2700 × 2025 px) sebagai piawaian optimum. Jika anda menggunakan saiz lain, Etsy mungkin memotong bahagian tepi atau atas-bawah pada halaman hasil carian.',
    badge: 'Standard Etsy',
  },
  {
    title: 'Zon Selamat Tengah (Thumbnail Safe Zone)',
    summary: 'Pastikan fokus utama produk berada di kawasan tengah 80%.',
    detail: 'Pada aplikasi mudah alih Etsy dan paparan carian grid kecil, Etsy memotong imej ke bentuk segi empat sama (1:1). Pastikan karya anda berada di zon tengah selamat supaya tidak hilang di pandangan pertama pembeli.',
    badge: 'Penukaran Jualan',
  },
  {
    title: 'Format Fail JPG (Kualiti 90-95%)',
    summary: 'Saiz di bawah 20MB dengan keseimbangan warna sRGB.',
    detail: 'Etsy menyokong JPG, PNG, atau GIF. Format JPG dengan mampatan berkualiti tinggi (92-95%) disyorkan kerana saiz fail yang padat, memuat dengan pantas bagi pembeli di telefon bimbit, dan mengekalkan profil warna sRGB yang tepat.',
    badge: 'Piawaian Web',
  },
  {
    title: 'Kekalkan Gambar Asal Pembeli',
    summary: 'Hanya ubah skala dan putaran secara tidak merosakkan.',
    detail: 'Pembeli Etsy mahu melihat rupa sebenar produk yang mereka beli. Jangan ubah palet warna, tipografi, atau herotkan (distort) gambar seni asal melainkan menskalakan dan memutarkannya mengikut penempatan produk.',
    badge: 'Keaslian Terjamin',
  },
];
