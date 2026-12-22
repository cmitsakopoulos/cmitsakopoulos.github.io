---
title: Metaheuristics for the Hamiltonian path problem
module: Algorithmic and Combinatorial Optimisation
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos]
outcome: "At p = 0.15, Tabu Search (0.10 broken edges) and GA (0.13) strongly outperformed SA (1.73; p < 0.0001, Cohen's d = 2.62 and 2.52). Switching GA from swap to 2-opt eliminated early stagnation."
methods: ["Simulated annealing", "Tabu search (k = 50)", "Genetic algorithm (swap vs 2-opt, adaptive mutation)", "Erdős–Rényi graphs", "Phase transition (Komlós–Szemerédi)", "Kruskal–Wallis", "Wilcoxon / Mann–Whitney", "Cohen's d"]
skills: [Optimisation, Statistical modelling, Python]
repo: Delaplace_coursework
visibility: public
report: https://github.com/cmitsakopoulos/Delaplace_coursework/blob/main/report.pdf
source: Delaplace_coursework/report.tex, main.py, experiment_3_phase_transition.png
---

Benchmarks three metaheuristics on random graphs (`n = 50`, `p = 0.05–0.30`, 30 stochastic runs each) motivated by *de novo* genome assembly, analysing solution quality versus complexity from a single CLI runner.