/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'English Pocket',
  storagePrefix: 'english-pocket',
  databaseName: 'english-pocket.db',
  accent: {
    light: '#2563EB',
    lightSoft: '#DBEAFE',
    dark: '#93C5FD',
    darkSoft: '#172A4D',
  },
} as const;
