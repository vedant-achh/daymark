The strip of day marks: one per day, grouped by week, so a worker can read a month at a glance.

- Provide the days oldest first, each one worked, paid, today, gap or off, grouped into weeks.
- Marks are 6 by 28px with a 3px radius and 3px apart, weeks 8px apart, on a `sunken` track with `radius-s`. Four weeks fit a phone card.
- Worked days are `ink` and paid days `paid`. Today is a 2px `signal` outline, a gap day has `gap` stripes, and a day off is `hairline`.
- Home shows the last four weeks for each employer. The 90-day page puts the count in `figure-xl`, then one strip per week with its dates on the left and its day count on the right.
- When an entry is saved, the new mark grows to full height over 180ms. Nothing else in the strip moves.
- Give the strip an `aria-label` that says the counts in words, for example "4 हफ़्ते में 19 दिन काम, 11 दिन के पैसे मिले".
