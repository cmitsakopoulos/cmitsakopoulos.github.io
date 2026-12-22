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
source: BFD_Report_3/report.tex, CFR_TOP20.png; grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Implements identical aggregations (cases, deaths, and case fatality rate by country, continent, and global daily series) across MongoDB, Hadoop, and Spark on the 61,900-record ECDC COVID-19 dataset to quantify engine overhead versus data scale.