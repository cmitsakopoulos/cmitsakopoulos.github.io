// The project page's own words on what Mai An does and how to start; the app's README has the long form.
type Link = { label: string; href: string };

/** The version the drawings and texts show. What is new in it is marked until it is released. */
export const NEXT = '5.3';

export const FEATURES: { name: string; text: string; next?: boolean; see?: Link }[] = [
  { name: 'It knows how your music sounds', text: 'Tempo, key, energy and timbre are measured from each file, on your own devices. Auto-Play and stations use them to go on with something similar from your collection.', see: { label: 'Watch it listen', href: '#see-listen' } },
  { name: 'A road with side roads', next: true, text: 'The Roadmap shows what is coming, and up to two other ways to go, such as a neighbouring genre or something calmer. Look first, then take it. The playing song always finishes, and your own queue is one tap away.', see: { label: 'Take a turn', href: '#see-road' } },
  { name: 'Playlists', text: 'Made by hand, by rules, or by following the sound from one song. M3U files go in and out.' },
  { name: 'Sound', text: 'A 10-band equaliser, and Punch, an experimental effect that makes drums hit harder. Save your own presets for the equaliser.' },
  { name: 'Tidy details', next: true, text: 'Timed lyrics, and one editor for songs, albums and artists. If you agree to it, missing years, genres and covers are looked up. A gap is filled only when independent sources agree, what a song already says stays, and everything found can be undone.' },
  { name: 'Friends', next: true, text: 'Message friends, share playlists and see what they are playing. Audio files are never shared: everyone listens to their own copy.', see: { label: 'Listen along', href: '#see-friends' } },
  { name: 'Jarvis', text: 'An optional assistant for your library, with your own Google Gemini key or a local model through Ollama or LM Studio.' },
  { name: 'Soulseek', text: 'An optional client to search, download and share. It connects only through a VPN, is offline by default, and always shows when it is online.', see: { label: 'See a search', href: '#see-search' } },
];

export const START: { name: string; needs: string; steps: string[]; command?: string; more: Link }[] = [
  {
    name: 'Phone', needs: 'Android 7.0 or later, 64-bit ARM',
    steps: ['Download the APK from the latest release and open it on the phone.', 'A short set-up finds your music and does the rest.', 'It isn’t on Google Play, which doesn’t allow the file access it needs.'],
    more: { label: 'Latest release', href: 'https://github.com/cmitsakopoulos/Mai-An-Lab/releases/latest' },
  },
  {
    name: 'Companion', needs: 'Mac with Apple silicon, macOS 11 or later · Linux with systemd, x86-64 or arm64',
    steps: ['Run the command below. It checks the download, then installs.', 'Type the PIN it shows into the phone, once.'],
    command: 'curl -fsSL https://raw.githubusercontent.com/cmitsakopoulos/Mai-An-Lab/master/mai_an_mac/install.sh | bash',
    more: { label: 'Companion guide', href: '/projects/mai-an/docs/companion/' },
  },
  {
    name: 'Server', needs: 'Any computer that runs the Companion and stays on',
    steps: ['Install the Companion on it. On Linux it is a server straight away; on a Mac, choose it under Settings → This computer is.', 'Pair it with its PIN, like any computer.', 'From 5.3, the phone finds a new server by itself and asks what it should keep, and a Linux computer with a screen can be a player too.'],
    more: { label: 'What a server does', href: '#see-server' },
  },
];
