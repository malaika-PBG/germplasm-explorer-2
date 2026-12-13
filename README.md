# Germplasm Explorer 2.0

A student portfolio web app by **Malaika** — final-year BSc (Hons) Agriculture,
Plant Breeding and Genetics, University of the Punjab, Lahore.

**Live app:** https://malaika-pbg.github.io/germplasm-explorer-2/

## What it does

Germplasm Explorer 2.0 brings together genebank passport data for
*Aegilops tauschii* — the wild relative that gave bread wheat its D genome —
with the published evidence on wheat rust resistance.

- **Browse Accessions** — search and filter the records (lineage, country of
  origin, holding institute, coordinates, resistance evidence), with a
  one-click filter reset.
- **Compare** — two or three accessions side by side.
- **Stats** — the collection at a glance, computed from the records.
- **Collecting-Site Map** — only accessions whose record carries coordinates
  are pinned; missing coordinates are never estimated.
- **Resistance Evidence** — resistance is stated only where a published paper
  reports it for that exact accession; everything else is
  *Not tested / unknown*.
- **Gene Corner** — four cloned wheat rust-resistance genes (Lr9, Sr43, Sr62,
  Sr6), each with its paper and DOI.
- **About & Sources** — where every piece of data came from.

## The dataset

- **Core set (41 accessions):** the 46 *Ae. tauschii* accessions selected for
  PacBio sequencing in the wheat pangenome study of Cavalet-Giorsa et al.
  (*Nature*, 2024; DOI 10.1038/s41586-024-07808-z). Of those 46, 41 have a
  passport record on Genesys; only those are shown as records here.
- **Additional set (12 accessions):** Saudi-origin wheat landraces from Genesys.
- **Total: 53 accessions.**

## Data sources and snapshot date

- Passport data: Genesys (genesys-pgr.org), accessed **6 December 2026** —
  each record links to its Genesys page.
- Pangenome membership and lineages (L1/L2/L3): Cavalet-Giorsa et al. 2024,
  Supplementary Table 4.
- Resistance claims: only the papers listed in each record.
- Gene Corner: the cloning papers cited on each card.

## How it is built

Plain static site — `index.html`, `app.js`, `data.js`, `genes.js` — hosted on
GitHub Pages. No build step, no server, no live database connection.

## Disclaimer

This is a static demo snapshot built for study and portfolio purposes. It is
not a live genebank, it is not connected to Genesys, and seed cannot be
ordered through it. Where a genebank record shows no value, the field is
shown as "Not recorded" — values are never estimated or invented.
