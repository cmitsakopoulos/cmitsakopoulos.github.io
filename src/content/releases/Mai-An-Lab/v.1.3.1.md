---
repo: "Mai-An-Lab"
tag: "v.1.3.1"
name: "v.1.3.1: Necessary Fixes"
date: "2026-07-05T21:19:48Z"
prerelease: false
source: "https://github.com/cmitsakopoulos/Mai-An-Lab/releases/tag/v.1.3.1"
---

### Release Notes — Mai-An Lab v1.3.1

**Mai-An Lab v1.3.1**: interactive metadata enrichment tooling, standardized genre processing, improved network pane UI look, acoustic graph traversal optimizations, as well as, importantly, a _critical_ **Qobuz API fix**.

* **Metadata Enrichment Wizard**: Added an interactive UI wizard to resolve missing artist, album, and genre metadata via MusicBrainz.
* **Genre Normalization**: Implemented robust genre tag sanitization across database queries and NPMI similarity models.
* **Similarity Walk Engine**: Tuned acoustic graph traversal and entropy scoring for smoother playback transitions, validated with new offline library probing tools (`walk_probe.py`).
* **API & System Stability**: Refined Qobuz client authentication, search error handling, and general database query performance.
