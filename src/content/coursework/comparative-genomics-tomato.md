---
title: Gene duplication, selection pressure & TE enrichment in tomato
module: Comparative Genomics
programme: M2
year: 2025–26
entryType: lab
team: [Christos Mitsakopoulos (group project)]
gradeOf: project
grade: 15/20
outcome: "Consolidated ad-hoc analyses into dual-mode pipelines comparing pure MCScanX classification against a hybrid rank-distance classifier (WGD > tandem > proximal > dispersed), plus strand-aware 2 kb / 5 kb TE enrichment and GO clustering."
methods: ["DIAMOND / BLASTP", "MCScanX (collinearity & gene_type)", "Ka/Ks ratio profiling", "Ensembl GO enrichment (Fisher's exact test, Jaccard MDS)", "Strand-aware TE proximity (log2 FC)", "Python / Bash"]
skills: [Genomics & statistical genetics, Statistical modelling, Reproducible workflows, Python]
repo: LOG_FILE
visibility: private
breakdown:
  design: "Refactored fragmented group scripts into three reproducible entry points (`4.classify_duplicated_genes.py`, `6.transposable_elements.py`, `7.GO_analysis.py`) supporting both pure `MCScanX` (`.gene_type`) and a hybrid priority classifier (`WGD > Tandem (Δ=1) > Proximal (Δ=2–10) > Dispersed`). Kept version decimals during ID joining and deduplicated gene pairs with sorted tuples."
  figure:
    src: /assets/coursework/tomato-pipeline.svg
    alt: Dual-mode Solanum lycopersicum duplication classification pipeline feeding Ka/Ks, GO enrichment, and strand-aware TE analysis
  metrics:
    - { label: "Genome", value: "SL3 (tomato)" }
    - { label: "E-value", value: "≤ 1e−10" }
    - { label: "TE windows", value: "2 kb / 5 kb" }
    - { label: "GO stats", value: "Fisher + MDS" }
  takeaway: "Replaced an inaccurate ORF-translation idea for transposable elements (frameshift-prone) with strand-aware flanking proximity enrichment (`log2 FC` vs genome background), while consolidating pure and hybrid duplication classifiers behind one reproducible interface so biological conclusions could be sensitivity-checked directly."
source: LOG_FILE/Log_file.tex (module Comparative Genomics, supervised by Dr Carene Rizzon); project grade confirmed by Christos (2026-12-22)
---

Classifies *Solanum lycopersicum* (SL3) duplicate gene pairs into WGD, tandem, proximal, and dispersed modes, linking duplication class to Ka/Ks selection regimes, enriched GO terms, and flanking transposable-element families.