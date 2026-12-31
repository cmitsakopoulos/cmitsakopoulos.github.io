// Real screenshots of the Companion, owned by the site (the app's site file still carries the older demo shots).
// Shown in the docs gallery and, four of them, on the project page.
export type Shot = { id: string; title: string; alt: string };

export const SHOTS: Shot[] = [
  { id: 'home', title: 'Home', alt: 'The Companion home page: recently played and recently added music, with the phone connected over Wi-Fi' },
  { id: 'search', title: 'Search', alt: 'The Search page before a search: new releases from artists in the library' },
  { id: 'library', title: 'Library', alt: 'The library’s albums, newest first, with tabs for artists, tracks, genres and playlists' },
  { id: 'lib-genres', title: 'Library by genre', alt: 'The library by genre, each with covers of its albums' },
  { id: 'hub', title: 'Hub', alt: 'The Companion hub: everything is in sync, a map of the household with the phone on Wi-Fi, and the phone’s battery, storage and app version' },
  { id: 'tools', title: 'Metadata', alt: 'The metadata page: missing details filled in for 1,271 songs, an album list, and the editor with cover art' },
  { id: 'review', title: 'To review', alt: 'Tags that differ between the files and the library, answered one kind at a time: years, artists, albums, titles' },
  { id: 'sound', title: 'Sound', alt: 'The Companion sound page: a 10-band equaliser curve that applies live on the phone' },
  { id: 'settings', title: 'Devices & Sync', alt: 'Devices & Sync in Settings: the phone and the home computer in sync, and what music this computer keeps' },
];

export const shotSrc = (id: string) => `/img/mai-an/${id}.jpg`;
export const SHOT_SIZE = { width: 2000, height: 1285 };
