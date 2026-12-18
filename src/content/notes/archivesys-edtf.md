---
title: Uncertain dates and polytonic Greek
project: archivesys
order: 1
source: archivesys/src/database/edtf_parser.py, src/ingestion/polytonic.py, src/ingestion/ocr_engine.py
---
Family archives are written in "c. 1912", "May 1923" and "the 1920s", and a timeline that forces those into exact days lies. ArchiveSys stores dates in the Library of Congress **Extended Date/Time Format (EDTF)**, which keeps approximation and ranges as part of the value. A parser turns each one into a sortable year and a valid ISO string for the timeline view, without discarding the uncertainty.

The text side is just as particular. Older Greek documents use polytonic Katharevousa, full of breathings and accents. OCR runs locally through Tesseract 5 with per-language model routing. Transcriptions are kept exactly, in NFC form. Separately, a canonical search key folds diacritics, case and final sigma, so that typing `θεοδωρου` finds `Θεοδώρου` in SQLite full-text search.
