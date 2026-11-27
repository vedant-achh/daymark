# Flows and states

### Home is one screen with a state machine

```
idle ──tap mic──▶ listening ──stop or 28 s──▶ thinking ─┬─▶ readback ──haan──▶ saved ──▶ idle
                                                        ├─▶ question ──answer──▶ readback
                                                        ├─▶ balance ──▶ idle
                                                        └─▶ unclear ──▶ listening
readback ──nahi──▶ "क्या गलत है?" ──▶ listening (correction)
no network at stop ──▶ queued (clip kept on the phone) ──▶ readback when back online
mic denied ──▶ PermissionPrimer (spoken steps to allow it again)
```

| State | On screen | Spoken | Sound |
|---|---|---|---|
| idle | Greeting, balance cards, DayStrip, mic at the bottom | nothing | none |
| listening | Sheet rises to 40%, live meter, "सुन रहा हूँ…", stop button, 28-second ring | nothing | `listen-start` |
| thinking | Thinking orb at 64px, "समझ रहा हूँ…" | "एक पल…" if it takes over 4 seconds | `listen-stop` |
| readback | ReadbackCard; words light up as spoken; tick and cross at 64px | the read-back, ending "सही है?" | none |
| waiting | Small "बोलिए: हाँ या नहीं" under the card; the mic opens only after speech ends | nothing | none |
| question | One question, employer chips | the question | `attention` |
| saved | Card folds into its row, balance ticks, DayStrip gains a mark, toast "सहेज लिया" | nothing | `saved` |
| balance | `figure-xl` takeover: "शर्मा जी पर ₹4,200 बाकी", breakdown rows, gap highlighted | the answer | none |
| queued | Row with `CloudSlashIcon` | "आवाज़ सेव हो गई, नेटवर्क आते ही हिसाब बन जाएगा" | `saved` |
| unclear | "आवाज़ साफ़ नहीं आई। फिर से बोलिए।" with the mic ready | the same line | `error` |

## First run, about 90 seconds and mostly by voice

1. One large "शुरू करें" button. The tap unlocks audio playback, which iPhone and Android both require.
2. Language: the app speaks each language's name in that language, and each name is shown in its own script. Tap or say one.
3. Spoken consent naming every service that hears the audio. Record-keeping is the only switch turned on here; statistics and voice training are asked later, separately.
4. Mic primer: "अब फ़ोन माइक की इजाज़त माँगेगा। 'Allow' दबाइए।" with an arrow toward where the browser shows its prompt. Then the real prompt.
5. First employer by voice: "आप किसके यहाँ काम करते हैं?" creates the first EmployerChip.
6. First entry, guided. Read-back, "haan", saved. The DayStrip gets its first mark. After it, the worker has seen the whole loop once.
7. Install offer, only now that the worker has seen it work.

## Home, idle

```
┌────────────────────────────┐
│ नमस्ते रमेश जी          ⚙ │
│                            │
│ (श) शर्मा जी               │
│     ₹4,200 बाकी            │  ← figure-l, ink
│     ▮▮▮▮▮▯ ▮▮▮▮▮▮ ▮▮▮…     │  ← DayStrip, this employer
│ (व) वर्मा जी               │
│     हिसाब पूरा ✓           │  ← paid
│                            │
│ 90 दिन: 41 / 90            │
│                            │
│          ( mic )           │  ← 96px signal disc, thumb zone
└────────────────────────────┘
```

## Read-back

```
┌────────────────────────────┐
│ आज, शर्मा जी, पूरा दिन,    │  ← readback style, words light as spoken
│ 700 रुपये।                  │
│ एडवांस 500।                │
│ 700 ┄┄ पिछली बार जैसा ⟲    │  ← from memory: dashed underline + icon
│                            │
│ सही है?                    │
│   ( ✕ )          ( ✓ )     │  ← 64px; tick is signal, cross is outline
│ बोलिए: हाँ या नहीं          │
└────────────────────────────┘
```

## Copy

- Address the worker as "आप". Short sentences. One action per screen.
- The screen shows the same words the app speaks. Code writes both from one template; the language model writes neither.
- Numbers are digits on screen and spoken as words.
- Errors say what to do next ("फिर से बोलिए"). An error code alone tells the worker nothing.
- The same action keeps the same name everywhere: the tick is "सही", and the toast after it says "सहेज लिया".
- Every string in every language is checked by a native speaker before it ships.
