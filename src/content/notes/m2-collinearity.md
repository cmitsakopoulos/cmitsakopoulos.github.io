---
title: "When the model is not the problem: p ≫ n and changing the question"
project: m2-airr
order: 1
source: plan v1 §2A (allowed public facts)
---
Phase I treated each repertoire as a composition: clonotype or feature frequencies that sum to one. After a centred log-ratio (CLR) transform, a nested stability-selection procedure (`MLAnalyzer`) and a bottlenecked autoencoder (`DLAnalyzer`) searched for features that separate the compartments.

The results were unstable in a way more tuning would not fix. Permutation testing, which reruns the whole selection on label-shuffled data, showed that the selected features were no more consistent than chance. The cause was structural: far more features than samples (p ≫ n), and compositional data in which every feature is tied to every other through the closure constraint. No estimator can recover a signal that the design itself makes unidentifiable.

So Phase II changed the question rather than the model: it moved from predicting a label to a statistical test that the data could actually support.

The lesson I took: before optimising a model, test whether the data can answer the question at all.
