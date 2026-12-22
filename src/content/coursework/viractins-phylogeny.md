---
title: Profile-based discovery & phylogeny of viral actin-like proteins (Viractins)
module: Metagenomics and Multiomics for Microbiome Studies
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos, Salma Mbarki, Ammar Ali]
gradeOf: module
grade: 15.33/20
outcome: "Extended initial Lokiactin 1 BLASTP probing (Yasminevirus hit) with custom HMM screening across NCLDV MAGs, inferring a maximum-likelihood phylogeny under LG+R7 with 1,000 bootstrap replicates."
methods: ["BLASTP", "Anvi'o 7.1 (anvi-run-hmms)", "Custom HMM profiles", "MAFFT", "BMGE trimming", "IQ-TREE (LG+R7, 1,000 bootstraps)", "iTOL"]
skills: [Metagenomics & proteomics, Sequence analysis & phylogenetics]
repo: Metagenomics_Report_2
visibility: private
breakdown:
  design: "Followed an initial `BLASTP` hit against `NCBI Viruses` (Lokiactin 1 query → *Yasminevirus*) with a more sensitive profile-based screen across Nucleocytoplasmic Large DNA Virus (NCLDV) MAGs using custom actin/ARP HMMs inside `Anvi'o 7.1`. Combined hits with reference families, aligned via `MAFFT`, entropy-trimmed with `BMGE`, and inferred a maximum-likelihood tree in `IQ-TREE`."
  figure:
    src: /assets/coursework/viractins-pipeline.svg
    alt: Viractins profile-HMM screening and maximum-likelihood phylogenomics pipeline across NCLDV MAGs
  metrics:
    - { label: "Screen", value: "Anvi'o 7.1 HMM" }
    - { label: "Trimming", value: "BMGE" }
    - { label: "Model", value: "LG+R7" }
    - { label: "Support", value: "1,000 boots." }
  takeaway: "Pairwise `BLASTP` flags only close viral hits; building profile HMMs over conserved actin/ARP alignments recovers divergent Viractin lineages suitable for phylogenetic placement across domains of life."
source: Metagenomics_Report_2/metagenomics.tex; grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Searches Nucleocytoplasmic Large DNA Virus (NCLDV) metagenome-assembled genomes for distant actin and ARP homologues using profile HMMs, then places candidate Viractins against reference families across all domains of life.