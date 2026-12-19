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
  - { text: "Signatures compare across runs by design: a receptor or gene flagged in one analysis is the same record in every other, so a finding at the bench is linked to a colleague's work as soon as both are deposited.", lens: research }
  - { text: "A normalised PostgreSQL model (project → analysis → entity → observation): each donor, sample, receptor or gene is stored once and every result references it, so nothing is retyped and every linked row and chart stays consistent.", lens: engineering }
  - { text: "Links work both ways (receptor → donors, donor → receptors), and exact and near-match sequence search run on PostgreSQL's own B-tree and trigram indexes, with no separate search server.", lens: engineering }
  - { text: "Zero-code tables, live charts, anchored notes and shareable query links for PIs and wet-lab colleagues, plus one-click frozen CSV, XLSX or SVG snapshots for papers.", lens: both }
  - { text: "Statistics are never reimplemented: a stateless worker calls canonical Python and R packages and logs their exact versions.", lens: research }
  - { text: "AIRR v2.0 export and an MCP server for agent-driven queries, on a fully open-source, self-hosted stack.", lens: engineering }
image: { src: /assets/labweb/model.svg, alt: "LabWeb's relational model: projects, analyses, biological entities stored once, and the observations that link them. Schematic, no data." }
source: LabWeb presentation deck, architecture sections only (Dec 2026); no lab data, results or server details
---
In most labs, results live in spreadsheets copied between drives and email threads. The same donor's metadata is retyped on every row, versions drift, and asking for one extra column starts the loop again.

LabWeb is the curated results layer that sits between the analysis code and the people who need the answers. Bioinformaticians keep working in R, Python and SQL and deposit finished tables. Everyone else filters, inspects linked records, annotates and shares a single link that always reflects the current data. Raw sequencing archives stay where they belong, on the cluster.

The strength is in the model. Biological data is relational by nature: donors give samples, samples yield receptors and expression profiles, and the same receptor or gene turns up in many experiments. LabWeb stores each of these once, under a stable key, and every result points to it instead of copying it. A signature found in one analytical run is therefore the same record when it appears in another run, another project or a colleague's experiment. Comparing runs becomes a query rather than an afternoon of matching spreadsheets, and opening any record shows everywhere it has been seen and by whom. Foreign keys and constraints reject orphaned or duplicated rows on entry, row-level permissions decide who sees what, and every live table traces back to the file it came from by its SHA-256 checksum.

It is built from permissively licensed open-source parts: PostgreSQL for integrity and role-based access, a fork of pgweb in Go, Tabulator for the grid, CodeMirror, KaTeX and Yjs for notes, PDF.js for an inline presenter and d3-force for networks. It has been stress-tested to tens of millions of rows on a single laptop, using a public dataset, and is awaiting deployment on the lab's own server.
