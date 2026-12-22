---
title: A PyTorch-like deep-learning library from scratch
module: Object-Oriented Programming
programme: M1
year: 2024–25
team: [Defne Ozguven, Christos Mitsakopoulos]
gradeOf: project
grade: 20/20
outcome: "Awarded 20/20 final project grade; trained and evaluated end-to-end on MNIST using custom tensors, reverse-mode backpropagation, optimisers, and data loaders."
methods: [UML design, Tensor & autodiff graph, Backpropagation, Linear layers & activations, SGD / Adam, MSE / L1 / NLL losses, Dataset / DataLoader / transforms, MNIST]
skills: [Python, Software design & testing, Machine & deep learning]
repo: Novel-AI-Library-Project
visibility: public
report: https://github.com/cmitsakopoulos/Novel-AI-Library-Project/blob/main/Deeplearning_oop_report.pdf
breakdown:
  design: "Modelled in UML before coding, then implemented as decoupled Python classes over NumPy only. Separates tensor storage and gradient dispatch (`Tensor`, `Parameter`), composable layers (`Module`, `Linear`, `Activators`, `NeuralNetwork`), objectives (`MSE`, `L1Loss`, `NegLogLike`, `softmax_cross`), optimisers (`SGD`, `Adam`), and data loading (`Dataset`, `DataLoader`, `transforms`, `Trainer`)."
  figure:
    src: /assets/coursework/oop-architecture.svg
    alt: Class architecture diagram of Novel-AI-Library-Project showing Tensor, Parameter, Module, Loss, Dataset/DataLoader, Optimizer, and Trainer
  metrics:
    - { label: "Final grade", value: "20/20" }
    - { label: "Core backend", value: "NumPy only" }
    - { label: "Optimisers", value: "SGD & Adam" }
    - { label: "Validation", value: "MNIST" }
  snippet:
    label: "src/Adam.py — bias-corrected moment updates"
    lang: python
    code: |
      self.t += 1
      for param in self.network.parameters():
          if param.grad is None:
              continue
          if param not in self.m:
              self.m[param] = np.zeros_like(param.data)
              self.v[param] = np.zeros_like(param.data)
          self.m[param] = self.beta1 * self.m[param] + (1 - self.beta1) * param.grad
          self.v[param] = self.beta2 * self.v[param] + (1 - self.beta2) * (param.grad ** 2)
          m_hat = self.m[param] / (1 - self.beta1 ** self.t)
          v_hat = self.v[param] / (1 - self.beta2 ** self.t)
          param.data -= self.lr * m_hat / (np.sqrt(v_hat) + self.eps)
  takeaway: "Writing reverse-mode autograd, broadcasting, and Adam state tracking from first principles exposes the exact invariants PyTorch hides — especially leaf vs intermediate tensors, gradient accumulation, and clean separation between model definition and optimiser attachment."
source: Novel-AI-Library-Project/README.md, src/, Deeplearning_oop_report.pdf (authors on the title page); grade stated in the README (final project grade)
---

Designs and implements a modular deep-learning framework in Python from a UML specification — covering computation graphs, modules, losses, optimisers, a trainer loop, and batch data loading without external autodiff libraries.