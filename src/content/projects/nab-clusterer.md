---
title: NAb Clusterer
tagline: Clustering natural antibodies to infer what incomplete records might bind.
tier: featured
order: 3
repo: Pasteur_Internship
period: 2025
context: M1 internship · Hellenic Pasteur Institute
categories: [Bioinformatics / AIRR, Machine Learning, Software Engineering]
skills: [Immune repertoire analysis, Sequence analysis & phylogenetics, Unsupervised learning, Databases, HPC & parallel computing, GUI & CLI tools, Python]
highlights:
  - { text: "Computes Composition-Transition-Distribution statistics, pI and net charge, and N/O-glycosylation sites for every CDR3H and epitope sequence.", lens: research }
  - { text: "Fuses CTD and BLOSUM45 similarity networks (SNF), projects them with UMAP, then clusters with HDBSCAN or spectral clustering; selected clusters can be re-clustered.", lens: research }
  - { text: "A chain of Step subclasses with a process pool and rerun detection; a PostgreSQL staging → database → training-table schema.", lens: engineering }
  - { text: "Reads arbitrary CSV layouts: the user maps columns once in the GUI instead of reformatting their data.", lens: engineering }
image: { src: /assets/nab/pipeline_outline.png, alt: "Activity diagram of the NAb Clusterer pipeline: inspect, run and database commands, each a chain of processing steps" }
source: Pasteur_Internship/README.md, app_components/, Images/pipeline_outline.png, sql_files/
---

The internship asked how natural antibodies (NAbs) manage to bind many different antigens. I collected public NAb CDR3H loops and their epitopes, described each sequence by amino-acid composition and biophysical properties, and built a platform that clusters them.

The point of the design is the **incomplete records**: antibodies with no known antigen. Clustered next to well-annotated ones, they inherit a mathematically inferred neighbourhood. That gives a starting hypothesis about their valency, and a way to test which descriptors matter most.

The platform has a GUI for exploration, which also compares the CTD and BLOSUM networks with Mantel and Procrustes tests, and a CLI for server use that is still incomplete. Both drive the same pipeline, which writes into a relational database so that every computed statistic stays queryable.

The project began with supervised models (a multilayer perceptron, then a stacked regressor) that tried to predict antigen descriptors from antibody data. With about 1,200 public records there was too little data to train them reliably, so the pipeline itself became the analysis tool.
