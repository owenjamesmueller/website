# FACTS — "Don't buy a GPU this Black Friday" (real vs fake deals, all-white build)

Prices gathered 2026-11-22 (Black Friday is Fri 2026-11-27, Cyber Monday 2026-11-30).
The sandbox could not open most deal pages: neowin, pcgamer, hyte.com, techfuelhq, gamegavel, digitalcitizen, computingforgeeks and maxmybuild don't resolve, and Newegg Insider returns 403.
So every price comes from web-search snapshots of dated retailer, tracker or news pages, with a confidence rating.
**Re-check every price on posting day.** If one moved, edit:
- `PRICE`/`WAS` in `compositions/tracker.html`;
- the rows in `compositions/cards.html`;
- the label plates in `index.html`.

| Part | Exact model | Was | Black Friday price used | Verdict | Source (as seen 2026-11-22) | Confidence |
|---|---|---|---|---|---|---|
| Case | HYTE Y70 Snow White (CS-HYTE-Y70-WW) | $219.99 | — (no 2026 sale found) | **WAIT for ~$180** | Newegg/eBay $219.99; HYTE's own Black Friday list last year: Y70 $219.99 → $179.99; ShopSavvy: $199.99 on Amazon as of Oct 10 2026 | medium |
| Motherboard | ASUS ROG Strix B850-A Gaming WiFi | $289.99 | $239.99 | **DEAL** ($50 off) | ASUS ROG US store page $239.99 (was $289.99); Best Buy $249.99 (was $289.99); Amazon $173.99 on Oct 13 2026 (Slickdeals, expired) | medium |
| CPU | AMD Ryzen 7 9800X3D | $469.99 | $399.99 | **DEAL** (lowest in ~a year) | Newegg $469.99 − $70 with code BFF36 (VideoCardz "returns to $399 pricing after nearly a year", Tom's Hardware "record-low $399.99", Wccftech, HotHardware, ~Nov 8–9 2026). Micro Center in-store $379. Launch MSRP $479 | high (check the code is still live) |
| AIO | NZXT Kraken Elite 360 RGB White | $299.99 | $239.99 | **DEAL** ($60 off) | Best Buy white listing $239.99 (clearance); Best Buy black 2024 model $279.99 (was $299.99) | low — check |
| RAM | Corsair Dominator Titanium RGB 32GB (2×16) DDR5-6000 CL30 White | — | $694.99 | **SKIP** (no discount anywhere) | Corsair store, Newegg $694.99; Best Buy $736.99. Black Friday RAM discounts expected at 0–10 % (memory shortage) | medium |
| PSU | Corsair RM850x Shift White | $169.99 | $129.99 | **DEAL** ($40 off) | Corsair US store $129.99 (was $169.99), listing possibly stale; Amazon $114.99 ~May 2026 (Slickdeals) | low — check |
| GPU | RTX 5080 (Gigabyte AERO OC SFF shown) | $999 launch MSRP | $2,199 cheapest new | **FAKE DEAL / SKIP** | Club386 2026-11-17: "cheapest RTX 5080 cards now go for $2,199 on Newegg", MSRP $999; bestvaluegpu tracker 2026-11-20: $2,199 new on Newegg (Zotac Solid Core OC), "120% above the $999 launch price"; PC Gamer price watch: $2,300 at Newegg | high |

Savings on the real deals: 50 + 70 + 60 + 40 = **$220**. GPU over launch price: 2,199 − 999 = **$1,200**.

## Claims
- **"Don't buy a graphics card this Black Friday":** the RTX 5080 sells at 120 % over launch MSRP (above). The same holds across cards: TechFuelHQ (via search, Nov 17–20 Newegg prices) measured +63.6 % (RX 9070 XT $979.99 vs $599) to +120.2 % (RTX 5080) above MSRP. Tom's Hardware notes a "lack of notable below-MSRP discounts" in major sales events. The cause given is memory cost (Club386).
- **"Lowest in a year" (9800X3D):** VideoCardz headline "AMD Ryzen 7 9800X3D returns to $399 pricing after nearly a year".
- **"Dominator RAM? Skip it.":** no discount from any US retailer found; list price $694.99.
- **"HYTE Y70. Wait for one-eighty.":** last Black Friday HYTE cut it to $179.99; no 2026 sale was confirmed yet.
- Dropped: the Micro Center $379 CPU price (in-store only) and any FPS claim.

## LOOKS
Every part is modelled from scratch for this video (no engine, no earlier project).
Reference photos so far, 45 of the **exact** models (Newegg image CDN), in `refs/`:
- case/11-737-014 ×12, HYTE Y70 Snow White;
- gpu/14-932-756 ×9, RTX 5080 AERO OC SFF;
- psu/17-139-327 ×12, RM850x Shift White;
- aio/35-146-165 ×8, Kraken Elite 360 White;
- ram/20-982-258 ×1;
- cpu/19-113-877 ×3.

Still to collect: the motherboard (ROG gallery CDN) and more RAM and CPU angles (Club386 review photos).

## Layout (world metres, case at the origin; x rear→front, y up, z tray→glass)
- Case 470 × 470 × 320 mm, chamfered glass corner 60 mm legs, tray at z = −0.006, floor y = 0.045, top y = 0.445.
- Board PCB top-left (I/O corner) at (−0.205, 0.372, 0); socket centre (−0.076, 0.283). Measured layout: refs/board/b_08 at 4.15 px/mm.
- Radiator on top, centre (−0.015, 0.4275, 0.0805); tubes run under the DIMMs and up the front, clear of the corner glass.
- GPU vertical, centre (−0.074, 0.127, 0.113), fans to the glass, bracket in the rear wall's 4 vertical slots, fingers in the floor riser connector.
- PSU standing in the rear chamber, centre (−0.152, 0.122, −0.102): fan toward the vented side panel, Shift sockets up, AC inlet out the rear.
