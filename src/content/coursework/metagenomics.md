---
title: Biodiversity of four Tara Oceans metagenomes
module: Metagenomics and Multiomics for Microbiome Studies
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos, Salma Mbarki, Ammar Ali]
gradeOf: module
grade: 15.33/20
outcome: "Oceanic depth structured communities more strongly than geography: mesopelagic sites shared 2,035 OTUs (Jaccard 0.295) vs 0.448–0.494 within-ocean SRF–MES pairs; 15,157 of 21,376 OTUs had no 97% SILVA hit."
methods: ["SortMeRNA", "FastQC", "sickle", "Mothur OTUs (21,376)", "Good's coverage (82.05%)", "Chao1 / Shannon / Inverse Simpson", "Rarefaction (Kruskal–Wallis)", "Jaccard / Sørensen", "SILVA (97%, e ≤ 0.001)", "iTOL"]
skills: [Metagenomics & proteomics, Sequence analysis & phylogenetics, R]
repo: Metagenomics_Report_1
visibility: public
report: https://github.com/cmitsakopoulos/Metagenomics_Report_1/blob/main/metagenomics.pdf
breakdown:
  design: "End-to-end 16S/18S rRNA pipeline across four Tara Oceans stations (Indian Ocean & North Atlantic × epipelagic SRF vs mesopelagic MES): `SortMeRNA` extraction → `FastQC` / `sickle` quality filtering → `Mothur` OTU clustering → alpha diversity (`Chao1`, `Shannon`, `Inverse Simpson`) → rarefaction curves (`Kruskal–Wallis p = 0.3916`) → pairwise beta diversity → `SILVA` taxonomy and `iTOL` phylogeny."
  figure:
    src: /assets/coursework/tara-diversity.svg
    alt: Tara Oceans pairwise Jaccard dissimilarity bars and shared OTU counts demonstrating depth filtering over geography
  metrics:
    - { label: "Total OTUs", value: "21,376" }
    - { label: "Good's coverage", value: "82.05%" }
    - { label: "MES–MES Jaccard", value: "0.295" }
    - { label: "No SILVA hit", value: "15,157" }
  table:
    caption: "Alpha-diversity indices across the four Tara Oceans samples (from Metagenomics_Report_1/metagenomics.tex)"
    headers: ["Sample", "S.obs", "Shannon", "Chao1", "Inv. Simpson"]
    rows:
      - ["TARA_064_MES_IO", "6,646", "7.313", "25,220", "359.94"]
      - ["TARA_065_SRF_IO", "6,749", "7.381", "28,258", "297.82"]
      - ["TARA_152_MES_NAO", "6,471", "7.311", "22,436", "379.72"]
      - ["TARA_152_SRF_NAO", "7,022", "7.494", "32,789", "409.00"]
  takeaway: "While epipelagic (SRF) samples hold greater rare-species richness (Chao1 & Shannon), the mesopelagic Indian Ocean shows higher Inverse Simpson (359.94 vs 297.82) — and beta-diversity clustering confirms environmental depth filtering dominates over oceanic distance."
source: Metagenomics_Report_1/metagenomics.tex, Rarefaction curve.png; grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Processes 16S/18S rRNA reads from epipelagic and mesopelagic layers of the Indian Ocean and North Atlantic from QC to OTU clustering, comparing alpha and beta diversity to separate depth filtering from geographic distance.