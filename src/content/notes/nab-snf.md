---
title: Fusing sequence and biophysics before clustering
project: nab-clusterer
order: 1
source: Pasteur_Internship/README.md
---
Antibody loops can be compared in two very different ways. **BLOSUM45 alignment scores** capture evolutionary substitutability. **Composition-Transition-Distribution (CTD) descriptors** capture physicochemical character: how hydrophobicity, charge and polarity are distributed along the loop. Either alone misses half the picture, and concatenating them lets one scale dominate.

Similarity Network Fusion builds one similarity network per view and iteratively diffuses each through the others until they agree. The fused network keeps relationships supported by both views and damps those supported by only one.

Density-based HDBSCAN then finds clusters of uneven size without forcing every antibody into one, which matters when many records are noisy or incomplete. Spectral clustering on the fused affinity is offered as a comparison. Both expose their hyperparameters in the GUI, so the biologist running it controls the trade-off between cluster size and noise.
