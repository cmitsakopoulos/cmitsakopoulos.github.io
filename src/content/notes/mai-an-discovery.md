---
title: "Zero-configuration discovery: beacon, USB accessory, then one transport"
project: mai-an
order: 2
source: Mai-An-Lab/mai_an_mac/README.md, docs/PLAN_5.1_NETWORK.md, wake_gateway/README.md
---
Pairing takes a 4-digit PIN, once. After that the phone has to find the Mac by itself, on networks that do not always cooperate.

- **Wi-Fi.** The Mac broadcasts a UDP beacon every 2 s. On a phone hotspot it sends the beacon straight to the phone, because Android may drop broadcasts.
- **USB cable.** Public and managed Wi-Fi often isolate devices. The Companion switches the phone into **Android Open Accessory** mode (the protocol wired Android Auto uses), so no USB debugging is needed. A small multiplexer on libusb carries the phone's TCP connections over the cable.
- **One transport (5.1).** Three paths meant three reconnect stories. 5.1 routes every path through **iroh**, so a connection survives the cable being pulled or the phone leaving home.

A phone asleep in a pocket still has to be reachable. A stateless Cloudflare Worker holds the push key the public app must not contain, and sends only an empty "wake up" when a paired computer presents a sealed wake ticket.
