---
title: Distributed storage & MapReduce pipelines with Hadoop and Python streaming
module: Data Integration and Big Data
programme: M2
year: 2025–26
entryType: lab
team: [Christos Mitsakopoulos]
gradeOf: module
grade: 17.3/20
outcome: "Deployed a native pseudo-distributed Hadoop 3.4.2 cluster (HDFS + YARN) on ARM macOS without Docker and completed Exercises 1.1–5.8 across Java MapReduce and custom Python streaming jobs."
methods: [Hadoop 3.4.2, HDFS (NameNode / DataNode / SecondaryNameNode), YARN (ResourceManager / NodeManager), Java MapReduce, Python streaming mappers/reducers]
skills: [Big data, Distributed systems, Python]
repo: BFD_Report_2_Hadoop
visibility: private
breakdown:
  design: "Set up a native pseudo-distributed Hadoop 3.4.2 cluster via Homebrew on ARM macOS (explicit NameNode formatting and HDFS/YARN daemon lifecycle without Docker), progressing from Java JAR wordcount on the full *Moby-Dick* corpus to custom Python streaming mappers and reducers over `purchases.txt` (Exercises 1.1–5.8)."
  figure:
    src: /assets/coursework/hadoop-architecture.svg
    alt: Pseudo-distributed Hadoop 3.4.2 architecture showing HDFS daemons, YARN resource management, and Python streaming MapReduce flow
  metrics:
    - { label: "Runtime", value: "Hadoop 3.4.2" }
    - { label: "Exercises", value: "1.1 – 5.8" }
    - { label: "Cluster mode", value: "HDFS + YARN" }
    - { label: "Streaming", value: "Python" }
  takeaway: "Debugged local user/namespace mismatches (`hduser` vs macOS user) and residual `DataNode` metadata directly against HDFS internals — making the subsequent MongoDB vs Hadoop vs Spark benchmark far faster to diagnose."
source: BFD_Report_2_Hadoop/report.tex, mapper_ex5.*.py, reducer_ex5.*.py; grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Covers cluster architecture, HDFS administration, and MapReduce pipeline development from Java wordcount (including the full *Moby-Dick* corpus) to multi-aggregation Python streaming over `purchases.txt`.