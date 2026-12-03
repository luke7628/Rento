# UI notes

Files in this folder:
- `stitch.png`: Stitch concept screens (first round).
- `preview.html`: clickable prototype with sample data. Open in a browser. Shows the collection flow, prorata and move-out calculations. Reference for behavior, not for code structure.

## Required revisions to the Stitch concepts

P1
- All overlays must be native iOS-style bottom sheets with a grabber and content-fit height, not centered cards.
- Floor plan: taller tiles that fill the screen, common areas dashed with no fill, paid tiles show no amount, legend hidden behind an info icon, 10 rooms.
- Move-out sheet: separate "Rent settlement" from "Bond". Do not deduct final rent from the bond when it has already been paid.
- Financial year label must match the period shown.
- Primary accent: near-black (#1C1C1E). Color only for status.

P2
- Balance shown as text: "Owes $220" or "Credit $220", never a signed number.
- New tenant sheet shows bond amount next to weeks.
- Payment method defaults to Cash.
- Home tile "Collected $9,580 of $15,200 due". Net cash flow labelled estimated.
- Replace "/ fn" with "/ fortnight".
- Large titles on the four root tabs.
