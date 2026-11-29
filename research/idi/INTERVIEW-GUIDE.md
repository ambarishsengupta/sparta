# Interview guides

> Synthetic research: fictional composite personas and simulated interviews written for the course exercise. Not real participants.

Both guides were written before the interview logs. Logs follow the section order, with probes added where the answer opened something new. Sessions are 45 to 60 minutes. The concept walk-through uses `prototype/sparta_prototype.html` (low-fidelity prototype) and the BRD v1.4 / FDD wording.

## Consumer guide (10 interviews: IDI-01 to IDI-10)

| # | Section | Aim | Codes probed |
| --- | --- | --- | --- |
| 1 | Warm-up and consent script | Explain the study, recording, no right answers, free to stop | |
| 2 | Wardrobe today | What do you own, how do you know, where is it kept | C-01, C-02, C-12 |
| 3 | Getting dressed | A recent morning and a recent occasion, step by step | C-03, C-04, C-05, C-23 |
| 4 | Shopping and records | Last three purchases, receipts, returns, budgets | C-06, C-09, C-10, C-29 |
| 5 | Planning and wishlist | How purchases are planned; festivals, sales, salary days | C-11, C-25 |
| 6 | Rules you follow | Colour, season, occasion, ethnic wear, tailor-made pieces | C-21, C-22, C-31, C-34 |
| 7 | Data and privacy | Anonymised group data to brands, AI training, export and delete | C-14, C-15, C-16, C-26, C-27 |
| 8 | Phone and apps | Device, storage, connectivity, sign-in, language | C-19, C-20, C-28, C-30, C-36 |
| 9 | Concept walk-through | React to the wardrobe grid, four ways to add items, outfit suggestions with a reason and swap, Complete the look, Wardrobe unlock, the pilot notice with locked sharing, Leave the pilot | C-07, C-08, C-13, C-17, C-18, C-24, C-32 |
| 10 | Wrap-up | One thing to keep, one to drop, who else to ask | C-33, C-35, C-37 |

## Vendor guide (2 interviews: IDI-11, IDI-12)

| # | Section | Aim | Codes probed |
| --- | --- | --- | --- |
| 1 | Role and planning cycle | Who decides what is bought or made, and when | C-V1 |
| 2 | Current data and its blind spots | Where demand data comes from today | C-V1, C-V3 |
| 3 | A decision that went wrong | The last range or stock decision that missed | C-V2 |
| 4 | Dashboard mock | Ownership mix, trends, gaps, condition bands, filters | C-V4, C-V5, C-V8 |
| 5 | Trust | Minimum group size, rounding, no individual data, the pilot agreement | C-V6 |
| 6 | Feed upload | Would you upload your catalogue; what do you expect back | C-V7 |
| 7 | Proof | What would make you change a buy or a production run (BRD success criterion SC-06) | C-V4 |
| 8 | Willingness to take part | Would you sign the Vendor Pilot Agreement | C-V6 |

## Log format

Each log has a header table, timestamped turns (INT for interviewer, RESP for respondent, NOTE for observer), a coded-observations table and a researcher summary. The coded-observations table is the only place an observation ID (`OBS-IDInn-nn`) is defined. `build/build_observations.py` reads those tables to make `data/observations.json`. The first code in a row is its primary code and decides its affinity cluster.
