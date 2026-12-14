export const WORKSHOP_LOOP_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052837_d9e45929-36e7-4080-b7ae-1d6e0b3612fc.mp4';

export const WORKSHOP_POSTER_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052643_7d69d62b-d00e-4d3d-b505-11c8a6880ff8.png&w=1920&q=85';

export const WORKSHOP_DIVE_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052900_326755b7-0208-470f-a280-cf6feb400b92.mp4';

export const WORKSHOP_RETURN_VIDEO_URL =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/84e0f229-61cf-4457-a722-5f6e53f55f9d.mp4';

export const CRT_PHOSPHOR_STILL_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052834_0c2266d6-ecd0-4214-9c0f-962ee0a75f91.png&w=1920&q=85';

export const POSTER_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052646_70e44779-a76d-4d71-8b3b-22a0ff0cc17d.png&w=2048&q=85';

export const PC_MODEL_URL =
  'https://cdn.jsdelivr.net/gh/MahumSamar/crt-dive-studio-model@v1/pc.glb';

export interface OfferPanelItem {
  number: string;
  word: string;
  copyLines: [string, string];
}

export const OFFER_PANELS: readonly OfferPanelItem[] = [
  {
    number: '01',
    word: '64K',
    copyLines: ['BUILDERS ALREADY SHIPPING', 'WORLDS ON OPEN CREATIVE RAILS.'],
  },
  {
    number: '02',
    word: 'OPEN',
    copyLines: ['EVERY TOOL IS FORKABLE.', 'TAKE IT APART, MAKE IT YOURS.'],
  },
  {
    number: '03',
    word: '1UP',
    copyLines: ['DROP A COIN, RUN ANY WORLD', 'THE COMMUNITY HAS BUILT.'],
  },
  {
    number: '04',
    word: 'CREW',
    copyLines: ['900+ MAKERS SWAPPING CODE,', 'SPRITES AND SOUND EVERY WEEK.'],
  },
];

export const MARQUEE_CREDITS_ITEMS: readonly string[] = [
  'BIT FOREST',
  'KERNEL KIDS',
  'NULL ISLAND',
  'RAM RIDERS',
  'SIGNAL LOST',
  'BYTE HARBOR',
  'SPRITE CLUB',
];

export interface PosterCardItem {
  id: string;
  title: string;
  crew: string;
  bgPos: string;
  description: string;
}

export const POSTER_CARDS: readonly PosterCardItem[] = [
  {
    id: 'ram-riders',
    title: 'RAM RIDERS',
    crew: 'Crew of 12',
    bgPos: '96.69% 3.51%',
    description:
      'High-speed cyber-arcade hover-bike world built with open shader pipelines and procedural neon cityscapes.',
  },
  {
    id: 'bit-forest',
    title: 'BIT FOREST',
    crew: 'Crew of 8',
    bgPos: '3.40% 3.51%',
    description:
      'Atmospheric pixel-art exploration world following a rusted automaton across sunlit cliffside ruins.',
  },
  {
    id: 'signal-lost',
    title: 'SIGNAL LOST',
    crew: 'Crew of 5',
    bgPos: '3.40% 94.03%',
    description:
      'Deep-trench submarine expedition crafted with real-time sonar visuals and spatial synth soundscapes.',
  },
  {
    id: 'null-island',
    title: 'NULL ISLAND',
    crew: 'Crew of 9',
    bgPos: '96.69% 94.03%',
    description:
      'Nocturnal coastal beacon sandbox built at coordinates 0°N 0°E by an open-web shader collective.',
  },
  {
    id: 'ram-riders-ii',
    title: 'RAM RIDERS II',
    crew: 'Crew of 15',
    bgPos: '96.69% 3.51%',
    description:
      'Multi-crew synthwave sequel introducing custom physics tracks and community-forked vehicle rigs.',
  },
  {
    id: 'bit-forest-roots',
    title: 'BIT FOREST: ROOTS',
    crew: 'Crew of 6',
    bgPos: '3.40% 3.51%',
    description:
      'Predecessor chapter exploring overgrown memory banks, chiptune audio stems, and 64K sprite tiles.',
  },
];
