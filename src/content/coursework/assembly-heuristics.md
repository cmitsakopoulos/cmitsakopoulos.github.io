---
title: Metaheuristics for the Hamiltonian path problem
module: Algorithmic and Combinatorial Optimisation
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos]
gradeOf: project
grade: 16/20
outcome: "At p = 0.15, Tabu Search (0.10 broken edges) and GA (0.13) strongly outperformed SA (1.73; p < 0.0001, Cohen's d = 2.62 and 2.52). Switching GA from swap to 2-opt eliminated early stagnation."
methods: ["Simulated annealing", "Tabu search (k = 50)", "Genetic algorithm (swap vs 2-opt, adaptive mutation)", "Erdős–Rényi graphs", "Phase transition (Komlós–Szemerédi)", "Kruskal–Wallis", "Wilcoxon / Mann–Whitney", "Cohen's d"]
skills: [Optimisation, Statistical modelling, Python]
repo: Delaplace_coursework
visibility: public
report: https://github.com/cmitsakopoulos/Delaplace_coursework/blob/main/report.pdf
breakdown:
  design: "Single CLI runner (`main.py`) benchmarking three metaheuristics on Erdős–Rényi graphs (`n = 50`, `p = 0.05–0.30`, 30 stochastic runs each) motivated by *de novo* genome assembly. Sweeps density across the Komlós–Szemerédi threshold (`p = 0.106`), compares swap vs 2-opt inversion operators, and validates differences with non-parametric tests and effect sizes."
  figure:
    src: /assets/coursework/hamiltonian-stats.svg
    alt: Mean broken edges with 95% confidence intervals and pairwise Cohen's d effect sizes for SA, Tabu Search, and GA
  metrics:
    - { label: "Kruskal–Wallis", value: "H = 64.51" }
    - { label: "Omnibus p", value: "9.84e-15" }
    - { label: "SA vs Tabu", value: "d = 2.62" }
    - { label: "Threshold p", value: "0.106" }
  table:
    caption: "Broken edges summary at n = 50, p = 0.15 across 30 runs (from stats_N50_p0.15_summary.csv)"
    headers: ["Algorithm", "Mean", "95% CI", "SD", "vs SA (Wilcoxon)"]
    rows:
      - ["Simulated annealing", "1.73", "[1.42, 2.04]", "0.81", "—"]
      - ["Tabu search (k = 50)", "0.10", "[−0.01, 0.21]", "0.30", "p = 2.56e-06 (d = 2.62)"]
      - ["Genetic algorithm (2-opt)", "0.13", "[0.00, 0.26]", "0.34", "p = 2.51e-06 (d = 2.52)"]
  snippet:
    label: "main.py — 2-opt inversion operator"
    lang: python
    code: |
      def op_inversion(genome):
          """2-Opt Inversion: reverses a random sub-segment, preserving internal adjacency."""
          n = len(genome)
          i, j = sorted(random.sample(range(n), 2))
          genome[i:j+1] = genome[i:j+1][::-1]
          return genome
  takeaway: "Reversing a sub-segment (2-opt) modifies only 2 boundary edges while keeping internal adjacency intact, whereas swapping two nodes disrupts up to 4 edges — explaining why 2-opt GA converges smoothly where swap GA plateaus in local optima."
source: Delaplace_coursework/report.tex, main.py, stats_N50_p0.15_summary.csv, statistical_results.txt; project grade confirmed by Christos (2026-12-22)
---

Benchmarks three metaheuristics on random graphs (`n = 50`, `p = 0.05–0.30`, 30 stochastic runs each) motivated by *de novo* genome assembly, analysing solution quality versus complexity from a single CLI runner.