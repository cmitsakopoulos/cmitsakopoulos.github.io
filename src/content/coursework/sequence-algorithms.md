---
title: Sequence search, repeat detection & finite-automaton motif matching
module: Sequence Algorithms
programme: M1
year: 2024–25
entryType: notes
team: [Christos Mitsakopoulos]
outcome: "Derived pseudocode and asymptotic bounds progressing from naive O(n·m) scan and O(n²) binary dot-matrix repeat/palindrome detection to O(m) suffix-automaton and O(n) DFA motif matching (M = AACGAA)."
methods: [Naive pattern matching, Self-comparison dot matrix, Diagonal repeat & palindrome search, Suffix automata, Deterministic finite automata (DFA), Complexity analysis]
skills: [Sequence analysis & phylogenetics, Python]
repo: Paris-Saclay_Notes
visibility: private
figure:
  src: /assets/coursework/sequence-automaton.svg
  alt: Deterministic finite automaton for finding the motif AACGAA over alphabet A, C, G with prefix-preserving fallback transitions and complexity comparison
source: Paris-Saclay_Notes/Term_3/Sequence_algorithms/course.md, Automata_motif.jpg
---

Analyses exact pattern-matching algorithms on biological sequences, comparing matrix-based repetition and palindrome discovery against graph-based suffix and deterministic finite automata.