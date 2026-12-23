# Roman: planned surveys, release timeline and technical fit for the eyepiece simulator

State of things on 23 December 2026. Each Roman finding carries a tag: **[plan]** survey design or schedule; **[pre-launch]** prediction, simulation or ground test; **[in-flight]** measured on orbit; **[policy]** official rule, notice or software documentation. Findings without a tag describe other missions or reference data. The simulator's three possible uses are (a) stars at runtime, (b) images of extended objects at runtime, and (c) offline high-resolution truth. The commissioning data release is covered by another researcher; papers based on it are cited here only for instrument performance.

## 1. Mission status as of December 2026: launch, end of commissioning, start of science operations

### Takeaway
Roman launched on 30 August 2026 and reached L2 on 8 December, but no notice had closed commissioning by 23 December. Science operations formally start on 1 January 2027.

### Cited Findings
- [policy] STScI's observing calendar is built on "Roman's August 30, 2026 launch date and a 90-day commissioning period" — [RDox, first two years](https://roman-docs.stsci.edu/roman-community-defined-surveys/roman-observations-in-the-first-two-years-of-science-operations)
- [in-flight] NASA's milestones: Wide Field Instrument (WFI) activated on 15 September, science commissioning entered on 22 October, instruments aligned on 13 November, coronagraph met its key goal on 22 December — [NASA Roman blog](https://science.nasa.gov/blogs/roman/)
- [in-flight] Roman arrived at L2 at 9 a.m. EST on 8 December 2026. The first images were released on 7 December and had been taken during commissioning — [NASA, 11 Dec 2026](https://science.nasa.gov/blogs/roman/2026/12/11/nasas-roman-completes-orbital-insertion-burn-arrives-at-l2/)
- [plan] "Science Operations will formally start on January 1, 2027, even if some science data might be collected before then" — [RDox data access FAQ](https://roman-docs.stsci.edu/roman-news-hub/roman-data-access-faq)
- [plan] In late December Roman continues commissioning "while also beginning to execute a small number of science observations", and is "anticipated to fully transition from commissioning activities to early science operations at the beginning of January 2027" — [STScI, 16 Dec 2026](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)

### Inferences
- 90 days after 30 August is 28 November, yet commissioning was still running on 16 December. The survey dates in section 2 rest on the 90-day assumption, so they may slip.

### Gaps
- No notice closing commissioning was found, nor confirmation that a core survey has started.
- STScI promises weekly schedules one week ahead; none covering January 2027 was found.

## 2. Survey footprints and schedule, and which visually observed objects they cover

### Takeaway
Roman will image many objects amateurs observe: M31 and M33, four nearby globulars, several bright southern galaxies, and much of the inner Milky Way, including eleven Messier objects by my own position test. Nearly all of this is near-infrared: F062, the bluest filter, is planned for far fewer of them, chiefly M31, M33, a few small nebula and cluster fields, and the Kepler field, where the same test places NGC 6811, NGC 6819 and the Blinking Planetary.

### Cited Findings

**High Latitude Wide Area Survey (HLWAS)**
- [plan] About 4,500 deg², or 12% of the sky. Wide tier: 2,199 deg² in F158 only. Medium tier: 2,283 deg² in F106, F129 and F158 plus grism. Deep tier: 19.2 deg² in COSMOS and XMM-LSS. No tier uses F062, and the footprint avoids the Galactic plane — [RDox HLWAS](https://roman-docs.stsci.edu/roman-community-defined-surveys/high-latitude-wide-area-survey). IPAC's page gives about 5,100 deg² instead — [IPAC](https://roman-docs.ipac.caltech.edu/roman-proposals-home/cycle-2-call-for-proposals/roman-observations/)
- [plan] Globulars listed in the footprint: NGC 288, Palomar 3, AM 1 and Eridanus (Medium); NGC 7099, NGC 7492, Palomar 12 and Laevens 1 (Wide) — [arXiv 2603.12981, Table 8](https://arxiv.org/html/2603.12981)
- [plan] Galaxies listed out to 10 Mpc include NGC 55, 247, 253, 300, 7793, 45 and 24 (Medium, south), NGC 3115 (Medium, north), and NGC 4594 and NGC 4517 (Wide, north). Local Group entries include the Sculptor, Fornax and Sextans dwarfs, IC 1613, WLM, and Sextans A and B — [arXiv 2603.12981, Tables 4–6](https://arxiv.org/html/2603.12981)

**High Latitude Time Domain Survey (HLTDS)**
- [plan] Two extragalactic fields, ELAIS-N1 and the Euclid Deep Field South. 180 days in total, mostly over two years at a 5-day cadence. The Wide imaging tier uses F062: 14.6 deg² in the north and 9.3 deg² in the south. The northern figure includes the central Deep tier fields, which have no F062 — [RDox HLTDS](https://roman-docs.stsci.edu/roman-community-defined-surveys/high-latitude-time-domain-survey)

**Galactic Bulge Time Domain Survey (GBTDS)**
- [plan] 1.7 deg² in six fields: five contiguous near l ≈ 0.5°, b ≈ −1.4°, and one on the Galactic Center. 438 days in ten seasons of about 72 days. F146 is taken every 12.1 minutes; F062 only as snapshots, three per season, 1,138 s each — [RDox GBTDS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-bulge-time-domain-survey)
- [plan] The survey-definition report found that "no known globular clusters are located within (or even situated nearby) the proposed GBTDS footprint" — [ROTAC report, p. 133](https://arxiv.org/pdf/2505.10574)

**Galactic Plane Survey (GPS, 700 h, a General Astrophysics Survey)**
- [plan] The wide-field part covers 691 deg² at about 60 s per exposure, with no F062. The disk runs from l = −79.0° to +50.1° at |b| ≤ 2° (to −2.5° around Carina) in F129, F158, F184 and F213. Two bulge blocks extend it to |b| = 6° for |l| ≤ 10°, in F129, F158 and F213 — [RDox GPS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey)
- [plan] F062 and F087 cover only 14.8 deg², in the time-domain and deep fields — [RDox GPS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey)
- [plan] Time-domain fields: Carina, NGC 6334/NGC 6357, W43, Serpens South/W40 and two Galactic Center fields. Deep pointings of 0.28 deg² each include "NGC 3324 (in the Carina Nebula)", NGC 5269/NGC 5281, NGC 6357, M17, Trumpler 35, W44 and W51 — [RDox GPS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey)
- [plan] Globulars in the footprint include NGC 6304, 6316, 6355, 6380, 6401, 6440, 6441, 6453, 6522, 6528, 6540, 6544, 6553 and 6626, plus the Terzan and Djorgovski clusters, Liller 1, HP 1 and Palomar 6 — [arXiv 2603.12981, Table 7](https://arxiv.org/html/2603.12981)
- [plan] The committee could not fit the requested catalogues of open clusters and star-forming regions, many of which lie off the plane — [GPS report, p. 29](https://arxiv.org/pdf/2511.07494)

**Cycle 1 General Astrophysics Surveys (five programmes, 1,456 h)**
- [plan] PID 2000 covers four globulars: M4, NGC 6397, NGC 104 (47 Tucanae) and NGC 5139 (omega Centauri). Each gets 2° × 2° "from the dense core to the extended tidal boundaries" in F087 and F158, aimed at V ~ 30 — [PID 2000 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2000/)
- [plan] PID 2002 covers M31 (50.5 deg²) and M33 (5.6 deg²), disks and inner halos, in F062 and F129, with a second F129 epoch at the end of the primary mission. Smaller areas get the other filters, a time-domain campaign and two deep fields — [PID 2002 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2002/)
- [plan] PID 2004 maps 97.1 deg² of the Kepler field in F062, F129 and F213 — [PID 2004 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2004/). PID 2001 is a deep extragalactic field near the north ecliptic pole — [PID 2001 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2001/). PID 2003 is a grism survey in the Chandra Deep Field South — [PID 2003 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2003/)
- [plan] The programme pages for 2000, 2002 and 2004 still showed status "Draft" on 23 December 2026 — [STScI, PID 2000](https://www.stsci.edu/roman-program-info/program/?program=2000)

**Calendar ("subject to change")** — all from [RDox, first two years](https://roman-docs.stsci.edu/roman-community-defined-surveys/roman-observations-in-the-first-two-years-of-science-operations)
- [plan] GBTDS: 12 February–24 April 2027, 16 August–27 October 2027, 12 February–25 April 2028.
- [plan] GPS wide-field: first epoch April–November 2027, second June–November 2028. Deep and time-domain fields: 2028.
- [plan] HLTDS: pilot from 7 January 2027, core cadence from June 2028.
- [plan] HLWAS: Deep tier by 10 February 2028; Medium and Wide only partial in the first two years.
- [plan] PID 2000 (globulars): complete by August 2028. PID 2002 (M31, M33): partial in the first two years. PID 2004 (Kepler field): half of its passes by June 2028.

### Inferences
- **Position test (mine).** I compared object centres from [OpenNGC](https://github.com/mattiaverga/OpenNGC) with the GPS limits above. Eleven Messier objects fall inside: M6, M7, M8, M16, M17, M18, M20, M21, M23, M24 and M28. Other bright ones include NGC 3372 (Carina Nebula), NGC 3532, NGC 6231, NGC 3293, NGC 3766 and IC 2944. M11, M22, M25, M26 and M62 fall just outside.
- Limits of that test: only centres were checked, and M23 sits 0.1° from the edge. Apart from M17 and M28, no Roman source fetched lists these Messier objects; the survey simply images the area they occupy.
- Within that list, M17 has a deep pointing in all filters, and the centre of NGC 3372 falls in the Carina time-domain field, which includes F062. The others get only F129 to F213, and M7, M23 and M28 lack F184.
- NGC 7099 is M30, NGC 6626 is M28 and NGC 4594 is M104 by standard cross-identification. M30 and M104 sit in the F158-only Wide tier.
- **Kepler field (same position test).** The [PID 2004 plan](https://www.stsci.edu/roman-program-info/download/roman/pdf/2004/) gives the centre of each of its 21 mosaics, 147′ × 144′ each. The open clusters NGC 6811 and NGC 6819 and the planetary nebula NGC 6826 (Blinking Planetary) fall well inside. NGC 6791 is about 0.1° from an edge and NGC 6866 may sit on one, depending on the rotation of the mosaics, which was not established. The plan names none of them.
- M32, M110 and NGC 604 should come with the M31 and M33 maps: they lie 0.4°, 0.6° and 0.2° from the centres of those galaxies.

### Gaps
- Counts of GPS globulars disagree. arXiv 2603.12981 says 38 in its abstract, 37 in section V, and 46 in its summary for the GPS and HLWAS together; its Table 7 has 43 rows by my count.
- The galaxy tables stop at 10 Mpc, and the irregular HLWAS outline was not tested against a catalogue. Other Messier or NGC galaxies inside it are not identified here.

## 3. When survey data and high-level products become public, and whether there is a proprietary period

### Takeaway
There is no proprietary period: images, mosaics and catalogues become public within days of each observation. Stable, versioned data releases are expected no earlier than late 2027.

### Cited Findings
- [policy] "All Roman data will be publicly available with no proprietary period for both CCS and GAS" (core community surveys and general astrophysics surveys). Calibrated images (L2) arrive about 2 days after downlink, mosaics (L3) about 5, catalogues (L4) about 7. Those L3 and L4 times do not apply to the GBTDS or to spectroscopy, which IPAC processes — [STScI, 16 Feb 2026](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-01/roman-delivering-data-that-unlocks-discovery)
- [policy] "Only prompt products will be available until the start of data releases, which are expected no earlier than late 2027" — [STScI, 16 Dec 2026](https://www.stsci.edu/contents/newsletters/2026-volume-43-issue-02/announcing-the-opening-of-the-nancy-grace-roman-space-telescope-data-archive)
- [policy] Release products come "approximately six months after all the necessary observations have been collected". Releases are survey-specific, and their details are "in active development" — [RDox data releases](https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products/data-releases)
- [policy] A prompt mosaic is a per-visit stack at native sampling. A release mosaic stacks everything, oversampled where dithering allows, and release catalogues add PSF-matched multi-band photometry searchable in MAST. L2 files are overwritten on reprocessing; release L3 and L4 are versioned — [RDox data releases](https://roman-docs.stsci.edu/data-handbook/wfi-data-levels-and-products/data-releases)
- [policy] STScI advises against bulk download: "due to Roman's high data volume we do not recommend users download Roman data but instead use the Roman Research Nexus". Archive searches can be scripted with Astroquery 0.4.12 or later — [RDox data access FAQ](https://roman-docs.stsci.edu/roman-news-hub/roman-data-access-faq)
- [policy] STScI's `astrocut` makes image cutouts from Roman files. One STScI page calls it "the Astrocut service" — [workflow page](https://github.com/spacetelescope/roman_notebooks/blob/main/markdown/workflows/wfi-data-analysis.md). The tutorial linked there runs it as a Python library in the user's own session. It accepts a temporary web address from MAST instead of a local file, and takes about 5 s for 100 cutouts on a small Nexus server — [cutouts notebook](https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/roman_cutouts/roman_cutouts.ipynb)

### Inferences
- Adding six months to the calendar in section 2, release-grade products would come around early 2029 for the PID 2000 globulars and mid-2029 for the two-epoch GPS. Prompt mosaics of the same fields would appear within about a week of each visit, from 2027.
- For offline truth (use c), prompt products may be enough if the file version is recorded. Anything published on a website is safer built on a versioned release.
- No hosted cutout service was found that the simulator could query live (uses a and b). The project could in principle run `astrocut` on a server of its own, but tiles or star lists prepared offline are the simpler route.

### Gaps
- No date or contents list was found for any specific data release.
- No hosted Roman cutout service was found. This is a null search result, not proof that none exists.

## 4. WFI bandpasses against Gaia G and Johnson V, and colour transformations

### Takeaway
F062, the bluest filter, spans 0.48–0.76 µm, so Roman sees green to red light but no blue. A published relation predicts F062 from Gaia colours; none to Johnson V was found, though one could be computed from published filter curves.

### Cited Findings
- [pre-launch] F062 covers 0.48–0.76 µm (nearest ground band: R) and F087 covers 0.76–0.977 µm (z). The remaining filters run from 0.927 to 2.30 µm. "The WFI does not include any narrow-band filters" — [RDox WFI quick reference](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/wfi-quick-reference)
- [pre-launch] F062 is centred at 0.620 µm and is 0.280 µm wide. On one detector its edges are 482 and 762 nm — [NASA WFI technical](https://science.nasa.gov/mission/roman-space-telescope/wfi-technical/)
- Reference wavelengths and ranges, in Å: F062 6291 (4634–7888) — [SVO F062](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=Roman/WFI.F062); Gaia G 6218 (3309–10382) — [SVO Gaia G](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=GAIA/GAIA3.G); Johnson V 5501 (4698–7204) — [SVO Johnson V](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=Generic/Johnson.V); Hubble ACS F606W 5922 (4634–7180) — [SVO F606W](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=HST/ACS_WFC.F606W)
- [pre-launch] Roman-STScI-000825 predicts Roman magnitudes from Gaia DR3. With BP and RP alone: F062 (AB) = RP + 0.17116 + 0.30045x + 0.084891x² − 0.0039733x³ − 0.00034576x⁴, where x = BP − RP in Gaia's Vega system (scheme B0, Table 9). The RMS error is 0.011 mag, against 0.191 mag using G alone — [Roman-STScI-000825](https://www.stsci.edu/files/live/sites/www/files/home/roman/documentation/technical-documentation/_documents/Roman-STScI%E2%80%93000825.pdf)
- [pre-launch] That report was written to choose guide stars. It finds highly reddened stars hard to predict and never mentions Johnson or Landolt photometry — [Roman-STScI-000825](https://www.stsci.edu/files/live/sites/www/files/home/roman/documentation/technical-documentation/_documents/Roman-STScI%E2%80%93000825.pdf)
- Gaia's documentation gives official polynomials between Gaia and Johnson-Cousins bands, meant as "a crude estimation of their photometry when transforming from one system to another" — [Gaia EDR3 documentation](https://gea.esac.esa.int/archive/documentation/GEDR3/Data_processing/chap_cu5pho/cu5pho_sec_photSystem/cu5pho_ssec_photRelations.html)
- [pre-launch] STScI's `synphot` can load Roman throughput curves — [RDox synphot](https://roman-docs.stsci.edu/simulation-tools/additional-simulation-tools/synphot-for-roman). The Custom Colors tool computes Roman, Gaia and Johnson magnitudes from model spectra — [arXiv 2608.04211](https://arxiv.org/abs/2608.04211)

**Where F062 is planned**

| Programme | Area with F062 |
|---|---|
| [HLWAS](https://roman-docs.stsci.edu/roman-community-defined-surveys/high-latitude-wide-area-survey) | none |
| [HLTDS Wide tier](https://roman-docs.stsci.edu/roman-community-defined-surveys/high-latitude-time-domain-survey) | about 12 deg² north (14.6 minus the 2.5 of the Deep tier, my subtraction) and 9.3 deg² south |
| [GBTDS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-bulge-time-domain-survey) | 1.7 deg², snapshots |
| [GPS wide-field](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey) | none of its 691 deg² |
| [GPS time-domain and deep fields](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey) | 14.8 deg² |
| [PID 2000, globular clusters](https://www.stsci.edu/roman-program-info/download/roman/pdf/2000/) | none (F087, F158) |
| [PID 2001, deep field](https://www.stsci.edu/roman-program-info/download/roman/pdf/2001/) | about 0.3 deg² |
| [PID 2002, M31 and M33](https://www.stsci.edu/roman-program-info/download/roman/pdf/2002/) | 50.5 + 5.6 deg² |
| [PID 2003, grism survey](https://www.stsci.edu/roman-program-info/download/roman/pdf/2003/) | none |
| [PID 2004, Kepler field](https://www.stsci.edu/roman-program-info/download/roman/pdf/2004/) | 97.1 deg² |

### Inferences
- The table adds up to about 191 deg², or 0.46% of the sky, if no areas overlap.
- Roman alone cannot give a star's visual colour, because none of its filters isolates blue light.
- Turning F062 into V needs the star's colour. Chaining the Gaia documentation's relations with scheme B0 gives V − F062 (AB) of about −0.2 at V−I = 0, +0.1 at 0.5, +0.3 at 1.0 and +0.5 at 1.5. This is my estimate, not a published relation.
- For nebulae, F062 mixes [O III] near 500 nm with H-alpha at 656 nm. A dark-adapted eye responds mainly to the first, so an F062 nebula image would overstate H-alpha. This rests on general knowledge, not on a Roman source.

### Gaps
- No published relation from F062 to Johnson V, or back to Gaia G, was found. This is a null search result.

## 5. Bright limits, overlap with visual magnitudes, and recovery of saturated stars

### Takeaway
In early commissioning images, stars saturated near magnitude 14.8 (AB) in F062, 15.8 in the very wide F146 and between 13.3 and 14.5 in the other filters; final focus may shift those limits. Stars at runtime (use a) fail for a simpler reason: F062 is planned for about 0.5% of the sky, and no Roman filter isolates blue light.

### Cited Findings
The three columns use different definitions and magnitude systems. They must not be compared directly.

| Filter | Pre-launch calculator, AB | GPS plan, about 60 s, Vega | In-flight, 60 or 67 s, AB |
|---|---|---|---|
| F062 | 15.47–15.62 | 15.59 | 14.8 |
| F087 | 15.03–15.12 | 14.93 | 14.5 |
| F106 | 15.00–15.14 | 14.75 | 14.3 |
| F129 | 14.83–14.97 | 14.30 | 14.3 |
| F146 | 16.01–16.14 | not listed | 15.8 |
| F158 | 14.65–14.77 | 13.78 | 14.0 |
| F184 | 13.83–13.96 | 12.78 | 13.3 |
| F213 | 13.59–13.72 | 12.38 | 13.5 |

- [pre-launch] Column 1: exposure-time calculator, exposure table IM_193_11. The limit is where the brightest pixel exceeds full well during the second resultant (a resultant is an averaged group of reads). Ranges span all 18 detectors — [RDox saturation page](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/understanding-roman-wfi-sensitivity-saturation-and-exposure-time), [figure data](https://roman-docs.stsci.edu/download/attachments/231503005/roman_sat_data.json?api=v2)
- [pre-launch] Column 2: saturation during the second resultant; the first resultant saturates for stars "slightly more than one mag brighter" — [RDox GPS](https://roman-docs.stsci.edu/roman-community-defined-surveys/galactic-plane-survey). The survey report's own table assumes a one-read first resultant and a two-read second — [GPS report, p. 56](https://arxiv.org/pdf/2511.07494)
- [in-flight] Column 3: "the magnitude at which half of the stars are saturated", in single commissioning exposures of the bulge. They were taken when "pointing stability, telescope focus, and high-precision guiding, were not yet in science-ready modes". The paper's text quotes 13.1–14.5 for filters other than F146, which does not match the 14.8 for F062 in its own Table 5 — [arXiv 2612.19240](https://arxiv.org/abs/2612.19240)
- [pre-launch] "Sources brighter than ∼17th magnitude will saturate WFI detector pixels in typical survey exposures". About 300,000 stars brighter than 15th magnitude lie in the bulge survey fields — [arXiv 2607.18419](https://arxiv.org/abs/2607.18419)
- [pre-launch] All 35 imaging tables start with one read of 3.16 s. The second resultant ends at 9.49 s in IM_60_6_S, IM_66_6 and the 107 s tables, and at 6.32 s in the calculator's IM_193_11 and in IM_1000_16, the table PID 2000 uses — [RDox imaging tables](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/wfi-multiaccum-ma-tables/imaging-multiaccum-tables)

**Recovering brighter stars**
- [pre-launch] A pixel that saturates in the third resultant or later is only partly lost, but "only the unsaturated portion of the ramp can be used for scientific analysis" — [RDox saturation page](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/understanding-roman-wfi-sensitivity-saturation-and-exposure-time)
- [pre-launch] In the 60 s GPS table, bright stars get "an effective exposure time of only a few seconds" (p. 48). Fluxes of saturated stars may be estimated by fitting the PSF outside the saturated core (p. 56) — [GPS report](https://arxiv.org/pdf/2511.07494)
- [pre-launch] A 2014 simulation of the bulge survey found that stars filling the central pixel in the first read "still produce excellent astrometry and photometry" from the PSF wings. It predicts relative photometry of about 0.7 mmag at H = 14 and 0.1 mmag at H = 8 (Vega). The authors warn that "even very subtle systematics may be the ultimate limit" — [arXiv 1410.7395](https://arxiv.org/abs/1410.7395)
- [pre-launch] Ground tests show that pixels next to a saturated one become non-linear. Without a calibration for this, their later reads must be dropped, which "severely limits the photometric precision" — [arXiv 2607.18419](https://arxiv.org/abs/2607.18419)
- [in-flight] Saturated stars are measured from their unsaturated pixels and flagged, with up to 50% larger uncertainty. "Saturated star photometry has not yet been perfected in real Roman data" — [arXiv 2612.19240](https://arxiv.org/abs/2612.19240)

### Inferences
- In visual terms, the in-flight F062 limit is about V = 14.6 for a blue star and 15.3 for a red one (V−I of 0 and 1.5). For F087 it is about 14.0 to 15.7. This uses my conversion from section 4.
- Final focus should put more light in a star's central pixel, so the limits in science images should sit at somewhat fainter magnitudes than column 3. By how much is not known.
- Without good photometry of saturated stars, Roman offers at most the faintest magnitude or so of the range V < 16, and only where F062 or F087 is observed. Gaia already covers that range over the whole sky.
- The "no" for use (a) does not depend on the bright limit. F062 is planned for about 0.5% of the sky (section 4), and no Roman filter isolates blue light, so Roman could not supply visual colours even for stars it measures well.
- The infrared filters reach brighter blue stars, to about V = 11.7 in F213 for an A0 star by my estimate, but an infrared magnitude does not give a usable V.
- In the four PID 2000 clusters, the red giants will probably saturate their central pixels. Horizontal branches there lie at V = 12.9 to 14.5 (project copy of the Harris catalogue, `mapa/datos/harris_mwgc.dat`), and the giants are brighter still. Omega Centauri's branch, at 14.5, is close enough to the F087 limit that part of it may escape.
- That comparison is rough. Column 3 comes from 60 and 67 s exposures, while PID 2000 uses IM_1000_16, whose second resultant ends earlier. If that resultant sets the limit, PID 2000 could reach stars about 0.4 mag brighter (my estimate). Whether saturated giants can still be measured well from the PSF wings is untested in flight.
- Converted to AB with SVO's Vega zero points (offsets from 0.15 mag in [F062](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=Roman/WFI.F062) to 1.83 mag in [F213](https://svo2.cab.inta-csic.es/theory/fps/fps.php?ID=Roman/WFI.F213)), the GPS plan limits are 0.7 to 1.1 mag fainter than the in-flight ones. The definitions differ, so this gap is not a measured loss.

### Gaps
- No in-flight test shows how bright a star Roman can measure accurately. The 2014 figures are simulated relative precision, not absolute magnitudes.

## 6. Pixel scale, PSF, depth, crowded fields, and background subtraction around large objects

### Takeaway
Roman's 0.11″ pixels are twice as coarse as those of Hubble's ACS, so what it adds is area (cluster outskirts, bulge globulars, M31 and M33), not sharper cluster cores. For extended objects (use b), its pipeline evens out sky levels between images, and the documentation warns that a large galaxy or nebula can be taken for sky.

### Cited Findings

**Sampling and depth**
- [pre-launch] 0.11″ per pixel, 0.281 deg² per pointing, 18 detectors, 2.4 m mirror. Predicted PSF width (FWHM): 58 mas in F062, 128 mas in F158, 169 mas in F213 — [RDox WFI quick reference](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/wfi-quick-reference)
- [in-flight] Measured on public mosaics at 55 mas per pixel, from exposures of 26–27 October 2026 taken after final focusing: FWHM 0.152″ in F062 and 0.203″ in F213. The real PSFs are 10–15% less concentrated than the simulated ones, most of all at short wavelengths; the core widths are similar, and the difference is extra light in the wings — [arXiv 2612.35053](https://arxiv.org/html/2612.35053)
- Hubble's ACS/WFC averages 0.05″ per pixel — [ACS Instrument Handbook](https://hst-docs.stsci.edu/acsihb/chapter-7-observing-techniques/7-7-acs-apertures)
- [pre-launch] F062 5σ point-source depth: 24.77 AB in 57 s — [NASA WFI technical](https://science.nasa.gov/mission/roman-space-telescope/wfi-technical/); 27.97 AB in 1 h — [RDox WFI quick reference](https://roman-docs.stsci.edu/roman-instruments/the-wide-field-instrument/observing-with-the-wfi/wfi-quick-reference)
- [in-flight] PSF models differ between detectors by up to 10% of the peak, most in the bluest filters. Absolute calibration is no better than about 0.04 mag. These data predate final focus and pointing — [arXiv 2612.19240](https://arxiv.org/abs/2612.19240)

**Crowded fields**
- [in-flight] In the bulge, "crowding, not photon noise, sets the detection limit" in F146 and F213. In a single 60 s F062 exposure the star counts peak at 22.5 AB and fall to half at 22.9 — [arXiv 2612.19240](https://arxiv.org/abs/2612.19240)
- [in-flight] Single F146 exposures average log N = 5.436 detections per detector. No artificial-star completeness test has been done — [arXiv 2612.19240](https://arxiv.org/abs/2612.19240)
- [pre-launch] For |l| < 5°, |b| < 2° the GPS expects more than one source per ten pixels, "making source confusion—and not sensitivity—the limiting consideration" — [GPS report, p. 30](https://arxiv.org/pdf/2511.07494)
- Gaia's crowding limits are 1,050,000 sources per deg² for astrometry and 750,000 for BP/RP. In some dense clusters its completeness at G = 18 is close to zero — [arXiv 2208.09335](https://arxiv.org/html/2208.09335v2)
- Gaia DR4 adds a crowded-field catalogue for nine regions, including 47 Tucanae, omega Centauri, M4 and M22. In globulars above 10⁷ sources per deg² it adds many stars as bright as G = 18 and is "fairly complete down to G=20" — [arXiv 2612.03488](https://arxiv.org/html/2612.03488)
- Hubble's ACS survey imaged the inner 3.5′ × 3.5′ of 26 globulars in F606W and F814W and is "essentially complete down to magnitude 25" — [arXiv 2208.09335](https://arxiv.org/html/2208.09335v2)

**Background and extended objects**
- [policy] The sky-matching step warns: "True background may not be present at all in some images, in which case the computed 'sky' may be the surface brightness of a large galaxy, nebula, etc." For images with "large, diffuse sources" it recommends the `match` method, which evens out levels between overlapping images; the sky value it reports "does not necessarily include the true total sky level". The step does not subtract the sky by default, but the mosaicking step then subtracts the computed level from every input — [romancal skymatch](https://roman-pipeline.readthedocs.io/en/latest/roman/skymatch/description.html). `match` is also the default — [skymatch arguments](https://roman-pipeline.readthedocs.io/en/latest/roman/skymatch/arguments.html)
- [pre-launch] An STScI study on 2MASS images of M31, M33, M22 and M100 calls mosaics of bright extended objects "notoriously challenging to make". On M31, the skymatch method left a visible difference in background level between the two sides, and the report recommends a different method. The pipeline "only considers sky background matching for skycells", which are about the size of one detector — [Roman-STScI-000892](https://www.stsci.edu/files/live/sites/www/files/home/roman/documentation/technical-documentation/_documents/roman-stsci-000892.pdf)
- [in-flight] Two December papers added their own background step to the public mosaics. One cut the background RMS by up to ten times — [arXiv 2612.35053](https://arxiv.org/html/2612.35053). The other masked sources "to minimise the amount of flux lost from extended galaxies through the background subtraction" — [arXiv 2612.22850](https://arxiv.org/html/2612.22850)
- [in-flight] STScI's known issues: complex nebulosity can degrade the astrometric alignment of L2 images, and the flux measured for one source can vary over time by about 15% in the blue and 5% in the red. STScI traces the second problem to its flat-field files, which it plans to replace — [RDox known issues, 22 Dec 2026](https://roman-docs.stsci.edu/roman-news-hub/known-issues/known-issues-for-wfi-exposure-level-data-products)
- [policy] Mosaics are calibrated in surface brightness (MJy/sr) — [RDox mosaic pipeline](https://roman-docs.stsci.edu/data-handbook/roman-wfi-data-pipelines/mosaic-pipeline)

### Inferences
- 10^5.436 is about 273,000 detections on 0.0156 deg², or roughly 1.7 × 10⁷ per deg². That is about 17 times Gaia's nominal limit, so Roman is a real step up on Gaia in dense fields.
- For cluster cores in visual light, Hubble remains the better truth: finer pixels, a filter closer to V, and data that already exist. Gaia DR4's crowded-field catalogue covers three of the four PID 2000 clusters, plus M22, and is worth checking first.
- M31 is larger than a WFI pointing, which is the case the sky-matching warning describes. Any Roman mosaic of it would need its background checked before being used for surface brightness.
- The predicted F062 width (58 mas) and the measured one (0.152″) cannot be compared: the second comes from mosaics resampled from 0.11″ pixels. The paper's like-for-like result is the 10–15%.
- **The three uses.** (a) Stars at runtime: no, because of sky coverage and the missing blue filter. (b) Extended objects at runtime: not as they come. M31 and M33 in F062 are the best candidates, after a background check and an offline conversion to V. (c) Offline truth: promising for faint and unresolved stars in cluster outskirts, bulge globulars, M31 and M33. It is unproven for the bright stars an observer resolves, which will probably saturate. Outside M31 and M33 nearly all of it is in F087 or redder filters, so counts by V magnitude would need a conversion.

### Gaps
- No in-flight Roman photometry of a globular cluster core was found.
- No test of the Roman background step on real Roman images of a large galaxy or nebula was found.

## 7. Data rights and licence for reuse on a public website

### Takeaway
Reuse on a public website looks permitted: MAST states that most of its holdings are CC0 under NASA policy, with acknowledgement expected. No page found states a licence for Roman data by name.

### Cited Findings
- [policy] "Most data hosted at MAST are in the public domain. Per NASA policy, they are licensed under CC0 and therefore do not have restrictions on use" — [MAST data use](https://archive.stsci.edu/publishing/data-use)
- [policy] High-level science products contributed by the community are CC BY 4.0: the creators and MAST must be credited — [MAST data use](https://archive.stsci.edu/publishing/data-use)
- [policy] Roman's requested credit begins "This work is based [in part] on observations made with the NASA Nancy Grace Roman Space Telescope" and names MAST, AURA, contract NAS5-26555, the survey and its programme ID — [RDox acknowledgements](https://roman-docs.stsci.edu/roman-acknowledgements-and-citation-guidelines)
- [policy] STScI claims no copyright on its site material unless stated, and asks for credit to NASA and STScI — [STScI copyright](https://www.stsci.edu/copyright)
- [policy] NASA images are generally not copyrighted in the United States and may be used on web pages, with credit and without implying endorsement. Third-party material is marked and needs its owner's permission — [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)
- [policy] STScI's December newsletter says, under its Help Desk heading, that "new Terms of Service have been published". It does not say whether they cover data reuse — [STScI, December 2026](https://www.stsci.edu/contents/news/roman/2026/roman-science-operations-center-newsletter-december)

### Inferences
- "No proprietary period" is about access, not licence. CC0 for Roman mission products follows from MAST's general statement, which says "most", not "all".

### Gaps
- No Roman-specific licence statement was found.
- The [Terms of Service page](https://stsci.service-now.com/kb_view.do?sysparm_article=KB0015399) is on STScI's help-desk system and redirects to a login. Its contents are unknown, and it may not concern data at all. The archive help desk (archive@stsci.edu) could confirm the licence before derived images are published.
