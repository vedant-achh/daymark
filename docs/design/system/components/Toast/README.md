Short confirmations at the bottom of the screen, built on shadcn's `toast` in the Base UI style.

- Provide the message and, for an error, one action.
- Toasts use inverse colours: an `ink` ground with `canvas` text, `radius-s` and `shadow-sheet`, with one icon at 24px.
- Saved uses `CheckIcon` and always says "सहेज लिया". Queued uses `CloudSlashIcon`. An error uses `WarningIcon` fill and an action that says what to do ("फिर से बोलिए").
- Pair every toast with speech or a sound, so it is never the only signal.
- Show one at a time for 4 seconds. Errors stay until the worker acts.
