import { Platform } from 'react-native';

export const color = {
  night: '#11131a',
  panel: '#1a1e29',
  raised: '#232838',
  line: '#323a4f',
  text: '#ece9e0',
  muted: '#9aa1b2',
  gold: '#e6b54a',
  danger: '#ff8b80',
  good: '#5fd38a',
};

export const serif = Platform.select({ web: 'Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif', ios: 'Palatino', default: 'serif' });

// Standard WoW colors, lightened where needed to read on a dark background.
export const qualityColor: Record<string, string> = {
  POOR: '#9d9d9d',
  COMMON: '#ffffff',
  UNCOMMON: '#1eff00',
  RARE: '#4aa3ff',
  EPIC: '#c274ff',
  LEGENDARY: '#ff8000',
};

export const classColor: Record<string, string> = {
  Druid: '#ff7c0a',
  Hunter: '#aad372',
  Mage: '#3fc7eb',
  Paladin: '#f48cba',
  Priest: '#ffffff',
  Rogue: '#fff468',
  Shaman: '#3d8bff',
  Warlock: '#9b9cff',
  Warrior: '#c69b6d',
};
