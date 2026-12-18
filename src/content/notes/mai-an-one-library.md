---
title: One catalogue on every device, without a server in charge
project: mai-an
order: 1
source: Mai-An-Lab/docs/PLAN_4.5.md, docs/PLAN_5.0.md
---
Until 4.5 the phone was the master. The Mac kept a copy, and its edits had to go through the phone, so they failed whenever the phone was away.

4.5 made every device hold the **same catalogue**: songs, metadata, artwork, playlists, play history and acoustic analysis. Files stay where they are. A song a device does not have shows grey and can be fetched from one that does.

Conflicts are resolved **field by field, newest wins**. Fix the year on the Mac and the genre on the phone while they are apart, and both changes survive. Change the title on both, and the later one wins. The overwritten value stays in that field's history, so Undo still works after a merge.

Analysis travels as catalogue data. A track is analysed once, on whichever device it first lands, and arrives everywhere else ready for auto-play.

5.0 extends this to "peers, one truth": no device is a hub. A computer is either a *Companion*, a full player, or a *Server*, an always-on member that relays, downloads and analyses for the household. The phone and a Companion keep working with the server switched off.
