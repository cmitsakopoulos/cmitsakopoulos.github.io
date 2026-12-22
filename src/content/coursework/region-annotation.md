---
title: De novo annotation of a wheat genomic region
module: Structural Genomics
programme: M1
year: 2024–25
team: [Christos Mitsakopoulos, Denys Buryi, Masoud Ghanaatian]
outcome: "Reconciled competing ab initio gene models against homology searches and the IWGSC RefSeq v2.1 hexaploid wheat reference to estimate final protein-coding coordinates."
methods: [RepeatMasker, AUGUSTUS, FGENESH, GeneID, BLASTn / BLASTx, IWGSC RefSeq v2.1]
skills: [Genomics & statistical genetics, Sequence analysis & phylogenetics, Scientific writing]
repo: Region6_annotation
visibility: public
report: https://github.com/cmitsakopoulos/Region6_annotation/blob/main/Structural_Genomics_Region_6.pdf
breakdown:
  design: "Annotates an uncharacterised hexaploid common-wheat locus (*Triticum aestivum*, Region 6): masks repetitive elements with `RepeatMasker`, runs three complementary *ab initio* predictors (`AUGUSTUS`, `FGENESH`, `GeneID`), and resolves divergent exon boundaries against `BLASTn`/`BLASTx` hits and `IWGSC RefSeq v2.1`."
  figure:
    src: /assets/coursework/wheat-annotation-pipeline.svg
    alt: Consensus gene annotation pipeline for hexaploid wheat Region 6 using RepeatMasker, three ab initio predictors, BLAST, and IWGSC RefSeq v2.1
  metrics:
    - { label: "Organism", value: "Wheat (6x)" }
    - { label: "Predictors", value: "3 ab initio" }
    - { label: "Reference", value: "RefSeq v2.1" }
    - { label: "Team", value: "3 authors" }
  takeaway: "Polyploid plant genomes contain dense transposable-element content that confuses single gene finders; combining repeat masking, multi-predictor consensus, and homology validation avoids false-positive exon calls."
source: Region6_annotation/README.md, Structural_Genomics_Region_6.pdf
---

Annotates an uncharacterised region of hexaploid common wheat (*Triticum aestivum*): masks repeats, compares three *ab initio* predictors, and cross-checks candidate exons against sequence databases and the reference genome.