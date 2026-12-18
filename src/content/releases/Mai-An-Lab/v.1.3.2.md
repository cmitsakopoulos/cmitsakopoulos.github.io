---
repo: "Mai-An-Lab"
tag: "v.1.3.2"
name: "v.1.3.2: HIghly Stable"
date: "2026-08-11T13:14:40Z"
prerelease: false
source: "https://github.com/cmitsakopoulos/Mai-An-Lab/releases/tag/v.1.3.2"
---

### v1.3.2 Release Notes

##### Performance & Engine Debloating
* **Lightweight Fuzzy Search Engine**: Retired the WordPiece Vector Space Model (VSM) and 30,522-token BERT vocabulary in favour of Levenshtein distance matching. Reduces app size, startup memory overhead.
* **Infinite Scroll Optimization**: Improved lazy-loading and viewport rendering performance across all library views for large music collections; additional fix over previous infinite scroll implementation.

##### UI & Modal Lifecycle Fixes
* **Recent Searches Bottom Sheet**: Migrated the search history sheet to the standard modal dialog stack. Fixed a critical bug where dismissing the sheet prevented it from reopening, and added explicit scrolling to fix mobile clipping on Android.
* **Track Context Menu & Deletion**: Added a direct "Delete Track" option to track long-press menus with deferred dialog scheduling to prevent dropped confirmation modals. However, I added this in favour of the original metadata edit; *it's easier for me to code a metadata registry in the liteSQL of the app -- rather than edit the actual file metadata*. 
* **Jarvis Chat Surface Polish**: Removed internal diagnostic routing badges and debug timing banners, introducing dynamic bubble sizing and cleaner option buttons.

##### Settings Improvements
* **Typo-Tolerant Settings Search**: Upgraded Settings search with whole-word tokenization and weighted cosine similarity, allowing seamless typo resolution (ex. matching "haptik" to Haptic Feedback).
* **Decluttered Interface**: Removed diagnostic badge overlays from the search header for a cleaner, production-ready settings layout.
