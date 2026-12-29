export const THEME_STORAGE_KEY = 'hideout-theme';
export const DEFAULT_THEME_ID = 'midnight-sanctuary';

export const THEMES = [
  {
    id: 'midnight-sanctuary',
    name: 'Midnight Sanctuary',
    mode: 'dark',
    category: 'signature',
    description: 'Obsidian shadows, muted burgundy, warm ivory, and dusty rose.',
    themeColor: '#111315',
    swatches: ['#111315', '#202326', '#783D4B', '#C58C91', '#F0E9DF'],
  },
  {
    id: 'winter-love',
    name: 'Winter Love',
    mode: 'dark',
    category: 'romantic',
    ambient: 'hearts-and-snow',
    ambientLabel: 'Hearts & snow',
    description: 'A snowy midnight sky kissed with drifting rose hearts and frost ivory.',
    themeColor: '#120D14',
    swatches: ['#120D14', '#221822', '#B5455C', '#E5A9B8', '#B8CEDB'],
  },
  {
    id: 'soft-hearts',
    name: 'Soft Hearts',
    mode: 'light',
    category: 'romantic',
    ambient: 'hearts',
    ambientLabel: 'Floating hearts',
    description: 'Warm rose parchment with slow-floating hearts and a tender glow.',
    themeColor: '#FAF1F4',
    swatches: ['#FAF1F4', '#FFF9FA', '#B94E70', '#E29AAE', '#3E2730'],
  },
  {
    id: 'quiet-snow',
    name: 'Quiet Snow',
    mode: 'dark',
    category: 'romantic',
    ambient: 'snow',
    ambientLabel: 'Gentle snowfall',
    description: 'A calm blue-black winter night beneath a drift of soft snow.',
    themeColor: '#111A24',
    swatches: ['#111A24', '#1D2936', '#55748D', '#B7D6E8', '#ECF3F7'],
  },
  {
    id: 'rose-petals',
    name: 'Rose Petals',
    mode: 'light',
    category: 'romantic',
    ambient: 'petals',
    ambientLabel: 'Falling petals',
    description: 'Blush and ivory with drifting rose petals for a little romance.',
    themeColor: '#F8EFF0',
    swatches: ['#F8EFF0', '#FFF8F7', '#9E5362', '#D998A0', '#3C292D'],
  },
  {
    id: 'firefly-meadow',
    name: 'Firefly Meadow',
    mode: 'dark',
    category: 'romantic',
    ambient: 'fireflies',
    ambientLabel: 'Firefly glow',
    description: 'Deep evergreen twilight dotted with slow, warm firefly lights.',
    themeColor: '#101B17',
    swatches: ['#101B17', '#1D2B25', '#627B55', '#D6C777', '#E9E8D8'],
  },
  {
    id: 'aurora-dream',
    name: 'Aurora Dream',
    mode: 'dark',
    category: 'romantic',
    ambient: 'aurora',
    ambientLabel: 'Aurora waves',
    description: 'A midnight sky with quiet ribbons of teal, violet, and rose light.',
    themeColor: '#111322',
    swatches: ['#111322', '#1D2038', '#487F79', '#9F7BAE', '#E9E3F1'],
  },
  {
    id: 'wine-and-roses',
    name: 'Wine & Roses',
    mode: 'dark',
    category: 'romantic',
    description: 'Deep merlot velvet, crimson rose petals, and warm pearl highlights.',
    themeColor: '#170E12',
    swatches: ['#170E12', '#27171E', '#8F384C', '#D89AA4', '#F4ECEA'],
  },
  {
    id: 'stargazer-dusk',
    name: 'Stargazer Dusk',
    mode: 'dark',
    category: 'romantic',
    description: 'Midnight navy skies warmed by antique rose and champagne gold.',
    themeColor: '#0E111B',
    swatches: ['#0E111B', '#191F2E', '#9A5168', '#D4B48C', '#EFF0F4'],
  },
  {
    id: 'parisian-cafe',
    name: 'Parisian Cafe',
    mode: 'dark',
    category: 'romantic',
    description: 'Candlelit bistro espresso paired with burnt rose and soft peach gold.',
    themeColor: '#16110F',
    swatches: ['#16110F', '#251C19', '#9E524E', '#E0B496', '#F5ECE2'],
  },
  {
    id: 'slow-dance',
    name: 'Slow Dance',
    mode: 'dark',
    category: 'romantic',
    description: 'Smoked silk, soft garnet, mauve rose, and muted champagne glow.',
    themeColor: '#141013',
    swatches: ['#141013', '#231B21', '#8C4355', '#CFA0AE', '#F2EAE5'],
  },
  {
    id: 'blush-letters',
    name: 'Blush Letters',
    mode: 'light',
    category: 'romantic',
    description: 'Rose parchment stationery with vintage rose ink and walnut type.',
    themeColor: '#FAF1EF',
    swatches: ['#FAF1EF', '#FFF9F7', '#9A4354', '#B56B70', '#2B1D1E'],
  },
  {
    id: 'sunset-picnic',
    name: 'Sunset Picnic',
    mode: 'light',
    category: 'romantic',
    description: 'Apricot linen, terracotta rose, golden honey, and warm umber ink.',
    themeColor: '#FAF3EA',
    swatches: ['#FAF3EA', '#FFFBF5', '#A65242', '#A8763E', '#2A1F1A'],
  },
  {
    id: 'candlelight-velvet',
    name: 'Candlelight Velvet',
    mode: 'dark',
    category: 'signature',
    description: 'Warm espresso tones lit by terracotta amber and brushed gold.',
    themeColor: '#14100E',
    swatches: ['#14100E', '#221B18', '#9B563A', '#D4A97E', '#F2E8DC'],
  },
  {
    id: 'forest-cabin',
    name: 'Forest Cabin',
    mode: 'dark',
    category: 'signature',
    description: 'Deep pine moss paired with cedar rust and birch ivory.',
    themeColor: '#0E1311',
    swatches: ['#0E1311', '#1A2320', '#7D4E3D', '#8EAA96', '#EBE7DE'],
  },
  {
    id: 'harbor-fog',
    name: 'Harbor Fog',
    mode: 'dark',
    category: 'signature',
    description: 'Quiet coastal slate softened by muted wine and mist blue.',
    themeColor: '#0F1419',
    swatches: ['#0F1419', '#1B232B', '#7D4B5A', '#8FAEC4', '#EAECEF'],
  },
  {
    id: 'morning-linen',
    name: 'Morning Linen',
    mode: 'light',
    category: 'signature',
    description: 'Sun-warmed parchment paper with espresso ink and burgundy.',
    themeColor: '#F5F1EA',
    swatches: ['#F5F1EA', '#FCF9F4', '#783D4B', '#9E5D66', '#211D1A'],
  },
  {
    id: 'rosewater-paper',
    name: 'Rosewater Paper',
    mode: 'light',
    category: 'signature',
    description: 'Airy alabaster stationery accented with plum rose and eucalyptus.',
    themeColor: '#F6F2F0',
    swatches: ['#F6F2F0', '#FDFBFA', '#7D4150', '#A1646B', '#231E20'],
  },
];

export function getThemeById(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}

export function applyThemeToDocument(themeId) {
  const theme = getThemeById(themeId);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme.id);
    document.documentElement.style.colorScheme = theme.mode;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.themeColor);
    }
  }
  return theme;
}

export function readStoredThemeId() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return getThemeById(saved).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
}
