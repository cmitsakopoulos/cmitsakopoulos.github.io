---
repo: "Mai-An-Lab"
tag: "v.1.1.0"
name: "Stable and Based"
date: "2026-05-28T15:22:42Z"
prerelease: false
source: "https://github.com/cmitsakopoulos/Mai-An-Lab/releases/tag/v.1.1.0"
---

- Instant Startup Times: Commented out high-overhead regressor dependencies, significantly improving initial application loading speeds.
- Similar tracks and Moods: Significant improvements to clustering performance / similarity tracking by means of unsupervised analysis (PCA) + covariance analysis (Pearson's) to eliminate features that prevent correct separation of acoustic profiles.
- Hardened Queue Resilience: Added lock-guards to the playback engine, ensuring total stability during rapid skips and state switches. Also write to file for queue persistence.
- Concise Jarvis Assistant: Refactored Jarvis's speech templates and bubble text to be direct and punchy, while preserving his signature tone.
- Regressor for song recommendations: Currently deprecated, but I packaged the dead code in there to bloat your device :) You welcome!
- Redesigned Settings: Simplified the permissions tab by replacing redundant buttons with a clear, native configuration guide. Improved the Advanced and Customisation tabs.
- Improved Playback UI: New buttons, new colours, better sync, better queue look. If you are using a queue mode, you will know it.
