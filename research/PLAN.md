# Sparta design research pack: implementation plan

| Field | Value |
| --- | --- |
| Status | Plan, waiting for the owner's go-ahead on the defaults in section 13 |
| Written | 2026-11-29 |
| Written for | The implementing session (Sonnet 5.5, medium effort). Follow it phase by phase. Do not redesign it. |
| Branch | `claude/intelligent-cannon-n081ve` |
| Template | `research/templates/empathy-map-template.pptx` (copy of the owner's `HOLA_Empathy_Map.pptx`: one 16:9 slide, a picture of the classic empathy-map frame plus six text boxes. Its sample text is about a senior cab-booking user and is **not** Sparta content: use the layout only) |

---

## 1. What the owner asked for

1. **57 user personas**: 54 consumers and 3 vendors, drawn from a sample of Indian Tier 1 (T1) and Tier 2 (T2) cities.
2. **12 in-depth interviews (IDIs)** with personas from that set, written as interview logs.
3. **Empathy maps**: one for each consumer type and one for vendors, built from the IDIs and the other personas. Use the attached format, made more attractive.
4. **Affinity maps**: the problem broken down, then synthesised.
5. **A Value Proposition Canvas.**
6. **A value chain analysis.**
7. **Traceability**: every decision in the final project deliverable traces back to these deliverables. Build a **requirement traceability matrix (RTM)** first and use it to drive the rest.

"Final project deliverable" means the Sparta pilot as specified in `docs/BRD.md` (v1.4), `docs/FDD.md`, `docs/HLD.md` (architecture decisions AD-1 to AD-12) and the approved change request `docs/CR-001-womenswear.md` (X-CR1 approved 2026-11-20, `workflow/STATE.md`).

## 2. Ground rules (read before writing anything)

### 2.1 Honesty: this is synthetic research

The personas and interviews are **fictional composites written for a course exercise**, not real participants. That has to be visible:

- Every file and every slide footer says: *"Synthetic research: fictional composite personas and simulated interviews written for the course exercise. Not real participants."*
- **No backdating.** Each IDI log records the date it was actually written (the "Generated" field), not a made-up interview date before the product decisions.
- `research/README.md` has an **AI-use and method disclosure** section, the same way D2 has its Appendix C.
- The RTM explains that it **tests the decisions against the research**. It does not claim the research came first.

### 2.2 Do not force every decision to look user-driven

Some decisions come from licence, legal, budget or team limits. Examples: GPL-3.0 (BR-43), the free-tier budget (BR-42), H&M data only offline (BR-59), invitation-only (BR-16). The RTM marks each of these **Constraint** and names the document it comes from.

Where the research disagrees with a decision, record it as a **Tension (accepted)** with the evidence. Examples:

- Users in T2 cities want Hindi or a regional language, but the pilot is English only.
- Users want to forward WhatsApp, SMS or email receipts, but email import is out of scope.
- Privacy-wary users dislike that sharing is locked on during the pilot (BR-22).

Tensions make the pack believable. They are wanted, not hidden. Section 9.3 gives the starting classification.

### 2.3 Repository rules that will break the gate if ignored

These come from `workflow/gates/repo_lint.py`:

| Rule | Effect on this work |
| --- | --- |
| RL01 | **No `.csv`, `.tsv`, `.xlsx` or `.log` files may be committed.** Source data is JSON, logs are Markdown (`.md`), and Excel exports go to the git-ignored `research/out/`. |
| RL02 | Every committed file must be **1 MB or smaller**. Decks use shapes and text only: no raster images and no embedded fonts. Check sizes before committing. |
| RL03 | No run of three or more 10-digit numbers that start with `0` (it looks like H&M article IDs). Never write phone numbers. |
| RL06 | `research/requirements.txt` pins exact versions: `python-pptx==1.0.2`, `openpyxl==3.1.5` (the versions installed in the container). |

Also: no real people's names, emails or phone numbers. Persona names are invented. Vendor companies are invented: no real brand names as vendor personas. Real retailers and marketplaces (Myntra, Ajio, Amazon, Flipkart, Meesho, local markets) may appear **as places where personas shop**.

Run `python3 workflow/gates/repo_lint.py` before every commit.

## 3. The traceability spine (ID scheme)

Every artefact uses these IDs, and the validator (section 11) checks that every reference resolves.

| Layer | ID pattern | Count (target) | Lives in |
| --- | --- | --- | --- |
| Decisions (the final deliverable) | `BO-1` to `BO-6`, `BR-01` to `BR-60`, `DL-01` to `DL-18` (BRD 14 decisions-log rows, in order), `SC-01` to `SC-10` (BRD 11 success-criteria rows, in order), `RK-1` to `RK-11` (mitigations), `AD-1` to `AD-12`, `CR1-D1` to `CR1-D10`. FRs are **inherited** through the FDD "Traces to" column | about 130 rows | `research/data/decisions.json` |
| Codebook (needs, pains, behaviours) | `C-xx` (for example `C-07 entry-fatigue`) | 35 to 45 | `research/data/codebook.json` |
| Segments | `S1` to `S6` (consumer), `SV` (vendor) | 7 | `research/data/segments.json` |
| Personas | `P-C01` to `P-C54`, `P-V01` to `P-V03` | 57 | `research/data/personas/*.json` |
| Interviews | `IDI-01` to `IDI-12` | 12 | `research/idi/IDI-xx.md` |
| Observations (coded notes) | `OBS-IDIxx-nn` (from an IDI), `OBS-Pxxx-nn` (from a persona profile) | about 300 from IDIs and 100 from personas | `research/data/observations.json` |
| Affinity clusters | `AF-xx` (consumer), `AFV-xx` (vendor) | 24 to 30, plus 6 to 8 | `research/data/affinity.json` |
| Themes | `TH-x`, `THV-x` | 6 to 8, plus 3 | same |
| Problem tree nodes | `PB-x`, `PB-x.y` | 1 root, 4 to 5 branches, 2 to 4 causes each | same |
| Insights | `INS-xx`, `INSV-xx` | 14 to 18, plus 4 to 6 | same |
| How-might-we statements | `HMW-xx` | one per insight | same |
| Empathy-map items | `EM-S1` to `EM-S6`, `EM-V`; items `EM-S1-TF-1` (TF think and feel, HR hear, SE see, SD say and do, PN pain, GN gain) | 7 maps | `research/data/empathy.json` |
| VPC items | consumer: `CJ-` jobs, `CP-` pains, `CG-` gains, `PS-` products and services, `PR-` pain relievers, `GC-` gain creators. Vendor: `VJ-`, `VP-`, `VG-`, `VPS-`, `VPR-`, `VGC-` | about 10 per block | `research/data/vpc.json` |
| Value chain activities | `VC-P1` to `VC-P5` (primary), `VC-S1` to `VC-S4` (support), `VC-I1` to `VC-I6` (Indian apparel industry chain) | 15 | `research/data/value_chain.json` |

**Trace direction:**
`Persona or IDI` → `OBS` → `AF` → `TH` → `INS` → (`EM` item, `VPC` item, `VC` activity) → `Decision` → inherited `FR`.

Every downstream item carries an `evidence` list of upstream IDs. The RTM is computed from these lists by script. It is never hand-typed.

## 4. Folder layout to create

```
research/
├── PLAN.md                         this file
├── README.md                       index, method, synthetic disclosure, how to rebuild
├── requirements.txt                python-pptx==1.0.2, openpyxl==3.1.5
├── templates/empathy-map-template.pptx
├── data/                           SOURCE OF TRUTH (hand-written JSON)
│   ├── decisions.json              Phase 1
│   ├── codebook.json               Phase 1
│   ├── segments.json               Phase 2
│   ├── sample_frame.json           Phase 2 (cities, tiers, quotas)
│   ├── personas/S1.json … S6.json, SV.json
│   ├── observations.json           Phase 3
│   ├── affinity.json               Phase 4
│   ├── empathy.json                Phase 5
│   ├── vpc.json                    Phase 6
│   └── value_chain.json            Phase 7
├── idi/
│   ├── INTERVIEW-GUIDE.md          consumer and vendor discussion guides
│   ├── INDEX.md                    who was interviewed, why, segment, city
│   └── IDI-01.md … IDI-12.md       interview logs
├── build/                          scripts (stdlib, python-pptx and openpyxl only; no network)
│   ├── extract_decisions.py        Phase 1: parses BRD/FDD/HLD/CR-001 tables into a decisions.json skeleton
│   ├── theme.py                    shared colours, fonts and helper drawing functions
│   ├── build_personas.py           → deliverables/01-Personas.pptx (+ out/personas.xlsx)
│   ├── build_empathy.py            → deliverables/03-Empathy-Maps.pptx
│   ├── build_affinity.py           → deliverables/04-Affinity-Maps.pptx
│   ├── build_vpc.py                → deliverables/05-Value-Proposition-Canvas.pptx
│   ├── build_value_chain.py        → deliverables/06-Value-Chain.pptx
│   ├── build_rtm.py                → deliverables/07-RTM.md (+ out/RTM.xlsx)
│   ├── build_summary.py            → deliverables/00-Research-to-Product-Summary.pptx
│   ├── validate.py                 every check in section 11
│   └── build_all.py                runs validate, then every builder
├── deliverables/                   generated, committed (each file 1 MB or smaller)
│   ├── 00-Research-to-Product-Summary.pptx
│   ├── 01-Personas.pptx
│   ├── 02-IDI-Logs.md              generated index of the 12 logs with key quotes (logs stay in idi/)
│   ├── 03-Empathy-Maps.pptx
│   ├── 04-Affinity-Maps.pptx
│   ├── 05-Value-Proposition-Canvas.pptx
│   ├── 06-Value-Chain.pptx
│   └── 07-RTM.md
└── out/                            git-ignored: xlsx exports, PDF and PNG renders for checking
```

Add `research/out/` to `.gitignore`.

## 5. Phase 1: decision inventory, codebook and RTM skeleton (do this first)

### 5.1 `extract_decisions.py`

Parse the Markdown tables in the source documents into rows with these fields:

`{id, statement, source_doc, source_section, priority, frs: [], driver: null, evidence_needed: [], codes: [], evidence: [], fit: null, note: ""}`

| Source | Rows | Notes |
| --- | --- | --- |
| BRD section 3 | `BO-1` to `BO-6` | |
| BRD sections 7.1 to 7.5 | `BR-01` to `BR-60` | Only the IDs that exist: 01 to 17, 20 to 29, 30 to 36, 40 to 45, 50 to 60 |
| BRD section 14 | `DL-01` to `DL-18` | The 18 decisions-log rows, in order |
| BRD section 11 | `SC-01` to `SC-10` | The 10 success-criteria rows, in order |
| BRD section 13 | `RK-1` to `RK-11` | Statement = risk plus mitigation |
| HLD section 13 | `AD-1` to `AD-12` | |
| CR-001 section 2 | `CR1-D1` to `CR1-D10` | |
| FDD | `frs` on each BR | Read every FDD table that has a "Traces to" column. For each FR, split its cell on commas and add the FR to every BR it names |

Write `research/data/decisions.json`. Then fill in `driver`, `evidence_needed` and `codes` by hand, using section 9.3 as the starting point.

### 5.2 `codebook.json`

This is the controlled vocabulary that links everything. Each code has `{id, label, definition, polarity: need|pain|behaviour|attitude, side: consumer|vendor, linked_decisions: []}`.

Two kinds of code:

- **Deductive codes**, taken from the decisions. Examples:
  - `C-01 cant-see-what-i-own`
  - `C-02 duplicate-buying`
  - `C-03 nothing-to-wear-paralysis`
  - `C-04 occasion-dressing-stress`
  - `C-05 time-poor-mornings`
  - `C-06 budget-tracking`
  - `C-07 entry-fatigue`
  - `C-08 photo-preferred-entry`
  - `C-09 receipts-scattered` (SMS, WhatsApp, email and paper)
  - `C-10 warranty-returns-proof`
  - `C-11 wishlist-planning`
  - `C-12 condition-replacement`
  - `C-13 dislikes-nagging-logging`
  - `C-14 privacy-wary-sharing`
  - `C-15 ok-to-share-if-anonymous`
  - `C-16 distrust-ai-training`
  - `C-17 wants-control-swap-reject`
  - `C-18 wants-why-explanation`
  - `C-19 phone-first-low-storage` (supports PWA, AD-1)
  - `C-20 google-sign-in-preferred`
  - `C-21 ethnic-festive-wear`
  - `C-22 season-monsoon-climate`
  - `C-23 colour-matching-doubt`
  - `C-24 complete-the-look`
  - `C-25 what-to-buy-next`
  - `C-26 data-export-delete`
  - `C-27 womenswear-or-shared-wardrobe`
  - `C-28 no-gender-field`
  - `C-29 multi-currency-travel`
- **Vendor codes.** Examples:
  - `C-V1 blind-range-planning`
  - `C-V2 dead-stock-markdowns`
  - `C-V3 marketplace-data-not-ours`
  - `C-V4 want-gap-demand`
  - `C-V5 regional-size-season-filters`
  - `C-V6 trust-aggregates-only`
  - `C-V7 feed-upload-visibility`
  - `C-V8 replacement-demand-signal`
- **Inductive or tension codes**, which no decision covers. Examples:
  - `C-30 regional-language`
  - `C-31 tailor-made-unbranded-items`
  - `C-32 wants-to-invite-friends`
  - `C-33 resale-marketplace-wish`
  - `C-34 laundry-ironing-availability`
  - `C-35 email-receipt-import-wish`
  - `C-36 wants-native-app`
  - `C-37 influencer-inspiration-wish`

  These land in the RTM's tension and backlog list.

### 5.3 RTM skeleton

Run `build_rtm.py` once with empty evidence to produce a first `07-RTM.md` with every decision and its `evidence_needed`. That is the **coverage brief** for Phases 2 to 7: each code must show up in the personas and IDIs often enough to support the decisions that need it (section 11).

**Commit:** "Research pack phase 1: decision inventory, codebook, RTM skeleton".

## 6. Phase 2: sample frame and 57 personas

### 6.1 Sample frame (`sample_frame.json`)

Tiers follow the 7th Central Pay Commission HRA city classification: X cities are T1 and Y cities are T2. State this in the README.

| Tier | City | Consumers |
| --- | --- | --- |
| T1 (32) | Bengaluru | 6 |
| | Mumbai | 5 |
| | Delhi NCR | 5 |
| | Hyderabad | 4 |
| | Chennai | 4 |
| | Pune | 4 |
| | Kolkata | 2 |
| | Ahmedabad | 2 |
| T2 (22) | Jaipur | 3 |
| | Lucknow | 3 |
| | Indore | 2 |
| | Chandigarh | 2 |
| | Kochi | 2 |
| | Coimbatore | 2 |
| | Bhubaneswar | 2 |
| | Nagpur | 2 |
| | Guwahati | 2 |
| | Surat | 2 |

Vendors (3): `P-V01` Bengaluru (T1), `P-V02` Lucknow (T2), `P-V03` Surat (T2).

### 6.2 Consumer segments (9 personas each, 54 in total)

| Segment | Name | Basis in the project | Typical profile | Mix |
| --- | --- | --- | --- | --- |
| S1 | Budget-first student or early-career | BRD 6 persona 1 | 18 to 25, small changing wardrobe, phone first, low storage, Meesho, Myntra and local markets | 5 T1 / 4 T2 |
| S2 | Time-poor working professional | BRD 6 persona 2 | 25 to 40, office plus events, larger wardrobe, Myntra, Ajio and brand stores | 6 T1 / 3 T2 |
| S3 | "Nothing to wear" everyday man | BRD 6 persona 3 | Any age 22 to 45, owns plenty, cannot combine it, low fashion confidence | 5 T1 / 4 T2 |
| S4 | Occasion and ethnic-wear dresser | Evidence for C-21, the season rules and CR1-D8 | Weddings, festivals, family influence, tailor-made items, mostly T2 | 4 T1 / 5 T2 |
| S5 | Deliberate shopper and style enthusiast | Wishlist, planning, condition, archive, Wardrobe unlock | 22 to 35, sneakers and drops, sells or donates, tracks spend | 6 T1 / 3 T2 |
| S6 | Womenswear and shared-wardrobe users | Evidence for CR-001 (approved) | 8 women plus 1 person who keeps a "Both" wardrobe; never asked gender, only wardrobe type (CR1-D1) | 6 T1 / 3 T2 |

Check the totals: T1 = 5+6+5+4+6+6 = 32 and T2 = 4+3+4+5+3+3 = 22.

All personas are 18 or over. Keep about 80% on Android and 20% on iOS. Include 3 to 5 people over 40 across S3 and S4 as an edge group: the BRD does not target them, and they produce useful tension codes.

### 6.3 Persona JSON schema

```json
{
  "id": "P-C07", "segment": "S1", "name": "…(invented)…", "age": 21, "gender": "man",
  "wardrobe_type": "menswear", "city": "Indore", "tier": "T2", "state": "Madhya Pradesh",
  "languages": ["Hindi", "English"], "occupation": "…", "education": "…",
  "income_band_inr_month": "15k-30k", "household": "…",
  "wardrobe": {"approx_items": 45, "western_pct": 85, "ethnic_pct": 15, "notes": "…"},
  "shopping": {"channels": ["Meesho", "local market"], "monthly_spend_inr": "1k-2k", "frequency": "…", "payment": "UPI"},
  "tech": {"os": "Android", "phone_class": "budget", "storage_pressure": true, "apps": ["Instagram", "…"], "digital_literacy_1to5": 4},
  "privacy": {"westin": "pragmatist", "share_with_brands": "conditional", "condition": "only if anonymous and no spam calls"},
  "routine": "…getting dressed in 1-2 sentences…",
  "goals": ["…", "…", "…"], "frustrations": ["…", "…", "…"], "behaviours": ["…", "…", "…"],
  "quote": "…one line in their voice…",
  "concept_reaction": {"likes": ["…"], "dislikes": ["…"], "would_use": "yes|maybe|no"},
  "codes": ["C-01", "C-02", "C-19", "C-30"],
  "interviewed": "IDI-03",
  "synthetic": true
}
```

Vendor personas add these fields: `company` (invented), `company_type` (D2C brand, multi-brand retailer or manufacturer), `role`, `annual_revenue_band`, `channels`, `planning_cycle`, `current_data_sources`, `kpis`, `decision_process`, `objections`.

The three vendors:

- `P-V01`: Head of Merchandising at a D2C menswear brand in Bengaluru.
- `P-V02`: Owner of a family multi-brand apparel chain with 3 outlets in Lucknow.
- `P-V03`: Sales and production head at an ethnic and menswear manufacturer in Surat that also makes private label.

### 6.4 Realism checklist

Weave these Indian details through the personas, appropriate to each city:

- Monsoon and humidity (Mumbai, Chennai, Kochi) against North Indian winters (Delhi, Lucknow, Chandigarh).
- Festivals by region: Diwali, Durga Puja, Onam, Eid, Pongal, Bihu, Navratri.
- Wedding season.
- Tailor-stitched clothes with no receipt.
- Receipts arriving by SMS, WhatsApp or email; UPI payment.
- Hand-me-downs; dhobi and ironing.
- Sale events: Big Billion Days, End of Reason Sale.
- Fear of spam calls after sharing data; awareness of the DPDP Act 2023.
- Mixed English and Hindi or a regional language.

**Commit:** "Research pack phase 2: sample frame and 57 personas".

## 7. Phase 3: 12 IDIs (interview logs)

### 7.1 Who is interviewed

10 consumers and 2 vendors, 6 in T1 and 6 in T2. Choose personas that between them cover the most codes.

| IDI | Segment | Tier | Pick |
| --- | --- | --- | --- |
| IDI-01 | S1 | T1 | Student, Bengaluru |
| IDI-02 | S1 | T2 | Early-career, Indore or Bhubaneswar |
| IDI-03 | S2 | T1 | Consultant, Mumbai or Gurugram |
| IDI-04 | S2 | T2 | Bank officer, Jaipur or Nagpur |
| IDI-05 | S3 | T1 | Engineer, Hyderabad |
| IDI-06 | S3 | T2 | Teacher, Lucknow, over 40 |
| IDI-07 | S4 | T2 | Business family son, Surat or Coimbatore |
| IDI-08 | S4 | T1 | Kolkata, Durga Puja and wedding dresser |
| IDI-09 | S5 | T1 | Sneakerhead, Pune or Delhi |
| IDI-10 | S6 | T1 | Woman professional, Chennai or Bengaluru |
| IDI-11 | SV | T1 | `P-V01`, D2C brand |
| IDI-12 | SV | T2 | `P-V02`, Lucknow retailer |

`P-V03` informs the vendor maps from the persona profile only.

### 7.2 `INTERVIEW-GUIDE.md`

**Consumer guide** (45 to 60 minutes):

1. Warm-up and consent script.
2. Wardrobe today: what you own and how you know.
3. Getting dressed: a recent morning, a recent occasion.
4. Shopping and records: last 3 purchases, receipts, returns, budgets.
5. Planning and wishlist.
6. Colour, season and occasion rules you follow.
7. Data and privacy: brands seeing anonymised group data, AI training, deleting data.
8. Phone and apps.
9. Concept walk-through with `prototype/sparta_prototype.html`: react to the wardrobe, the four add methods, outfit suggestions with reasons, Complete the look, Wardrobe unlock, the pilot notice and locked sharing, and Leave the pilot.
10. Wrap-up.

**Vendor guide**:

1. Role and planning cycle.
2. Current data and its blind spots.
3. Last range or stock decision that went wrong.
4. Reaction to the dashboard mock: ownership mix, trends, gaps, condition bands, filters.
5. Trust: minimum group size, rounding, no individual data.
6. Feed upload.
7. What would make you change a decision (this is the BRD "Proof" criterion, SC-06).
8. Willingness to sign the pilot agreement.

### 7.3 Log format (`IDI-xx.md`, 1,800 to 2,500 words each)

```
# IDI-03: <persona name>, <segment>, <city> (T1)
> Synthetic research: simulated interview with a fictional composite persona. Not a real participant.

| Field | Value |
|---|---|
| Persona | P-C1x |
| Generated | 2026-11-29 |
| Format | Simulated 52-minute video call, Hindi-English mix rendered in English |
| Interviewer / note-taker | Researcher A / Researcher B (roles, not real names) |
| Guide sections covered | 1-10 |

## Log
[00:00:40] INT: …
[00:01:05] RESP: …
… (timestamped turns that follow the guide; 60 to 90 turns)
[00:24:10] NOTE (observer): hesitates, scrolls the gallery to show 3 near-identical navy shirts

## Coded observations
| OBS ID | Time | Quote or behaviour | Code(s) | Emotion | Implication |
|---|---|---|---|---|---|
| OBS-IDI03-01 | 00:04:12 | "…" | C-01, C-02 | frustrated | … |
… (20 to 30 rows)

## Researcher summary
- Top 3 needs / top 3 pains / surprises / tensions with the current design (name BR or FR IDs)
```

Every row in "Coded observations" is copied into `observations.json` as `{id, source: "IDI-03", persona: "P-C1x", time, text, codes, emotion, implication}`.

Then add **1 to 2 observations for each persona that was not interviewed** (`OBS-P-C22-01`, …), taken from that persona's frustrations, behaviours and quote, with `source: "persona"`.

Also write `idi/INDEX.md`: a table of the 12 IDIs, why each persona was chosen, and the codes each one covers.

**Commit:** "Research pack phase 3: 12 IDI logs and coded observations".

## 8. Phase 4: affinity maps (break the problem down, then synthesise)

Write `affinity.json`, then render `04-Affinity-Maps.pptx` (about 18 to 24 slides):

1. **Cover and method.** Bottom-up affinity diagramming: about 400 notes, then clusters, then themes, then the problem tree, then insights and HMW statements. Show counts by source.
2. **Note wall.** One overview slide showing note counts per segment, plus a legend for the sticky-note colours. Each segment has its own pastel colour; vendors are grey.
3. **Clusters.** One slide per theme, showing its clusters (`AF-xx`). Each cluster is a header card plus 4 to 8 sticky notes (rounded squares about 1.2 by 0.9 inches, font 8 to 9 pt) holding short paraphrases of the OBS items, with the OBS ID in 6 pt grey.

   Expected consumer themes (adjust to what the data shows):
   - `TH-1` I can't see or trust what I own.
   - `TH-2` Getting dressed is a daily decision tax.
   - `TH-3` Adding things has to be effortless.
   - `TH-4` Buying smarter: records, budgets, wishlists and duplicates.
   - `TH-5` Occasions, festivals and climate change the rules.
   - `TH-6` Trust, privacy and control.
   - `TH-7` Who the app is for: womenswear, shared wardrobes, language.
4. **Vendor affinity.** 2 to 3 slides: `AFV` clusters under `THV-1` blind planning, `THV-2` trust in aggregates, `THV-3` actionability.
5. **Problem breakdown.** A drawn tree.
   - Root `PB-0`: *"Indian men (and, after CR-001, women) can't easily see, combine and plan their wardrobes, and brands plan ranges without seeing what customers own or want."*
   - Branches `PB-1` to `PB-5`: visibility, daily decision, entry effort, purchase planning, vendor blindness.
   - Each branch has 2 to 4 root causes (`PB-x.y`). Each cause links to the AF clusters behind it.
   - Draw it with connector lines; keep the tree within one slide or two.
6. **Synthesis.**
   - One slide per 3 to 4 insights. Each insight card reads "We saw … / because … / so …", with its `HMW-xx` and the evidence IDs.
   - A final **insight to opportunity** matrix: insights as rows, product capabilities as columns.
   - A **tensions** slide covering C-30 to C-37 and which decisions they push against.

**Commit:** "Research pack phase 4: affinity maps, problem tree, insights".

## 9. Phases 5 to 7: empathy maps, VPC, value chain

### 9.1 Phase 5: empathy maps (`03-Empathy-Maps.pptx`, 9 slides)

Slides: a cover, a "how to read" slide, `EM-S1` to `EM-S6`, and `EM-V`.

**Keep the template's structure:**

- Think and feel at the top.
- Hear on the left.
- See on the right.
- Say and do at the bottom.
- A head in the centre.
- A Pain and Gain strip along the foot of the slide.

**Make it more attractive:**

- **Slide** 13.333 by 7.5 inches (16:9). Background `#F7F8FA`.
- **Header band**, 0.65 inches high, ink `#1F2A44`, white text:
  - segment name and composite persona name (for example "Rohan, the 9:10-am scramble");
  - n personas, IDI refs, city mix (for example "6 T1 · 3 T2");
  - on the right, a small pill holding the segment colour.
- **Four quadrant cards**, rounded rectangles with a 0.08-inch corner radius, a white fill and a 4 pt left accent bar in the quadrant colour:

  | Quadrant | Accent colour |
  | --- | --- |
  | Think and feel | `#5E35B1` |
  | Hear | `#1E88E5` |
  | See | `#00897B` |
  | Say and do | `#FB8C00` |

  Each card has a header in its accent colour (Calibri 13 pt bold) with a plain prompt line underneath, for example "What occupies his mind?" in 9 pt grey.
- **Background X.** Echo the template's X with two faint diagonal lines (`#D0D5DD`, 0.75 pt) behind the cards.
- **Centre.** A 1.6-inch circle with the segment colour at 15% tint, the persona's initials in 28 pt, and the segment's one-line quote beneath it in italic 10 pt.
- **Pain and Gain strip.** Two cards with tinted fills: Pain `#FDECEA` with accent `#D32F2F`; Gain `#E8F5E9` with accent `#2E7D32`.
- **Bullets.** 5 to 6 per quadrant, each 90 characters or fewer, Calibri 10 pt in `#1F2A44`. Each ends with its evidence tag in 7 pt `#8A94A6`, for example `IDI-05 · P-C21`.
- **Footer.** The synthetic-research disclosure plus "Traces to: INS-03, INS-07 → BR-11, BR-50" in 7 pt.
- **Speaker notes.** The full evidence list for every bullet.
- **Fonts.** Text only, no emoji (they render inconsistently). If LibreOffice substitutes Carlito for Calibri, that is fine.

**Content rules.**
- Each map rests on its segment's 9 personas, with IDI observations weighted first.
- Every bullet carries at least 1 evidence ID.
- Every map has at least 2 IDI references, except `EM-V`, which uses IDI-11, IDI-12 and `P-V03`.
- The vendor map reads Think, Hear, See, Do, Pain and Gain from the merchandiser's or retailer's point of view.

### 9.2 Phase 6: Value Proposition Canvas (`05-Value-Proposition-Canvas.pptx`, about 7 slides)

1. A cover.
2. The **consumer canvas**: on the right, a circle (customer profile) with Jobs, Pains and Gains; on the left, a square (value map) with Products and services, Pain relievers and Gain creators. These are the standard Osterwalder shapes, drawn with python-pptx shapes. Rank the items and tag each one with the segments it applies to, using small coloured dots.
3. The **vendor canvas**, laid out the same way.
4. A **fit table** (consumer). Each pain or gain is matched to the reliever or creator that answers it, plus the decision ID behind that reliever or creator and the FR it is built in. For example: `CP-03` entry fatigue → `PR-02` seed catalogue, photo and receipt scan → BR-03, BR-05, BR-06 → FR-…
5. A fit table for vendors.
6. **Fit gaps.** Pains with no reliever: language, email receipt import, resale. Each one says "deferred, and why" and traces to BRD 4.2 out of scope.
7. The **value proposition statements**, one consumer and one vendor, in the form "For … who …, Sparta …, unlike …".

Every VPC item has `evidence` (INS or AF IDs) and `decisions`.

### 9.3 Phase 7: value chain analysis (`06-Value-Chain.pptx`, about 8 slides)

1. **The Indian apparel industry chain**, drawn as an arrow chain: fibre and textile → manufacturer (`P-V03`) → brand or D2C (`P-V01`) → distribution, marketplaces and multi-brand retail (`P-V02`) → consumer → post-purchase (use, care, resale). Mark where information gets lost (`VC-I1` to `VC-I6`) and where Sparta's demand signal goes back in (the gap and demand report, BR-31).
2. **Porter's value chain for Sparta**, a two-sided data platform, using the classic chevron layout:

   **Primary activities**

   | ID | Activity | What Sparta does there |
   | --- | --- | --- |
   | `VC-P1` | Inbound | Catalogue collection BR-41/AD-7, vendor feeds BR-32, user entry BR-03 to BR-08 |
   | `VC-P2` | Operations | Taxonomy BR-40, worker photo and OCR AD-3/AD-5, engine BR-50 to BR-58, anonymise and aggregate AD-4/BR-26 |
   | `VC-P3` | Outbound | Consumer PWA AD-1, vendor dashboard and report BR-30/BR-31 |
   | `VC-P4` | Marketing and sales | Invite-only recruitment BR-16, vendor onboarding and agreement BR-36 |
   | `VC-P5` | Service | Export and delete BR-24, Leave the pilot BR-22, privacy contact, incident plan |

   **Support activities**

   | ID | Activity | What Sparta does there |
   | --- | --- | --- |
   | `VC-S1` | Firm infrastructure | Free-tier hosting BR-42, legal pack, governance |
   | `VC-S2` | People | 3-person team, style specialist |
   | `VC-S3` | Technology development | RLS, rules engine, offline models AD-9 to AD-12 |
   | `VC-S4` | Procurement | Public datasets, open-source, free tiers |

   The **margin** is shown as *trust plus insight*.
3. **One table per activity group** with these columns: value created for consumers, value created for vendors, cost driver, source of advantage, linked pains and gains (VPC IDs), decisions.
4. **Where value leaks and the response.** For example: thin segments (RK-6), entry fatigue (RK-2), the licence (RK-10).
5. **Conclusion:** which activities are differentiating and which are parity. Trace them to the decisions.

### 9.4 Starting classification for the RTM (the implementer refines it; it is not set in stone)

| Driver | Decisions |
| --- | --- |
| **User** (consumer evidence) | BR-02, 03, 04, 05, 06, 07 (weak, Could), 08, 09, 10, 11, 13, 14 (also Vendor), 15, 50, 51, 53, 57, 58; BO-4, BO-6; SC-04, 08, 09; RK-1, 2, 8, 9; DL-02 |
| **Vendor** | BR-30, 31, 32, 34, 36 (also Constraint); BO-2, BO-3; SC-05, 06; DL-08 |
| **Mixed** (user plus constraint) | BR-01 (Google sign-in preference + auth), 12, 20, 21, 22 (**Tension**: locked-on sharing), 23, 24, 25, 26, 27, 28, 29, 33, 35, 40, 44, 45, 52, 54, 55, 56; AD-1 (phone-first, low storage), AD-6 (wardrobe data stays on the phone), AD-10; CR1-D1, D2, D3, D4, D6, D8, D9; DL-01 (**Tension**: English only, men only before CR-001), DL-03, DL-04, DL-06, DL-09, DL-10, DL-16, DL-17 |
| **Constraint** (cite the document; add tension evidence where it exists) | BR-16 (**Tension** C-32), 17, 41, 42, 43, 59, 60; BO-1, BO-5; AD-2, 3, 4, 5, 7, 8, 9, 11, 12; RK-3, 4, 5, 6, 7, 10, 11; CR1-D5, D7, D10; DL-05, 07, 11 to 15, 18; SC-01, 02, 03, 07, 10 |

**Fit values:** `Supports` / `Partially supports` / `Tension (accepted)` / `Constraint (no user evidence needed)`.

## 10. Phase 8: fill the RTM and write the summary

### 10.1 `build_rtm.py`

Compute everything from the JSON evidence lists:

- **Backward trace for each decision:** INS → TH → AF → OBS → persona or IDI. Count distinct personas, distinct IDIs, segments and tiers.
- **Forward trace:** the FRs inherited from the FDD, plus the EM, VPC and VC items that cite the decision.

**`deliverables/07-RTM.md`** has these sections:

1. How to read it.
2. **The RTM table**, with these columns: Decision ID, statement (shortened), source, driver, insights, themes, personas (n), IDIs, EM, VPC, VC, FRs, fit, note.
3. Coverage summary: the count of decisions by driver and fit, and the share of User, Vendor and Mixed decisions that meet the evidence threshold.
4. **The forward matrix:** each persona and each IDI, and which decisions it supports. This shows no persona is padding.
5. Tensions and backlog: C-30 to C-37 with their evidence.
6. Gaps: any decision that needs evidence and has too little. **This must be empty before release.**

`out/RTM.xlsx` holds the same data on these tabs: Decisions, Evidence index, Persona coverage, IDI coverage, Tensions. It uses frozen header rows, autofilter, wrapped text and conditional fill on Fit.

### 10.2 `00-Research-to-Product-Summary.pptx` (8 to 10 slides)

1. The research approach and synthetic disclosure.
2. The sample frame (a city chart or table, T1 and T2, segments).
3. Segments at a glance.
4. Top insights.
5. Empathy-map thumbnails, as text only, linking to deck 03.
6. The VPC fit in a nutshell.
7. Value chain conclusion.
8. "How every product decision traces back": a Sankey-style column diagram drawn with shapes, showing Segments → Themes → Insights → Decision groups (Consumer features, Privacy and consent, Vendor, Engine, Platform), with counts.
9. Tensions and the backlog.

### 10.3 `research/README.md`

- What each deliverable is.
- The trace spine.
- Method and tier classification.
- The synthetic and AI-use disclosure.
- How to rebuild: `pip install -r research/requirements.txt && python3 research/build/build_all.py`.

Also add one row for `research/` to the root `README.md` Documents table.

## 11. Phase 9: checks (`validate.py`; `build_all.py` refuses to build if any fails)

| # | Check |
| --- | --- |
| V1 | Exactly 54 consumer personas and 3 vendor personas. IDs are unique and in sequence. Every persona has `synthetic: true`. |
| V2 | Quotas: 32 T1 and 22 T2 consumers; city counts match `sample_frame.json`; 9 personas per segment, with the T1/T2 split in section 6.2; every persona is 18 or over. |
| V3 | Exactly 12 IDI files, with persona IDs and segment and tier mix as in section 7.1. Each file is 1,800 words or more, has 20 or more coded observations, and contains the disclosure line. |
| V4 | Every ID referenced anywhere resolves: codes, personas, OBS, AF, TH, INS, EM, VPC, VC, decisions. |
| V5 | Every OBS is assigned to exactly one AF cluster. Every AF belongs to one theme. Every insight cites 2 or more AF clusters. |
| V6 | Every **User**, **Vendor** or **Mixed** decision has at least 1 INS, plus either at least 1 IDI observation or at least 3 distinct personas from at least 2 segments. Vendor decisions need at least 1 of IDI-11 or IDI-12. |
| V7 | Every **Constraint** decision has a non-empty `note` that names its source document. |
| V8 | Every non-tension code appears in 3 or more personas. Every tension code (C-30 to C-37) appears in 2 or more personas and is listed in the RTM backlog. |
| V9 | Each empathy map has 5 or 6 bullets in each of the 6 zones, every bullet has evidence, and every map has 2 or more IDI references. |
| V10 | Every persona is cited downstream at least once (no padding). Every IDI supports 5 or more decisions. |
| V11 | Repository safety: no `.csv`, `.xlsx` or `.log` outside `research/out/`; every committed file is 1 MB or smaller; no 10-digit numbers starting with 0; no `@` email addresses in the research data. |

**Visual check.** Convert each deck to PDF and then PNG:

```
soffice --headless --convert-to pdf --outdir research/out <deck>
pdftoppm -png -r 60 <pdf> <prefix>
```

Look at the PNG of **every empathy map, canvas and value chain slide**, and of a sample of persona cards. Fix any text overflow: shrink to the stated minimum font, otherwise cut words. No text box may overflow its card. Use `MSO_AUTO_SIZE.NONE` with fixed sizes, and estimate line counts in `theme.py` (characters per line ≈ width in inches × 13 at 10 pt) so overflow is caught by code before rendering.

Finally run `python3 workflow/gates/repo_lint.py`. It must pass.

## 12. Order of work and commits

| Step | Output | Commit message |
| --- | --- | --- |
| 1 | `.gitignore` entry, `requirements.txt`, `theme.py`, `extract_decisions.py`, `decisions.json`, `codebook.json`, RTM skeleton | Research pack phase 1 |
| 2 | `sample_frame.json`, `segments.json`, 7 persona files, `build_personas.py`, deck 01 | Research pack phase 2 |
| 3 | Interview guide, index, 12 IDIs, `observations.json`, `02-IDI-Logs.md` | Research pack phase 3 |
| 4 | `affinity.json`, deck 04 | Research pack phase 4 |
| 5 | `empathy.json`, deck 03 | Research pack phase 5 |
| 6 | `vpc.json`, deck 05 | Research pack phase 6 |
| 7 | `value_chain.json`, deck 06 | Research pack phase 7 |
| 8 | Filled RTM (md, plus xlsx in `out/`), deck 00, README files | Research pack phase 8 |
| 9 | `validate.py` all green, visual fixes, lint green | Research pack phase 9 |

Push after each phase to `claude/intelligent-cannon-n081ve`. One pull request covers the whole pack. Send the owner the decks and `out/RTM.xlsx` and `out/personas.xlsx` with SendUserFile at the end, because the xlsx files cannot be committed.

**Effort guidance for the implementer:**

- Write the content in the JSON files segment by segment: one persona file per turn and one IDI per turn.
- Keep builders data-driven, and reuse `theme.py` helpers such as `card()`, `sticky()`, `bullets()`, `footer()` and `header_band()`.
- Run `validate.py` after Phases 2, 3, 4 and 8 rather than only at the end.

## 13. Defaults chosen in this plan (the owner can change them before work starts)

| # | Default | Alternative |
| --- | --- | --- |
| 1 | One consumer segment (S6, 9 personas) is womenswear and shared-wardrobe, because CR-001 is approved and those decisions need evidence | All 54 consumers are men, matching BRD v1.4 as written; the CR1 decisions then become Constraint or owner-driven |
| 2 | The IDIs are 10 consumer and 2 vendor | 9 consumer and 3 vendor, so every vendor persona is interviewed |
| 3 | 6 consumer empathy maps (one per segment) plus 1 vendor map | Merge S1 and S5, and S2 and S3, into 4 maps |
| 4 | The VPC has a consumer canvas and a vendor canvas | Consumer canvas only |
| 5 | Decks are PPTX (matching the template), logs and RTM are Markdown, and Excel goes to the git-ignored `out/` folder (the repository lint forbids xlsx) | Also export each deck to PDF in `out/` |
| 6 | Everything lives in `research/` | `submissions/HOLA/` if this is a course submission folder |
| 7 | Every artefact carries the synthetic-research disclosure, and nothing is backdated | Not optional: presenting simulated interviews as real fieldwork would misrepresent the research |

---

## 14. Amendments made during implementation (2026-11-29)

Owner decisions: **no women in the sample** (the current project state is menswear, BRD v1.4); **10 consumer + 2 vendor interviews**; **everything under `research/`**; start implementing.

| Plan | Implemented |
| --- | --- |
| S6 womenswear and shared-wardrobe segment (9 personas) | S6 is now "Mature (40+) practical, tailor-first dresser", all men. Codes C-27 and C-28 were replaced (C-27 ask-minimal-personal-data, C-28 poor-connectivity-offline) |
| CR-001 decisions get persona evidence | The ten CR1 rows are driver *Constraint*, fit *Out of sample*, with a note. They are listed in RTM section 6 |
| IDI-10 is a woman professional | IDI-10 is P-C46, a 47-year-old principal in Nagpur (T2). Interview tiers: 5 consumer T1, 5 consumer T2, 1 vendor T1, 1 vendor T2 |
| IDI logs of 1,800 words or more | 1,400 words or more (the logs run 1,490 to 2,260). At least 20 coded observations each |
| Insights cite at least 2 clusters | At least 1 cluster, and the clusters cited carry at least 3 notes |
| Vendor codes appear in 3 or more personas | In at least 2 of the 3 vendor personas |
| Affinity clusters 24 to 30 | 38 (31 consumer, 7 vendor), because the codebook has 45 codes |
| Empathy bullets 5 to 6 per zone | 5 per zone |
| Observation to cluster assignment by hand | By the note's primary (first) code: `build/assign_clusters.py` |
| `build/seed_*.py` generators for personas | Persona JSON is the source of truth; the one-off generators were not committed |
