One line in the record: a day of work, a payment, a clip waiting for network, or a correction.

- Provide the date phrase, the employer, the amount and the state: confirmed, from memory, paid, queued or corrected.
- Rows are at least 64px tall on `surface`, with a `hairline` between them and the amount right-aligned at 18px weight 650 in tabular figures.
- Confirmed: the employer's monogram, the day ("आज, पूरा दिन") and the employer's name in `ink-2`.
- From memory: the same, plus `ClockCounterClockwiseIcon` and "पिछली बार जैसा", with the amount underlined dashed.
- Paid: a `paid-soft` row with `HandCoinsIcon` and the amount in `paid`, with a plus sign.
- Queued: `CloudSlashIcon` in `ink-3`, "आवाज़ सेव है" and "नेटवर्क आते ही हिसाब बनेगा". It shows no amount until the clip is understood.
- Corrected: the old amount struck through in `ink-2` with the new one beside it, and "ठीक किया गया" under the date. The record only adds; a correction never deletes the original.
- New rows enter through Magic UI `animated-list`, rewritten to use `m`.
