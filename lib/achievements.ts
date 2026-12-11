import type { Ionicons } from '@expo/vector-icons';

export type Stats = {
  donations: number;
  answered: number;
  drives: number;
  hosted: number;
};

type Badge = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  earned: (s: Stats) => boolean;
};

// Earned in order of the list; labels live under home.badges.<key>.
export const badges: Badge[] = [
  { key: 'firstDrop', icon: 'water', earned: (s) => s.donations >= 1 },
  { key: 'answered', icon: 'heart', earned: (s) => s.answered >= 1 },
  { key: 'regular', icon: 'repeat', earned: (s) => s.donations >= 3 },
  { key: 'silver', icon: 'medal-outline', earned: (s) => s.donations >= 5 },
  { key: 'drive', icon: 'people', earned: (s) => s.drives >= 1 },
  { key: 'organiser', icon: 'megaphone', earned: (s) => s.hosted >= 1 },
  { key: 'gold', icon: 'medal', earned: (s) => s.donations >= 10 },
  { key: 'platinum', icon: 'trophy', earned: (s) => s.donations >= 25 },
];

// Credit totals that change the donor level; the level is the highest reached.
export const levels = [
  { key: 'new', at: 0 },
  { key: 'bronze', at: 100 },
  { key: 'silver', at: 500 },
  { key: 'gold', at: 1000 },
  { key: 'platinum', at: 2500 },
] as const;

export function level(credits: number) {
  const index = levels.filter((l) => credits >= l.at).length - 1;
  return {
    current: levels[index],
    next: levels[index + 1] as (typeof levels)[number] | undefined,
  };
}

// "One donation can help up to three patients."
export const LIVES_PER_DONATION = 3;
