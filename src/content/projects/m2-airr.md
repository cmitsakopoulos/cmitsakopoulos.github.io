---
title: AIRR biomarker-discovery pipeline
tagline: A two-phase framework for immune-repertoire analytics in autoimmune disease.
tier: flagship
order: 2
period: "2026"
context: M2 thesis · i3 Laboratory (INSERM UMRS 959 / Sorbonne Université)
categories: [Bioinformatics / AIRR, HPC & Workflows, Machine Learning]
skills: [Immune repertoire analysis, Python, Reproducible workflows, HPC & parallel computing, Statistical modelling, Machine & deep learning, Software design & testing]
highlights:
  - { text: "Phase I: four-layer OOP framework, Snakemake with per-rule Conda isolation, CLR transforms, nested stability selection and an autoencoder.", lens: both }
  - { text: "Diagnosed why Phase I hit a wall (p ≫ n compositional collinearity) using permutation tests, and redesigned the analysis around that diagnosis.", lens: research }
  - { text: "Phase II: stateless, checkpointed work units on SLURM that scale to large pairwise comparisons.", lens: engineering }
  - { text: "A visitor-pattern reporting engine turns every analysis into a self-describing interactive HTML report.", lens: engineering }
image: { src: /assets/m2/matrix.svg, alt: "Abstract illustration of a pairwise matrix computed in chunks, upper triangle only. Random values, not thesis data." }
customPage: true
source: plan v1 §2A allowed public facts (no public repository)
---
Adaptive immune receptor repertoires (AIRR) record which T-cell receptors a person carries. In Type 1 Diabetes, the hope is that some of those receptors mark the autoimmune process. Finding them means comparing very large, very sparse repertoires without being misled by noise.

My M2 thesis at the i3 Laboratory built the software for that comparison in two phases. Phase I was a predictive framework. When it stalled, I tested *why* before trying to fix it, and Phase II was redesigned around that diagnosis. The engineering was built to be rerun: every step on the cluster can resume from a checkpoint, and every figure records exactly how it was made.
