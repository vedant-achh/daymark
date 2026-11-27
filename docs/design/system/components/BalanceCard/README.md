What one employer owes, has paid or disputes, plus the big answer to "कितना बाकी है?".

- Provide the employer (name and tint), the amount, the state (owed, settled or gap), the last four weeks of days for the DayStrip, and the breakdown rows for the answer view.
- Owed: a `surface` card with the amount in `figure-l` and `ink`, "बाकी" in `ink-2`, then the DayStrip. Owed money is never red.
- Settled: `paid-soft`, `HandCoinsIcon` in `paid`, and one line in `paid`.
- Gap: `gap-soft` with the hatch, `WarningIcon` fill in `gap`, both counts in words, and the difference in `figure-l` set in `gap`.
- Answer view: the amount in `figure-xl`, one line naming the employer, then breakdown rows in tabular figures. Code computes every number; the model never does arithmetic.
- Format money with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
