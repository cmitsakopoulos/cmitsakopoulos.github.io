---
title: Planar icosahedral DNA origami inspired by viral capsids
module: Transversal Projects
programme: M2
year: 2025–26
team: [Christos Mitsakopoulos, Raul Duran de Alba]
gradeOf: module
grade: 17/20
outcome: "Stable 10-rhomboid planar net under ENSnano rigid-helix/rigid-grid simulations; intentionally left rhomboid edges staple-free to reduce boundary stiffness and documented an oxDNA export backbone-distance violation (d = 1.9694)."
methods: ["ENSnano", "m13 p4844 circular scaffold (5,547 nt)", "20-helix B-DNA canvas (~418 nt)", "30–60 nt crossover staples", "Rigid-helix / rigid-grid simulation", "oxDNA validation"]
skills: [Scientific writing]
repo: ENS_NANO
visibility: private
breakdown:
  design: "Pivoted from an initial wireframe attempt (limited by ENSnano macOS copy/paste and rendering constraints) to a continuous planar-net architecture modelling a bacteriophage icosahedral capsid (20 equilateral triangular faces / 10 rhomboids). Built equilateral sub-scaffolds over a 20-helix Geary et al. (2014) B-DNA canvas, bridged them into one circularised `m13 p4844` loop, and constrained crossover staples to 30–60 nt."
  figure:
    src: /assets/coursework/dna-origami-spec.svg
    alt: Schematic planar icosahedral DNA origami net with m13 p4844 scaffold, 20-helix canvas, staple lengths, and oxDNA check
  metrics:
    - { label: "Scaffold", value: "5,547 nt" }
    - { label: "Canvas", value: "20 helices" }
    - { label: "Staples", value: "30–60 nt" }
    - { label: "oxDNA gap", value: "d = 1.9694" }
  takeaway: "Deliberately leaving rhomboid perimeter edges staple-free keeps seams compliant enough for prospective 3-D folding without destabilising the planar net under ENSnano rigid-grid checks. Honest reporting of the oxDNA backbone violation (bonded neighbours 34–35) pinpoints exactly what would need fixing before wet-lab synthesis."
source: ENS_NANO/report.tex (module Transversal Projects, supervised by Prof. Sergiu Ivanov & Prof. Damien Regnault); grade from Université Évry Paris-Saclay transcript (Notes et résultats 2025/26, issued 16/07/2026)
---

Routes a single circularised `m13 p4844` ssDNA scaffold across a 20-helix dsDNA canvas to construct the 2-D planar net of a convex icosahedral bacteriophage capsid (20 triangular faces), stabilised with custom crossover staples (only two under 30 nt).