---
title: LabWeb
tagline: A self-hosted results and associations registry for teams that mix wet-lab and computational work.
tier: featured
order: 3
period: "2026 – present"
context: i3 Laboratory · in development
status: In development
categories: [HPC & Workflows, Research software]
skills: [Databases, Reproducible workflows, Immune repertoire analysis, Python, R, Go, Applied AI, GUI & CLI tools, Unsupervised learning]
highlights:
  - { text: "Signatures compare across runs by design: a receptor or gene found in one analysis is the same record in every other, so findings link to colleagues' work automatically.", lens: research }
  - { text: "A normalised PostgreSQL model (project → analysis → entity → observation): each entity is stored once and referenced everywhere.", lens: engineering }
  - { text: "Zero-code tables, live charts, notes and shareable links, with frozen CSV, XLSX or SVG snapshots for papers.", lens: both }
  - { text: "Statistics are never reimplemented: canonical Python and R packages run them, with exact versions logged.", lens: research }
  - { text: "AIRR v2.0 export and an MCP server for agent queries, on a fully open-source, self-hosted stack.", lens: engineering }
image: { src: /assets/labweb/model.svg, alt: "LabWeb's relational model: projects, analyses, biological entities stored once, and the observations that link them. Schematic, no data." }
source: LabWeb presentation deck, architecture sections only (Dec 2026); no lab data, results or server details
---
Lab results usually live in spreadsheets copied between drives: metadata retyped on every row, versions drifting, and every new column another round of emails.

LabWeb is the curated layer between the analysis code and the people who need the answers. Bioinformaticians deposit finished tables from R, Python or SQL; everyone else filters, annotates and shares one link that always shows the current data. Raw sequencing data stays on the cluster.

Biological data is relational: donors give samples, samples yield receptors, and the same receptor or gene recurs across experiments. LabWeb stores each once and every result points to it, so a signature from one run is the same record in the next run or in a colleague's project. Comparing runs is a query, not a spreadsheet match. Links work both ways, constraints reject duplicates and orphans on entry, and every table traces back to its source file by checksum.

It is built on open-source parts (PostgreSQL, a Go fork of pgweb, Tabulator, CodeMirror, Yjs and d3-force), has been stress-tested to tens of millions of rows on a laptop using a public dataset, and awaits deployment on the lab's server.
