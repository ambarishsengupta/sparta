"""Phase 1 seed: classifies the decisions (driver, note, fit) and writes the codebook. Safe to re-run."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / 'research/data'

USER = 'BR-02 BR-03 BR-04 BR-05 BR-06 BR-07 BR-08 BR-09 BR-10 BR-11 BR-13 BR-14 BR-15 BR-50 BR-51 BR-53 BR-57 BR-58 BO-4 BO-6 SC-04 SC-08 SC-09 RK-1 RK-2 RK-8 RK-9 DL-02'.split()
VENDOR = 'BR-30 BR-31 BR-32 BR-34 BR-36 BO-2 BO-3 SC-05 SC-06 DL-08'.split()
MIXED = ('BR-01 BR-12 BR-20 BR-21 BR-22 BR-23 BR-24 BR-25 BR-26 BR-27 BR-28 BR-29 BR-33 BR-35 BR-40 BR-44 BR-45 BR-52 BR-54 BR-55 BR-56 '
         'AD-1 AD-6 AD-10 DL-01 DL-03 DL-04 DL-06 DL-09 DL-10 DL-16 DL-17').split()
CONSTRAINT = ('BR-16 BR-17 BR-41 BR-42 BR-43 BR-59 BR-60 BO-1 BO-5 AD-2 AD-3 AD-4 AD-5 AD-7 AD-8 AD-9 AD-11 AD-12 RK-3 RK-4 RK-5 RK-6 RK-7 RK-10 RK-11 '
              'DL-05 DL-07 DL-11 DL-12 DL-13 DL-14 DL-15 DL-18 SC-01 SC-02 SC-03 SC-07 SC-10').split()

CNOTE = {
    'BR-16': 'Constraint: no legal expert on the team, so the pilot is invitation-only (BRD section 8 Legal expertise; BR-16). Research adds a tension: C-32 (men want to invite friends).',
    'BR-17': 'Constraint: terms and privacy acceptance is a legal-pack requirement (legal/TERMS-OF-USE.md, legal/PRIVACY-POLICY.md; BRD section 9).',
    'BR-41': 'Constraint: seed catalogue follows the data-sourcing rules (BRD section 9; legal/DATA-SOURCING-POLICY.md).',
    'BR-42': 'Constraint: free or under about USD 20 a month hosting (BRD section 8 Budget; DL-12).',
    'BR-43': 'Constraint: GPL-3.0 open-source release chosen by the product owner (BRD 4.1; LICENSE).',
    'BR-59': 'Constraint: H&M competition rules allow non-commercial research use only (BRD section 9 Engine training data; OI-5).',
    'BR-60': 'Constraint: pre-launch quality gate set by the team (BRD section 11; FDD 14.4).',
    'BO-1': 'Constraint: course and pilot objective set by the product owner (BRD section 3; ANCP D1 charter).',
    'BO-5': 'Constraint: course and pilot objective set by the product owner (BRD section 3).',
    'RK-3': 'Constraint: legal risk owned by the team (BRD section 13; OI-3 professional review).',
    'RK-4': 'Constraint: consent risk owned by the team (BRD section 13; legal/PRIVACY-RISK-ASSESSMENT.md). Research informs the wording through C-14, C-15, C-16 but does not set the risk.',
    'RK-5': 'Constraint: delivery risk from team size and free tiers (BRD section 8 and 13).',
    'RK-6': 'Constraint: small-sample statistics (BRD section 13; BR-26 minimum group size).',
    'RK-7': 'Constraint: no professional legal review during the pilot (BRD section 8 and 13; OI-3).',
    'RK-10': 'Constraint: licence risk on the H&M files (BRD section 9 and 13; OI-5).',
    'RK-11': 'Constraint: statistical risk in the pairing prior (BRD section 13; FDD 14.2, 14.4).',
}
GROUP_NOTE = {
    'AD': 'Constraint: architecture choice made by the SA for cost, privacy and team-size reasons (HLD section 13).',
    'DL': 'Constraint: decision of the product owner recorded in the BRD decisions log (BRD section 14).',
    'SC': 'Constraint: measurement target defined by the pilot design (BRD section 11); not a user need.',
}
OUT = 'Constraint: owner-approved change request X-CR1 (2026-11-20, workflow/STATE.md). The research sample is men only, as in BRD v1.4 (owner decision for this pack, 2026-11-29), so there is no persona evidence for it. Listed under "Out of sample" in the RTM.'
TENSION = {'BR-16': 'C-32', 'BR-22': 'C-14', 'DL-01': 'C-30', 'DL-04': 'C-14'}
PARTIAL = {'BR-05', 'BR-07', 'BR-12', 'BR-06'}

dec = json.loads((DATA / 'decisions.json').read_text())
for d in dec:
    i = d['id']
    if i.startswith('CR1-'):
        d['driver'], d['note'], d['fit'] = 'Constraint', OUT, 'Out of sample'
    elif i in USER: d['driver'] = 'User'
    elif i in VENDOR: d['driver'] = 'Vendor'
    elif i in MIXED: d['driver'] = 'Mixed'
    elif i in CONSTRAINT: d['driver'] = 'Constraint'
    else: raise SystemExit('unclassified ' + i)
    if d['driver'] == 'Constraint' and not i.startswith('CR1-'):
        d['note'] = CNOTE.get(i) or GROUP_NOTE[i[:2]]
        d['fit'] = 'Tension (accepted)' if i in TENSION else 'Constraint (no user evidence needed)'
    elif d['driver'] != 'Constraint':
        d['fit'] = 'Tension (accepted)' if i in TENSION else ('Partially supports' if i in PARTIAL else 'Supports')
        if i in TENSION:
            d['note'] = {'BR-22': 'Tension: some participants dislike sharing being locked on during the pilot (C-14, C-16). Accepted because the pilot is a study that needs everyone\'s anonymised data (BRD 7.2; DL-04). Leave the pilot is the exit.',
                         'DL-01': 'Tension: English-only is a barrier for Tier 2 users who think in Hindi or a regional language (C-30). Accepted: BRD 4.2 and 8 (English only).',
                         'DL-04': 'Tension: locked-on sharing raises privacy objections (C-14). Accepted: see BR-22.'}[i]
        if i in PARTIAL:
            d['note'] = {'BR-05': 'Partially supports: photo entry is liked, but low-storage budget phones and poor light make it slow for some (C-19, C-28).',
                         'BR-07': 'Partially supports: barcode lookup is rarely used because most Indian clothing has no scannable barcode on the tag users keep (C-31).',
                         'BR-12': 'Partially supports: only a few users travel or shop in another currency (C-29); INR display covers most.',
                         'BR-06': 'Partially supports: receipt scan is welcomed, but most receipts arrive as SMS, WhatsApp or email, which are out of scope (C-09, C-35).'}[i]
json.dump(dec, open(DATA / 'decisions.json', 'w'), indent=1, ensure_ascii=False)

CB = [
 ('C-01','cant-see-what-i-own','pain','Cannot see or recall what is in the wardrobe','BR-02 BR-03 BO-4'),
 ('C-02','duplicate-buying','pain','Buys something similar to what is already owned','BR-02 BR-09 BR-58'),
 ('C-03','nothing-to-wear-paralysis','pain','Owns plenty but feels there is nothing to wear','BR-10 BR-11 BR-50'),
 ('C-04','occasion-dressing-stress','pain','Anxiety about being underdressed or overdressed for an occasion','BR-11 BR-50'),
 ('C-05','time-poor-mornings','pain','No time to plan outfits in the morning','BR-11 BR-53'),
 ('C-06','budget-tracking','need','Wants to know and control clothing spend','BR-08 BR-09 SC-04'),
 ('C-07','entry-fatigue','pain','Typing in a whole wardrobe is too much effort','BR-03 BR-04 BR-05 RK-2'),
 ('C-08','photo-preferred-entry','behaviour','Prefers adding items by photo over typing','BR-05 BR-51'),
 ('C-09','receipts-scattered','pain','Receipts live in SMS, WhatsApp, email, carry bags and paper','BR-06 BR-08'),
 ('C-10','warranty-returns-proof','need','Needs proof of purchase for returns, exchanges or warranty','BR-08'),
 ('C-11','wishlist-planning','need','Plans purchases for sales, festivals and salary days','BR-09'),
 ('C-12','condition-replacement','need','Knows when items are worn out and need replacing','BR-14'),
 ('C-13','dislikes-nagging-logging','attitude','Does not want to log daily wear or be reminded','BR-15'),
 ('C-14','privacy-wary-sharing','attitude','Wary of data sharing and of spam calls after sharing','BR-20 BR-22 BR-25 RK-4'),
 ('C-15','ok-to-share-if-anonymous','attitude','Fine with sharing when it is grouped and anonymous','BR-20 BR-26 BR-33'),
 ('C-16','distrust-ai-training','attitude','Does not want personal data used to train AI','BR-28 BR-52'),
 ('C-17','wants-control-swap-reject','need','Wants to accept, swap or reject suggestions','BR-53'),
 ('C-18','wants-why-explanation','need','Wants a reason for each suggestion','BR-50'),
 ('C-19','phone-first-low-storage','behaviour','Uses a mid or low-end phone with little storage; avoids heavy apps','BR-13 AD-1'),
 ('C-20','google-sign-in-preferred','behaviour','Prefers one-tap Google sign-in to new passwords','BR-01'),
 ('C-21','ethnic-festive-wear','need','Keeps kurtas, sherwanis and festive wear; wedding and festival dressing','BR-10 BR-11 BR-40'),
 ('C-22','season-monsoon-climate','need','Climate and season (monsoon, winter, heat) drive what to wear','BR-11 BR-50'),
 ('C-23','colour-matching-doubt','pain','Unsure which colours and patterns go together','BR-50 BR-56'),
 ('C-24','complete-the-look','need','Wants outfits built around one piece (a new shirt, a gift)','BR-57'),
 ('C-25','what-to-buy-next','need','Wants to know what single purchase would unlock the most outfits','BR-58 BR-09'),
 ('C-26','data-export-delete','need','Wants to export and delete data at will','BR-24 BR-22 BR-45'),
 ('C-27','ask-minimal-personal-data','attitude','Does not want to be asked for personal details beyond need','BR-27 BR-16'),
 ('C-28','poor-connectivity-offline','pain','Patchy data or Wi-Fi; wants things to work offline','BR-13 NFR-2'),
 ('C-29','multi-currency-travel','behaviour','Occasionally buys or travels outside India','BR-12'),
 ('C-30','regional-language','tension','Thinks and reads more easily in Hindi or a regional language','DL-01'),
 ('C-31','tailor-made-unbranded-items','tension','Owns tailor-made or unbranded items with no tag, brand or receipt','BR-40 BR-07'),
 ('C-32','wants-to-invite-friends','tension','Wants to invite friends or family; invitation-only blocks this','BR-16'),
 ('C-33','resale-marketplace-wish','tension','Wants to sell or pass on clothes through the app','BR-02'),
 ('C-34','laundry-ironing-availability','tension','Cares about what is washed or ironed and ready to wear','BR-10'),
 ('C-35','email-receipt-import-wish','tension','Wants receipts imported from SMS, WhatsApp or email automatically','BR-06'),
 ('C-36','wants-native-app','tension','Expects a Play Store or App Store app','BR-13 AD-1'),
 ('C-37','influencer-inspiration-wish','tension','Wants outfit inspiration from creators or photos','BRD 4.2'),
 ('C-V1','blind-range-planning','pain','Plans ranges from past sales and gut feel','BO-2 BR-30'),
 ('C-V2','dead-stock-markdowns','pain','Unsold stock leads to markdowns and write-offs','BR-31'),
 ('C-V3','marketplace-data-not-ours','pain','Marketplaces own the customer and the data','BR-30 BR-32'),
 ('C-V4','want-gap-demand','need','Wants to see gaps: wishlist demand against what customers own','BR-31 BO-3'),
 ('C-V5','regional-size-season-filters','need','Needs cuts by size, season, price band and region','BR-34'),
 ('C-V6','trust-aggregates-only','attitude','Accepts aggregates only; wary of individual-level data and legal exposure','BR-25 BR-26 BR-36'),
 ('C-V7','feed-upload-visibility','need','Wants own catalogue visible to engaged users','BR-32'),
 ('C-V8','replacement-demand-signal','need','Wants a signal for when customers replace garments','BR-14'),
]
json.dump([{'id': a, 'label': b, 'polarity': c, 'side': 'vendor' if a.startswith('C-V') else 'consumer', 'tension': c == 'tension', 'definition': dfn, 'linked_decisions': ld.split()} for a, b, c, dfn, ld in CB],
          open(DATA / 'codebook.json', 'w'), indent=1, ensure_ascii=False)
print('decisions classified; codes:', len(CB))
