# Roman commissioning data at MAST (state on 23 December 2026)

How to read the labels:
- **[live]**: I queried the service or file myself on 23 Dec 2026, without credentials.
- No label: it is what the cited page says.
- "Curated" means the 18 datasets (A to R) that STScI recommends. The archive also holds other commissioning data, which STScI does not recommend.

## 1. Which targets, fields, coordinates, filters and exposure times are in the release?

### Takeaway
There are 18 curated datasets, observed between 14 September and 1 December 2026. They cover 20 NGC/Messier objects that amateurs observe, plus the Galactic Centre and the LMC bar. Several do not appear under their own name in STScI's list (NGC 3293, NGC 3324, NGC 6819). Of the 20, 15 have at least three F062 images on or near their centre; the other five have one stray image or only near-infrared snapshots. That counts coverage, not quality (see section 4). The only Messier objects are M13, M42 and M43.

### Cited Findings

**Curated datasets.** Programs, dates, hours and filters come from the [STScI dataset table](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets). Centres (J2000 degrees) come from the [mosaics](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/image-mosaics-datasets), [time-series](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/high-cadence-time-series-datasets), [deep-imaging](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/deep-imaging-and-spectroscopy-datasets) and [performance](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/photometric-and-astrometric-performance-datasets) pages, and from the visit-list CSVs linked there.

| ID | Target | RA, Dec | Program | Dates (2026) | Hours | Elements |
|---|---|---|---|---|---|---|
| A | Euclid Deep Field South | 58.90, −49.32 | 1062 | 29 Sep–11 Oct | 10.7 | F062, F087, F106, F129, F158, F184, PRISM |
| B | Galactic Centre and bulge | 267.04, −28.97 (visits span RA 264.9–269.0, Dec −30.7 to −27.3) | 1054 | 7–20 Oct | 9.8 | F062, F106, F129, F158, F184, F213 |
| C | Orion Nebula and Trapezium | 83.82, −5.39 (Dec −6.09 to −4.68) | 1083 | 8 Oct | 9.8 | F062, F106, F146, F158, F213 |
| D | Wide-survey tiling test | 312.26, −19.94 | 1086 | 9 Oct | 2.9 | F106 |
| E | Kepler field snapshots | 289.53, +44.30 (RA 279.9–301.4, Dec 36.7–52.3) | 1087 | 9 Oct–3 Nov | 7.8 | F146 |
| F | Gum 31 | 159.49, −58.56 | 1059 | 23 Oct | 9.0 | all eight filters |
| F | NGC 1316 (Fornax A) | 50.72, −37.20 | 1060 | 10–11 Nov | 9.3 | F062, F146, F158, F213 |
| F | Abell 3128 | 52.68, −52.53 | 1061 | 26 Oct–8 Nov | 6.9 | F062, F106, F146, F158, F213, GRISM |
| G | COSMOS | 150.21, +2.28 | 1049 | 24 Oct–12 Nov | 0.5 | F062, F158 |
| H | NGC 1433 and SN 2026ahvu | 55.64, −47.30 | 1089 | 5–17 Nov | 5.8 | seven filters (no F146), PRISM |
| I | NGC 300 | 13.72, −37.68 | 1089 | 5 Nov | 2.0 | F062, F158, F184 |
| J | Bulge time series | 267.87, −29.25 | 1054 | 15–30 Sep | 7.3 | F087, F146, F213 |
| K | Ecliptic plane | 303.12, −19.93 | 1083 | 30 Sep–1 Oct | 9.8 | F106, F146, F158 |
| L | M13, first epoch | 250.34, +36.35 | 1055 | 2 Oct | 14.3 | F087, F146, F158, F213 |
| L | M13, second epoch | 250.69, +36.51 | 1055 | 4–5 Nov | 15.2 | all eight filters |
| M | LMC time series | 80.39, −69.57 | 1018 | 17–30 Nov | 14.7 | F146 |
| N | NGC 6811 (Kepler field) and Euclid Deep Field North | 294.32, +46.39 and 268.0, +64.7 | 1043 and 1042 | 20 Sep–1 Dec | 21.6 | all eight, PRISM, GRISM |
| O | Focus and alignment deep field | 264.25, +73.13 | 1084, 1088 | 1 Oct–1 Dec | 39.0 | F087, F106, F129, F158, F184, GRISM, PRISM |
| P | Seven CALSPEC standard stars, one in open cluster NGC 2506 (120.06, −10.79) | see page | 1009, 1052, 1093 | 28 Sep–31 Oct | 42.2 | all eight filters |
| Q | LMC bar | 80.50, −69.50 | 1006 | 9–10 Nov | 13.6 | all eight filters |
| R | First defocused images | 264.24, +73.13 | 1035 | 14 Sep | 0.4 | F158 |

**Amateur objects actually covered [live].** I matched the 4,145 curated visits against [OpenNGC](https://github.com/mattiaverga/OpenNGC), then asked the [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api) which detector images contain each object's catalogue centre. The table gives images and summed exposure at that point, for curated programs.

| Object | Program | F062 (the visible-band filter) | Other filters |
|---|---|---|---|
| M13 | 1055 | 12 images, 797 s | F146: 1,468 images, 97,493 s. F087, F158, F213: 28, 1,860 s. F106, F129, F184: 12, 797 s |
| NGC 6207 (galaxy beside M13) | 1055 | 3, 199 s | F146: 731, 48,547 s. The other six: 3, 199 s |
| M42 | 1083 | 4, 1,176 s | same in F106, F146, F158, F213 |
| M43, NGC 1977, NGC 1980 | 1083 | 3, 882 s each | same in F106, F146, F158, F213 |
| NGC 300 | 1089 | 4, 1,176 s | same in F158, F184 |
| NGC 1433 | 1089 | 12, 721 s | F087, F106, F129, F158, F184, F213: 721 to 2,884 s |
| NGC 1316 | 1060 | 36, 12,979 s | F146, F158: 6,489 s. F213: 7,343 s |
| NGC 1317 | 1060 | 32, 11,537 s | F146, F158: 5,768 s. F213: 6,527 s |
| NGC 3293 | 1059 | 5, 1,249 s | all eight filters |
| NGC 3324 (cluster in Gum 31) | 1059 | 4, 999 s | all eight filters |
| NGC 2506 | 1009 | 72, 2,277 s | all eight, but F184 exists only as raw L1 |
| NGC 6451 | 1054 | 3, 180 s | all eight filters |
| Galactic Centre (Sgr A*) | 1054 | 4, 240 s | all eight filters |
| NGC 6811 | 1043 | exact centre falls between detectors; 468 images within 4′ | 400 images in each other filter within 4′ (non-curated program 1007 does cover the centre) |
| NGC 6791, NGC 6866 | 1087 | none | F146 only: 2, 57 s |
| NGC 6819, NGC 6826 (Blinking Planetary) | 1087 | none | F146 only: 1, 28 s |
| NGC 6543 (Cat's Eye) | 1043 | 1, 66 s (one stray visit) | none |

- In the LMC, the centres of NGC 1910, NGC 1916 and NGC 1926 are covered in all eight filters by program 1006 **[live]** — [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api)
- Near a pointing but with no detector image on their centre: NGC 1981, NGC 1310, NGC 1984, NGC 1967, NGC 1986 **[live]** — [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api)
- The Coronagraph (CGI) data are a separate set with levels L1 to L3 — [Quick Start Guide](https://outerspace.stsci.edu/display/Roman/Quick+Start+Guide)

### Inferences
- No other Messier object is in the curated data: none lies within 0.45° of any curated visit centre in my cross-match.
- "Centre covered" does not mean the whole object is covered without gaps. I did not map full coverage.
- The best-observed amateur targets are probably NGC 1316/1317, NGC 3293, NGC 3324, NGC 2506 and the LMC clusters: four to eight filters, taken after final focus. NGC 6811 also has many images from after final focus, but its exact centre falls between detectors (see section 4).

### Gaps
- The overview table gives dataset D as 312.0, −19.8 and its own page as 312.26, −19.94. I used the latter.
- I did not query every NGC cluster in the LMC, nor NGC 1973/1975, NGC 1494, NGC 6833, NGC 6742 or IC 2599.

## 2. Which data levels and products exist, in which formats and sizes?

### Takeaway
Imaging has L1 to L4: images in ASDF, catalogues in Parquet, previews in PNG. There is no FITS. A mosaic tile weighs up to about 0.5 GB, and covering a radius of 10′ takes about 25 to 30 tiles per filter. The catalogue of each tile is far smaller: 0.07 to 12 MB in the tiles I measured.

### Cited Findings

| Level | File | Content |
|---|---|---|
| L1 | `_uncal.asdf` | raw detector ramps |
| L2 | `_cal.asdf` | calibrated image of one detector, 4088 × 4088 px, DN/s |
| L3 | `_coadd.asdf` | co-added sky tile ("skycell"), 5000 × 5000 px, MJy/sr |
| L4 | `_cat.parquet` | source catalogue: position, AB magnitude, fluxes, size, shape, extended flag |
| L4 | `_segm.asdf` | segmentation map |

Source: [WFI data levels](https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products)

- Imaging has L1 to L4 and spectroscopy only L1 and L2 — [Data access FAQ](https://roman-docs.stsci.edu/roman-news-hub/roman-data-access-faq). Co-added spectra are due from January 2027 — [STScI dataset table](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets)
- Each L3 image stacks a single visit. To combine visits, users must do it themselves, with the L3 weights or the mosaic pipeline — [STScI dataset table](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets)
- The release holds "more than 500 terabytes" — [STScI newsletter](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)
- For ASDF, "Python is the only complete implementation"; many languages read Parquet — [Data access FAQ](https://roman-docs.stsci.edu/roman-news-hub/roman-data-access-faq)

**Real file sizes [live]**, from the [MAST product list](https://mast.stsci.edu/search/roman/api/v0.1/list_products?dataset_ids=r01055_p_v01001001001001_249p38x37y29_f213):

| File | M13 tile, F213 | M42 tile, F062 (small overlap) | M13 single detector, F213 |
|---|---|---|---|
| image | 505.6 MB (L3) | 46.6 MB (L3) | 208.5 MB (L2), 205.9 MB (L1) |
| segmentation map | 102.6 MB | 10.5 MB | 72.5 MB |
| catalogue | 12.2 MB | 0.07 MB | 41.3 MB |
| PNG preview | 1.8 MB | 0.16 MB (1080 × 1080 px) | 2.0 MB |

- One sky tile over the centre of M42 weighs 47, 174, 301 and 498 MB in its four F062 visits **[live]** — [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api)
- The M13 tile has six 5000 × 5000 arrays, all LZ4-compressed, and a pixel scale of 1.5266e-05 degrees **[live]** — [file on S3](https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1055/L3/r01055_p_v01001001001001_249p38x37y29_f213_coadd.asdf)
- Its catalogue has 26,681 sources and 80 columns, uncompressed, with AB magnitudes (`kron_abmag`) from 12.5 to 22.9 in F213. Those figures come from the file's footer; I did not read the rows **[live]** — [file on S3](https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1055/L4/r01055_p_v01001001001001_249p38x37y29_f213_cat.parquet)
- Distinct F062 sky tiles within 10′ of the centre: M13 26, M42 25, NGC 300 26, NGC 1316 30, NGC 1433 26. Each file holds one visit, so the file counts are 26, 57, 26, 30 and 104 **[live]** — [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api)
- Filter ranges in µm: F062 0.48–0.76, F087 0.76–0.977, F106 0.927–1.192, F129 1.131–1.454, F146 0.927–2.000, F158 1.380–1.774, F184 1.683–2.000, F213 1.95–2.30. Detector pixels are 0.11″ — [WFI Quick Reference](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/wfi-quick-reference)

### Inferences
- F062 is the only filter in the visible range, so it is the only reasonable proxy for what the eye sees. Turning F062 AB magnitudes into V would need its own colour transformation.
- Pixel scale × 5,000 px gives tiles of about 4.6′ per side at about 0.055″ per pixel.
- One object in one filter, with one visit per tile, would take about 13 to 15 GB of L3 images if all its 25 to 30 tiles were as heavy as the largest I measured (0.5 GB). Its catalogues would add a few hundred MB at most.
- File weight probably depends on how much of the tile the visit covered, which would explain the spread over M42.
- The catalogues come from a segmentation-based finder, so they are probably incomplete in the crowded core of M13. I did not compare them with an HST catalogue.

### Gaps
- Total size per dataset, catalogue depth and completeness, and saturation magnitudes were not established.

## 3. Can a PHP server use it over HTTP without login? Is there a catalogue, cutout or HiPS service, or an S3 bucket?

### Takeaway
Files and their metadata: yes. In my tests (programs 1055 and 1083) they needed no account or token, and the files come from the public S3 bucket `stpubdata`. STScI says these source catalogues will not be added to its catalogue searches. I found no cutout service and no HiPS tiles as of 23 December 2026.

### Cited Findings

**What works without login [live]**
- Base URL: `https://mast.stsci.edu/search/roman/api/v0.1/`, with `POST /search`, `GET /list_products`, `GET /get_product_dl_info` and `GET /retrieve_product`. The specification declares no authentication — [API specification](https://mast.stsci.edu/search/docs/roman_wfi_api_openapi.json)
- `/search` accepts a cone of up to 30′ and returns 5,000 rows by default. It finds files, not stars — [API specification](https://mast.stsci.edu/search/docs/roman_wfi_api_openapi.json)
- Example body, which returned 6 file sets **[live]**: `{"target":["250.4235 36.4613"],"radius":3,"radius_units":"arcminutes","conditions":[{"dataset_category":"skycell"},{"program":"1055"},{"optical_element":"F062"}]}` — [API specification](https://mast.stsci.edu/search/docs/roman_wfi_api_openapi.json)
- `/get_product_dl_info` returns `"type":"public","expires_at":null` and a plain URL such as `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1055/L4/…_cat.parquet` — [example](https://mast.stsci.edu/search/roman/api/v0.1/get_product_dl_info?product_name=r01055_p_v01001001001001_249p38x37y29_f213/r01055_p_v01001001001001_249p38x37y29_f213_cat.parquet)
- That way, without credentials, I downloaded a thumbnail and read byte ranges from L3 and L4 files in programs 1055 and 1083 — [example file](https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1055/L4/r01055_p_v01001001001001_249p38x37y29_f213_cat.parquet)
- I also sent requests with a foreign `Origin` header (example.org). [S3](https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1055/L4/r01055_p_v01001001001001_249p38x37y29_f213_cat.parquet) answered `Access-Control-Allow-Origin: *`, so a browser can read its files directly. [`/list_products`](https://mast.stsci.edu/search/roman/api/v0.1/list_products?dataset_ids=r01055_p_v01001001001001_249p38x37y29_f213) returned no such header and the `/search` preflight got a 400, so searches need the PHP proxy.
- An unfiltered cone is misleading: 20′ around M13 returns 38,018 file sets, starting with dark frames from program 1024. Filter by program and `dataset_category` — [MAST WFI API](https://mast.stsci.edu/search/docs/?urls.primaryName=roman_wfi_api)

**What is missing, and on what evidence**
- Source catalogues: prompt L4 files "will not be added to the MAST Catalogs Search interfaces" — [Prompt products](https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products/prompt-products). Queryable tables will come with the data releases, "no earlier than late 2027" — [Quick Start Guide](https://outerspace.stsci.edu/display/Roman/Quick+Start+Guide)
- Cutouts: "A dedicated cutout service based on Astrocut is currently under development" (page revised 18 Nov 2026, before the release; I found no later statement) — [Computational benchmarks](https://roman-docs.stsci.edu/data-handbook/roman-research-nexus/accounts-and-credit-allocations/computational-benchmarks)
- HiPS: I found no Roman survey in the CDS registry, where the same query does find Euclid. I checked no other registry **[live]** — [CDS MocServer](https://alasky.cds.unistra.fr/MocServer/query)

**Accounts, limits and official advice**
- A MyST account is needed for the Roman Research Nexus — [MAST announcement](https://archive.stsci.edu/blog/2026/12-Dec/roman-release.html).
- Web forms download up to 1 TB, and APIs are advised above 10 GB — [Quick Start Guide](https://outerspace.stsci.edu/display/Roman/Quick+Start+Guide)
- Because of the volume, "we do not recommend users download Roman data" — [Data access FAQ](https://roman-docs.stsci.edu/roman-news-hub/roman-data-access-faq)
- STScI confirms that the data are on AWS S3 but does not name the bucket — [Cloud access](https://roman-docs.stsci.edu/data-handbook/accessing-wfi-data/the-roman-archive-in-mast/cloud-access). The AWS open data registry shows no Roman entry — [AWS registry, STScI](https://registry.opendata.aws/collab/stsci/)
- For offline cutouts, the `astrocut` library reads ASDF from local paths, URLs or S3 URIs — [Astrocut docs](https://astrocut.readthedocs.io/en/latest/astrocut/index.html)
- For Python, astroquery 0.4.12 or later with `MastMissions(mission='roman_wfi')` — [Quick Start Guide](https://outerspace.stsci.edu/display/Roman/Quick+Start+Guide)

### Inferences
- The realistic route is offline: Python downloads chosen tiles or catalogues, reduces them to small files, and the site serves those. A live PHP proxy could search and fetch small files, but not process 0.5 GB ASDF images on shared hosting.
- Use `/get_product_dl_info` instead of building S3 paths by hand, because the path layout is not documented as stable.

### Gaps
- No rate limits or service guarantees appear in the pages read.
- No page I read asks for an account or token to search or download from MAST. That is an absence, not a written guarantee; the positive evidence is my live tests and the API specification.
- No finding here rests on the Roman Archive Manual, the MAST notebooks repository or the astroquery documentation, which the assignment suggested.
- Anonymous download was tested on programs 1055 and 1083 only. Every product I listed was marked `PUBLIC`.
- The AWS page announces 13 datasets but shows 11, so I cannot fully rule out a Roman entry.

## 4. Calibration caveats, known issues, planned reprocessing, licence and citation

### Takeaway
STScI offers these data for learning and testing, not as a finished product. Most amateur targets have at least part of their data taken before final focus, with degraded focus or with unstable pointing, although by my estimate those defects are too small to show at eyepiece scale. Files are overwritten without version numbers. I found no licence statement specific to Roman.

### Cited Findings

**Fitness for use**
- "None of the observations taken during commissioning represent Roman's full science potential", and data outside the curated list are "not recommended for use" — [STScI newsletter](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)
- "The recommended uses of commissioning data are to become familiar with Roman data and data products and to exercise and test pipelines and analysis workflows" — [Commissioning data considerations](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/commissioning-data-considerations)
- The telescope was refocused on 3, 8 and 12 October. The first adjustment cut the mean wavefront error from 89 to 54 nm, and "before final focus" means before 12 October — [Commissioning data considerations](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/commissioning-data-considerations)
- A 0.1 Hz pointing oscillation of up to about 15 mas was present from launch and became negligible by early December. It can make the pipeline flag good data as jumps — [Commissioning data considerations](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/commissioning-data-considerations)
- A thermal test on 1–5 November changed the wavefront, and temperatures were not back to normal until the evening of 5 November — [Commissioning data considerations](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/commissioning-data-considerations)
- A thin film of ice affects all commissioning data. In F062 and F087 it can change throughput by 10–15% — [Commissioning data considerations](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/commissioning-data-considerations)

**Conditions per amateur target**

| Target | Documented condition |
|---|---|
| M13, first epoch | before final focus; pointing oscillation up to 15 mas |
| M13, second epoch (the one with F062) | "significantly degraded wavefront quality" |
| Orion (M42, M43, NGC 1977, NGC 1980) | before final focus; same oscillation |
| NGC 300; NGC 1433 on 5–6 Nov | degraded, drifting focus after a thermal test |
| Kepler field snapshots (NGC 6791, NGC 6866, NGC 6819, NGC 6826) | first run partly streaked; second run up to 1.5 times blurrier |
| Gum 31 (NGC 3293, NGC 3324) | after final focus; oscillation up to 15 mas |
| NGC 1316, NGC 1317 | after final focus; oscillation suppressed |
| NGC 2506 | after final focus; oscillation up to 6 mas |
| LMC clusters (program 1006) | final focus; small pointing offsets in the first reads of each exposure |
| NGC 6451 and Galactic Centre, October mosaic (all their F062) | 7–12 Oct before final focus, 19–20 Oct at final focus; oscillation present |
| Same targets, September time series | before any focus adjustment; first epoch also unguided |
| NGC 6811 | 18 runs, 20 Sep–30 Nov: first seven before final focus (first two unguided), one on 6 Nov with degraded wavefront; oscillation up to 15 mas until 23 Oct |
| NGC 6543 (one stray image) | 21 Sep: unguided, before final focus |

Sources: [mosaics](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/image-mosaics-datasets), [time series](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/high-cadence-time-series-datasets), [performance](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/photometric-and-astrometric-performance-datasets), [deep imaging](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets/deep-imaging-and-spectroscopy-datasets)

**Known issues that matter here** — [WFI known issues, updated 22 Dec 2026](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- Ice on the detectors: with the current flats, a source's flux can drift by about 15% in the blue and 5% in the red — [WFI known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- Large, complex nebulosity can degrade the sky coordinates of an image, which is a risk for Orion and Gum 31 — [WFI known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- PSF photometry in the L2-based catalogues uses simulated PSFs without jitter — [WFI known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- A few L3 pixels next to very bright sources have negative weights and should be masked — [WFI known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- Separately, PNG previews exaggerate faint background and "should not be used as an indicator of data quality" — [Access known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-in-accessing-roman-data)

**Reprocessing**
- All data were processed uniformly with the 1 December calibration files — [STScI newsletter](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)
- Prompt files have no versions and "will be overwritten with each subsequent data reprocessing" — [Prompt products](https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products/prompt-products)
- Corrected flat and photometric files are due "as soon as possible" — [WFI known issues](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- Science operations start on 1 January 2027, and survey data will "quickly" supersede commissioning data — [STScI newsletter](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)

**Licence and citation**
- MAST's general policy: "Most data hosted at MAST are in the public domain" (CC0), with acknowledgement expected. The page does not mention Roman — [MAST data use](https://archive.stsci.edu/publishing/data-use)
- The Roman acknowledgement begins "This work is based [in part] on observations made with the NASA Nancy Grace Roman Space Telescope." Commissioning data must also cite their program IDs. Copy the full text from the page — [Roman citation guidelines](https://roman-docs.stsci.edu/roman-acknowledgements-and-citation-guidelines)

### Inferences
- For drawing at eyepiece scale, focus and pointing are probably not the obstacle. A 15 mas oscillation, or stars 1.5 times blurrier than normal, stay well under the roughly 1″ that the atmosphere usually allows, and a 15% flux drift is about 0.15 mag. File volume, having a single visible filter and files that change in place weigh more.
- Anything derived from these files should record the file name, download date and pipeline version, because the original may change in place.
- CC0 probably applies to Roman, as NASA mission data at MAST, but that is my reading of a general policy.

### Gaps
- No date for reprocessing the commissioning data was found.
- No photometric or astrometric accuracy figures appear in the pages read.
