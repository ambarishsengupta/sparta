# Sparta design research pack

> **Synthetic research.** Every persona is a fictional composite and every interview is simulated, written for the course exercise. These are not real participants, and nothing here is real fieldwork. Interview logs carry the date they were written (2026-11-29), not an earlier fieldwork date.

The pack tests the Sparta pilot decisions (BRD v1.4, FDD, HLD architecture decisions, CR-001) against user and vendor needs, and traces each decision to the evidence behind it. The plan is in [`PLAN.md`](PLAN.md) (with its amendments in section 14).

## Deliverables

| File | What it is |
| --- | --- |
| [`deliverables/00-Research-to-Product-Summary.pptx`](deliverables/00-Research-to-Product-Summary.pptx) | Nine-slide overview, with the trace diagram from segments to decision groups |
| [`deliverables/01-Personas.pptx`](deliverables/01-Personas.pptx) | 57 personas (54 consumer, 3 vendor) from 8 Tier 1 and 10 Tier 2 cities, with segment summaries |
| [`deliverables/02-IDI-Logs.md`](deliverables/02-IDI-Logs.md) | Index and key quotes of the 12 interview logs in [`idi/`](idi) |
| [`deliverables/03-Empathy-Maps.pptx`](deliverables/03-Empathy-Maps.pptx) | Six consumer empathy maps and one vendor map, in the owner's template structure (template kept in `templates/`) |
| [`deliverables/04-Affinity-Maps.pptx`](deliverables/04-Affinity-Maps.pptx) | The problem broken down (notes, clusters, themes, problem tree) and synthesised (23 insights, matrix, tensions) |
| [`deliverables/05-Value-Proposition-Canvas.pptx`](deliverables/05-Value-Proposition-Canvas.pptx) | Consumer and vendor canvases, fit tables, fit gaps, value statements |
| [`deliverables/06-Value-Chain.pptx`](deliverables/06-Value-Chain.pptx) | Indian apparel chain with information losses, Sparta's Porter value chain, leaks, conclusion |
| [`deliverables/08-Six-Thinking-Hats.pptx`](deliverables/08-Six-Thinking-Hats.pptx) | Six Thinking Hats analysis of the pilot, with the Red, Yellow and Black table by topic (8 topics), each point citing interviews or personas; White facts, Green ideas, Blue verdict |
| [`deliverables/07-RTM.md`](deliverables/07-RTM.md) | Requirement traceability matrix: 118 decisions, driver, fit, insights, personas, interviews, FRs, tensions, gaps |

## The trace spine

`persona or interview` → `OBS` (coded note) → `AF` (cluster) → `TH` (theme) → `INS` (insight) → `EM` / `VPC` / `VC` items → decision (`BR`, `BO`, `DL`, `SC`, `RK`, `AD`, `CR1`) → `FR` (inherited from the FDD "Traces to" column). The RTM is computed from the evidence lists in `data/*.json`; nothing in it is typed by hand. `build/validate.py` checks quotas, references and evidence thresholds.

Decisions from licence, legal, budget or team limits are marked *Constraint* with their source; where research disagrees with a decision it is an accepted *Tension*. CR-001 (womenswear) rows are *Out of sample*, because the sample is men only.

## Method

- **Sample frame:** 54 consumers (32 Tier 1, 22 Tier 2; men aged 19 to 55) in six segments of nine, plus 3 vendors. Tiers follow the 7th Central Pay Commission HRA classification: X cities are Tier 1, Y cities Tier 2. Quotas are in `data/sample_frame.json`.
- **Interviews:** 12 (10 consumers, 2 vendors; 6 Tier 1, 6 Tier 2), guided by `idi/INTERVIEW-GUIDE.md`, each ending in a coded-observation table.
- **Coding:** 45 codes (`data/codebook.json`); each note goes to the cluster of its primary code.
- **AI-use disclosure:** the personas, interviews and analysis were drafted by an AI model (Claude) under the product owner's direction. A person must review them before they are presented.

## Rebuild

```
pip install -r research/requirements.txt
python3 research/build/build_all.py
```

The Excel exports (`out/personas.xlsx`, `out/RTM.xlsx`) and render checks go to the git-ignored `research/out/`, because the repository lint forbids committing spreadsheet files.
