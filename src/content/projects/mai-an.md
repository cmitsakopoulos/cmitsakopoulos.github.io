---
title: Mai An
tagline: Your music on all your devices, with no account and no subscription. A cross-platform player and library sync system, maintained as a long-term engineering project.
tier: flagship
order: 1
repo: Mai-An-Lab
period: May 2026 – present
context: Personal open-source project · GPL-3.0
categories: [Software Engineering, Data Visualisation, Machine Learning]
skills: [Dart / Flutter, Kotlin & Swift, Rust, C# / .NET, Databases, Distributed systems, Signal processing, Unsupervised learning, Software design & testing, Applied AI, Python]
highlights:
  - { text: "Android app, Mac Companion and home server share one catalogue, merged field by field with newest-wins and per-field history.", lens: engineering }
  - { text: "Devices find each other with no setup: a UDP beacon, a USB link over Android Open Accessory, then a single iroh transport for every path.", lens: engineering }
  - { text: "Every track is analysed on the device (FFT, mel and chroma features, tempo, key) and placed on a PCA map of how the library sounds.", lens: research }
  - { text: "Missing song details are matched across independent catalogues by title, artist, length, album and ISRC, and filled in only where they agree.", lens: engineering }
  - { text: "Auto-play walks outward from an anchor track inside its genre umbrella; an earlier Python version used Louvain communities and PageRank-style walks.", lens: research }
  - { text: "Ported from Python to Dart bit for bit, down to numpy's float32 summation order, with golden tests against the original.", lens: engineering }
collaborators: ["Raul Duran de Alba (iOS integration, CI)"]
image: { src: /img/mai-an/home.jpg, alt: "Mai An Companion: the home page, with the phone connected" }
status: v5.2.2 · 5.3 in testing, iOS preview
customPage: true
source: _context/PROJECT_MANIFEST.json (Mai-An-Lab)
---
