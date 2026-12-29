// The project page's own words on what Mai An does and how to start; the app's README has the long form.
type Link = { label: string; href: string };

/** The version in testing, for the release history. */
export const NEXT = { version: '5.3', text: 'Side roads on the Roadmap, friends, missing details that fill themselves in, and a server you set up from the phone.' };

/** What the drawings above it don't show. */
export const FEATURES = [
  { name: 'Playlists', text: 'Made by hand, by rules, or by following the sound from one song. M3U files go in and out.' },
  { name: 'Sound', text: 'A 10-band equaliser with your own presets, and Punch, an experimental effect that makes drums hit harder.' },
  { name: 'Details', text: 'One editor for songs, albums and artists. If you agree, gaps are looked up, filled only when sources agree, and easy to undo.' },
  { name: 'Jarvis', text: 'An optional assistant for your library, with your own Google Gemini key or a local model through Ollama or LM Studio.' },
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
    steps: ['Install the Companion on it. A Linux machine without a screen is a server straight away; elsewhere, choose it under Settings → This computer is.', 'The phone finds it nearby. Type its PIN and choose what it keeps.'],
    more: { label: 'What a server does', href: '#see-server' },
  },
];
