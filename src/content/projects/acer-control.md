---
title: Acer Control
tagline: Thermal modes, sensors and keyboard lighting for an Acer gaming laptop on Linux.
tier: standard
order: 9
repo: acer-control
period: 2026
context: Personal open-source tool · GPL-3.0
categories: [Tooling, Software Engineering]
skills: [Python, GUI & CLI tools]
highlights:
  - { text: "Draws its window without the discrete GPU, so opening it does not wake the NVIDIA card.", lens: engineering }
  - { text: "Privileged changes go through one small root-owned helper that accepts only known mode names.", lens: engineering }
  - { text: "Charger rules run from a udev event, so no background service stays in memory.", lens: engineering }
image: { src: /assets/acer-control/screens.png, alt: "Acer Control: temperature gauges and thermal modes beside the keyboard lighting page" }
source: acer-control/README.md, hardware.py, ui.py, install.sh
---
Moving a gaming laptop from Windows to Linux loses the vendor's control panel. Acer Control brings back the parts I use on a Predator PH317-56: five thermal modes, temperatures and fan speeds, battery health and the keyboard's lighting effects.

It is a small GTK4 app in Python. Thermal modes and fan readings come from the kernel's own `acer_wmi` driver, and the keyboard is driven over its HID interface using the protocol notes of the RaptorSense project. The same actions work from the terminal, so a keyboard shortcut can cycle modes without opening the window.
