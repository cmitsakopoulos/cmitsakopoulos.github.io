// Real screenshots of the Companion, owned by the site (the app's site file still carries the older demo shots).
// Shown in the docs gallery and, four of them, on the project page.
export type Shot = { id: string; title: string; alt: string };

export const SHOTS: Shot[] = [
  { id: 'home', title: 'Home', alt: 'The Companion home page: new releases from followed artists, playlists and recently added songs, with the phone connected over the internet' },
  { id: 'hub', title: 'Hub: connections', alt: 'The Companion hub: a graph of the household, with the phone linked directly at 87 ms, and the phone’s battery, storage and app version' },
  { id: 'hub-music', title: 'Hub: music', alt: 'The hub’s Music view: the phone and the computer share 409 songs, and 829 are only on the phone' },
  { id: 'library', title: 'Library', alt: 'The Companion library overview: tracks, genres, albums, artists and playlists, with song counts on the phone and the computer' },
  { id: 'lib-genres', title: 'Library by genre', alt: 'The library by genre, with track counts, total time and plays for each' },
  { id: 'tools', title: 'Metadata tools', alt: 'The Companion metadata tools: an album list with missing genres and years flagged, and a tag editor with cover art' },
  { id: 'tools-jarvis', title: 'Jarvis', alt: 'Jarvis, the music assistant: suggestions such as Play something chill and Library stats' },
  { id: 'sound', title: 'Sound', alt: 'The Companion sound page: a 10-band equaliser curve that applies live on the phone' },
  { id: 'settings', title: 'Settings', alt: 'The Companion settings: the library folders on the phone, this computer and a second phone, grouped by what each setting applies to' },
];

export const shotSrc = (id: string) => `/img/mai-an/${id}.jpg`;
export const SHOT_SIZE = { width: 2000, height: 1285 };
