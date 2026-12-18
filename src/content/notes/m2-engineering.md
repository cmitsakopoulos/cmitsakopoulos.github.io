---
title: "Engineering it to be rerun: layers, scale and traceable figures"
project: m2-airr
order: 2
source: plan v1 §2A (allowed public facts); merges the former framework, HPC and visitor notes
---
- **Four layers, one direction of dependency.** Domain objects, translation from raw exports, analysis and presentation. No layer reaches upwards, so a new input format or figure never touches the statistics. Clonotypes are frozen dataclasses, and external tools (alignment, logos) are injected so tests can swap them out.
- **Reproducible on the cluster.** Snakemake with one Conda environment per rule; stateless, checkpointed work units on SLURM that can be retried or resumed.
- **Scaling pairwise distances.** Distance matrices grow quadratically, so the engine switches from dense to sparse storage on large repertoires and computes only the upper triangle in balanced chunks.
- **Analysis kept apart from presentation.** Analyses produce a tree of plain data; visitors walk it to render interactive HTML reports. Every figure is saved with a manifest of the parameters, inputs and code version that made it.
