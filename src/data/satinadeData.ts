export const SATINADE_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_135004_ea641fdd-5fce-4f49-b21e-971e0612822f.png&w=1744&q=85';

export const SATINADE_SHEET_WIDTH = 1744;
export const SATINADE_SHEET_HEIGHT = 2336;

export const SATINADE_COL_BOXES: readonly [number, number][] = [
  [0, 576],
  [588, 1159],
  [1169, 1743],
];

export const SATINADE_ROW_BOXES: readonly [number, number][] = [
  [0, 767],
  [778, 1536],
  [1546, 2335],
];

export interface SatinadePrint {
  id: number;
  title: string;
  artist: string;
  year: number;
  price: number;
  description: string;
  href?: string;
}

const DESCRIPTION_SUFFIX =
  ', painted in soft candlelit Victorian tones. Printed on archival paper with a soft matte finish.';

export const SATINADE_PRINTS: readonly SatinadePrint[] = [
  {
    id: 0,
    title: 'Lantern Ghost',
    artist: 'Edmund Greyle',
    year: 2024,
    price: 60,
    description: `A little sheet ghost in a lace collar carrying a lantern${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 1,
    title: 'Lady in Lilac',
    artist: 'Agatha Thorne',
    year: 2024,
    price: 65,
    description: `A gentle ghost lady in a high-necked Victorian gown${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 2,
    title: 'The Swing',
    artist: 'Percy Wick',
    year: 2023,
    price: 55,
    description: `A sheet ghost on a garden swing among the roses${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 3,
    title: 'Mirror Guest',
    artist: 'Hester Vane',
    year: 2024,
    price: 60,
    description: `A shy ghost peeking out of a gilded oval mirror${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 4,
    title: 'Night Tea',
    artist: 'Ottoline Marsh',
    year: 2023,
    price: 55,
    description: `A ghost taking tea by candlelight${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 5,
    title: 'The Stairs',
    artist: 'Silas Gloam',
    year: 2024,
    price: 60,
    description: `Lantern-lit stairs with a tiny ghost at the top${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 6,
    title: 'Moon Visitor',
    artist: 'Beatrix Hollow',
    year: 2022,
    price: 55,
    description: `A ghost visitor resting by a moonlit window${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 7,
    title: 'Candle Hour',
    artist: 'Ambrose Pell',
    year: 2024,
    price: 60,
    description: `A candle-lit hallway and a small ghost holding a candle${DESCRIPTION_SUFFIX}`,
  },
  {
    id: 8,
    title: 'Last Waltz',
    artist: 'Clementine Ash',
    year: 2023,
    price: 65,
    description: `Two ghosts waltzing beneath a chandelier${DESCRIPTION_SUFFIX}`,
  },
];

export const SATINADE_PAPER_OPTIONS = [
  'Art Paper',
  'Fine Art Paper',
  'Recycled Paper',
] as const;

export const SATINADE_SIZE_OPTIONS = [
  '11.7 × 16.5" (A3)',
  '16.5 × 23.4" (A2)',
  '23.4 × 33.1" (A1)',
  '33.1 × 46.8" (A0)',
] as const;

export const SATINADE_SIGNATURE_OPTIONS = [
  'Unsigned',
  'Signed and Numbered',
] as const;

export const SATINADE_FRAME_OPTIONS = [
  { id: 'Unframed', label: 'Unframed', kind: 'none' },
  { id: 'Classic Frame', label: 'Classic Frame', kind: 'oak' },
  { id: 'Framed Canvas', label: 'Framed Canvas', kind: 'lacquer' },
] as const;

export const SATINADE_ACCORDIONS = [
  {
    id: 'paper',
    title: 'Paper & Sizes',
    body: 'Art Paper is a smooth 200 gsm matte stock. Fine Art Paper is a 310 gsm cotton rag with a soft texture. Recycled Paper is 100% post-consumer fibre.',
  },
  {
    id: 'delivery',
    title: 'Delivery Info',
    body: 'Prints are made to order and ship rolled in a tube within 3–5 working days. Framed pieces ship flat within 7–10 working days.',
  },
  {
    id: 'returns',
    title: 'Returns Policy',
    body: 'Unframed prints can be returned within 30 days in their original tube. Signed editions are final sale.',
  },
] as const;
