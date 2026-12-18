---
title: Putting a peer-to-peer client behind a VPN lock
project: mai-an
order: 4
source: Mai-An-Lab/README.md, soulseek_engine/, mai_an_flutter/docs/SOULSEEK_ENGINE_CONTRACT.md
---
Mai An integrates a full Soulseek client, with search, downloads, sharing, chat and rooms, and treats it as the riskiest part of the system.

The client runs in a **separate, UI-less APK** written in C#/.NET for Android. The app talks to it over a versioned AIDL contract. Both are signed with the same key, which is how the app knows the engine is genuine.

Three rules are enforced in code, not left to settings:
- **VPN only.** The engine will not connect without a VPN carrying all traffic, and if the VPN drops, Soulseek drops at the same moment.
- **Offline by default.** Nothing connects until a session is started, and it logs out when the downloads finish.
- **Always visible.** A notification and a banner stay up for every second it is online.

Qobuz and Deezer sit in the same search and need the listener's own subscription.
