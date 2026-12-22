---
title: MongoDB vs Hadoop vs Spark on a COVID-19 dataset
module: Data Integration and Big Data
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos]
gradeOf: module
grade: 17.3/20
outcome: "MongoDB ran all three aggregations in 34–51 ms — ~60–90× faster than Hadoop Streaming (2.34–3.69 s) and >100× faster than PySpark (5.47–5.61 s), where JVM/SparkContext startup dominated at 61,900 rows."
methods: [MongoDB aggregation pipelines (explain stats), Hadoop streaming MapReduce (Python), PySpark RDDs, Timing benchmark, Plotly / seaborn]
skills: [Databases, Big data, Python]
repo: BFD_Report_3
visibility: public
report: https://github.com/cmitsakopoulos/BFD_Report_3/blob/main/report.pdf
breakdown:
  design: "Executes the exact same three analytical aggregations — total cases, deaths, and case fatality rate (CFR) by country, by continent, and as a global daily time series — on MongoDB, Hadoop Streaming (Python), and PySpark RDDs over the 61,900-record ECDC COVID-19 dataset. MongoDB timings use `explain` server execution stats; Hadoop and Spark use shell wall time."
  figure:
    src: /assets/coursework/big-data-benchmark.svg
    alt: Bar chart comparing MongoDB, Hadoop Streaming, and PySpark execution times on 61,900 ECDC COVID-19 records
  metrics:
    - { label: "Dataset", value: "61,900 rows" }
    - { label: "MongoDB", value: "34–51 ms" }
    - { label: "Hadoop MR", value: "2.34–3.69 s" }
    - { label: "PySpark", value: "5.47–5.61 s" }
  table:
    caption: "Measured execution time per engine (from BFD_Report_3/report.tex)"
    headers: ["Aggregation task", "MongoDB", "Hadoop Streaming", "PySpark"]
    rows:
      - ["Totals & CFR per country", "38 ms", "2.365 s", "5.473 s"]
      - ["Totals & CFR per continent", "34 ms", "3.685 s", "5.553 s"]
      - ["Global daily time series & CFR", "51 ms", "2.344 s", "5.607 s"]
  snippet:
    label: "time_test_mongo.js — server-side explain timing"
    lang: js
    code: |
      const pipeline1 = [
        { $group: { _id: "$countriesAndTerritories",
                    totalCases: { $sum: "$cases" }, totalDeaths: { $sum: "$deaths" } } },
        { $project: { _id: 1, totalCases: 1, totalDeaths: 1,
                      CFR: { $cond: [{ $gt: ["$totalCases", 0] },
                        { $multiply: [{ $divide: ["$totalDeaths", "$totalCases"] }, 100] }, 0] } } },
        { $sort: { totalCases: -1 } }
      ];
  takeaway: "Distributed frameworks are not automatically faster: at RAM-sized datasets (61.9k records), `spark-submit` driver/executor startup and Hadoop daemon + Python-interpreter IPC dominate compute time by two orders of magnitude."
source: BFD_Report_3/report.tex, CFR_TOP20.png; grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Implements identical aggregations (cases, deaths, and case fatality rate by country, continent, and global daily series) across MongoDB, Hadoop, and Spark on the 61,900-record ECDC COVID-19 dataset to quantify engine overhead versus data scale.