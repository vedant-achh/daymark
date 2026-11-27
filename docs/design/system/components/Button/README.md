Pill buttons and 64px discs for every action in Daymark.

- Provide a label (a verb the worker would say), an optional Phosphor icon, and the variant: primary, secondary or quiet. Use the large size (64px) for the one main action on a sheet and the default 48px elsewhere.
- Put one primary button on a screen. Secondary is the safe way out ("बाद में"). Quiet is for replay and small links.
- The confirm pair is two discs at `target-primary`: the cross on the left (outlined, `ink-3` border), the tick on the right (`signal` fill). Give each a Hindi `aria-label`.
- A disabled button uses `sunken` and `ink-2` and says what is happening ("भेजा जा रहा है…") instead of showing a greyed copy of its label.
- Pressing scales to 0.97 over 120ms. Focus is a 2px `signal` outline at 2px offset.
- Don't put two primary buttons side by side, and don't use `gap` red on a button. The worker side has no destructive actions: a correction is a new entry.
