---
title: Porting Python to Dart, bit for bit
project: mai-an
order: 3
source: Mai-An-Lab/mai_an_flutter/README.md, docs/PORT_MAP.md
---
Versions 1–2 were a Python app built with Flet. The Dart rewrite had to open the same `library.db`, config and backup bundles and give **the same answers**: search ranking, file names, acoustic coordinates, stations.

"The same" turned out to be strict. Matching search meant porting Python's `re`, `json.dumps` and `difflib` behaviour, and generating Unicode normalisation and case-folding tables from CPython itself. Matching the acoustic map meant reproducing **numpy's float32 summation order** and **scikit-learn's SVD sign convention**, because a single flipped sign mirrors the whole PCA map.

Golden tests run the original Python app on a real library and compare its outputs with the Dart port's. That is how a rewrite of this size could ship without silently changing anyone's playlists.
