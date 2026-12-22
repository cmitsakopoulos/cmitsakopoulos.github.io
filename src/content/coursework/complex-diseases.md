---
title: Linkage and association analysis of monogenic and complex diseases
module: Complex Diseases
programme: M1
year: 2024–25
team: [Christos Mitsakopoulos (rheumatoid arthritis), Raul Duran de Alba (Clouston's syndrome)]
outcome: "Contrasted parametric Mendelian linkage against family-based TDT and population GWAS on distinct disease architectures, delivered as a reproducible R Markdown report."
methods: [LOD-score linkage, Sib-pair analysis, Transmission disequilibrium test (TDT), GWAS (PLINK), R Markdown]
skills: [Genomics & statistical genetics, R, Scientific writing]
repo: Complex_Diseases_Proj.
visibility: public
report: https://github.com/cmitsakopoulos/Complex_Diseases_Proj./blob/main/Miaul.pdf
breakdown:
  design: "Pairs two contrasting study designs in one reproducible R Markdown report: parametric LOD-score linkage for Clouston's syndrome (monogenic Mendelian disorder, high penetrance) versus sib-pair linkage, family-based transmission disequilibrium testing (TDT), and population-scale PLINK GWAS for rheumatoid arthritis (polygenic multifactorial disease)."
  figure:
    src: /assets/coursework/complex-diseases-matrix.svg
    alt: Side-by-side comparison of statistical genetics methods for monogenic Clouston syndrome versus complex rheumatoid arthritis
  metrics:
    - { label: "Monogenic", value: "LOD linkage" }
    - { label: "Complex", value: "TDT + GWAS" }
    - { label: "Tooling", value: "PLINK & R" }
    - { label: "Lead (RA)", value: "Christos" }
  takeaway: "Demonstrates why statistical-genetics methods cannot be applied interchangeably: linkage excels when penetrance is high and pedigrees segregate cleanly, while multifactorial traits require association tests powered for modest effect sizes."
source: Complex_Diseases_Proj./README.md, Miaul.pdf (module name confirmed by Christos)
---

Applies parametric linkage to Clouston's syndrome (monogenic) and trio-based plus genome-wide SNP association to rheumatoid arthritis (multifactorial), matching statistical-genetics methods to inheritance model.