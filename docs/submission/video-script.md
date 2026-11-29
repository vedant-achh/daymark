# Daymark demo video: shooting script

Draft of 28 Nov 2026, built from the beats in the Round 2 spec, §10.1. Recording day is 30 Nov.

- Length: 2:58 in all, under the 3:00 limit. The running total is at the end.
- Upload: YouTube, set to public. The dashboard allows unlisted, but the form checks for public.
- Picture: app shots come from the Android test phone. The terminal shot is a screen recording on the PC once Docker Desktop is installed, or else the CI job's log of a clean start.
- Subtitles: English, burned in.
- Voices: Ramesh speaks Hinglish and the agent speaks Hindi. Selvi, the delivery rider, types in Tamil, or in Hinglish if Tamil is cut. The narrator (VO) speaks English.
- Lines the app writes: read-backs, the warning and every figure come from code, so the lines given for them below show the expected shape only. The agent words its other lines itself, so those may differ too. Record whatever the app says, and match the subtitle to what is said and shown.

---

## Beat 1. The problem

**0:00 to 0:15 (15 s)**

**On screen:** a printout of the Delhi board's Form XXVII on a table, then the phone showing Daymark's Home as Ramesh.

| Who | Spoken | English subtitle |
|---|---|---|
| VO | "Ramesh is a mason in Delhi who works for several contractors a year. The welfare board wants 90 days of work, shown on a form he can't fill in." | Same as spoken. |

---

## Beat 2. His week, by voice

**0:15 to 0:55 (40 s). One uncut take, with a timer on screen from the tap on the mic, so judges see the real wait.**

**On screen:** Home with the board line "बोर्ड: 84 / 90 दिन, 6 बाकी". Ramesh taps the mic (बात करें). The agent sheet opens and listens, with the live transcript. The read-back card appears, and the agent says it. He answers. "सहेज लिया" shows with "वापस लें". The DayStrip fills, and the board line changes to "बोर्ड: 90 / 90 दिन, गिनती पूरी".

| Who | Spoken | English subtitle |
|---|---|---|
| Ramesh | "Somvar se Shanivaar Sharma ji ke yahan poora din, 600 roz. Nahi, 700. Budhvar ko 500 advance liya." | "Monday to Saturday at Sharma ji's, full days, 600 a day. No, 700. On Wednesday I took a 500 advance." |
| Agent (expected shape) | "सोमवार से शनिवार तक, शर्मा जी के यहाँ छह पूरे दिन, सात सौ रुपये रोज़। बुधवार को पाँच सौ रुपये एडवांस। लिख दूँ?" | "Monday to Saturday at Sharma ji's: six full days at ₹700 a day. A ₹500 advance on Wednesday. Shall I write it down?" |
| Ramesh | "Haan ji, sahi hai." | "Yes, that's right." |
| On screen | "सहेज लिया" | "Saved." |

**Check before recording.** 30 Nov is a Monday, so the agent should read "Somvar se Shanivaar" as 23 to 28 Nov. The seed fills Monday, Wednesday and Friday of the week before the one it runs in, with a ₹500 advance on that Saturday. A demo database seeded on 30 Nov therefore already holds 23, 25 and 27 Nov at Sharma ji's, and the record refuses those days as duplicates. A database seeded on 28 or 29 Nov, and not seeded again, leaves 23 to 28 Nov empty, so the line saves and the count goes from 84 to 90. Any copy seeded on 30 Nov itself, such as a new live-link visitor's, has the same problem. Rehearse the line once on the recording setup, and keep Ramesh's words as they are.

If one card can't carry the whole week (the spike in spec §11 decides), the week comes as two cards, the days and then the advance, each with its own yes.

---

## Beat 3. What Sharma ji owes

**0:55 to 1:17 (22 s). Trim the agent's wait in the edit.**

**On screen:** the agent sheet with the transcript and trace chips. The agent opens Sharma ji's screen, then the balance breakdown, "how this was worked out".

| Who | Spoken | English subtitle |
|---|---|---|
| Ramesh | "Sharma ji pe kitna baaki?" | "How much does Sharma ji still owe me?" |
| Agent (expected shape) | "शर्मा जी पर आपके [बाकी रकम] रुपये बाकी हैं। उनका हिसाब खोल दिया है।" | "Sharma ji owes you ₹[balance]. I've opened his account." |

[balance] is the figure the app computes on the day. Take it from the screen after recording.

---

## Beat 4. The board form

**1:17 to 2:13 (56 s). Trim the waits between turns in the edit. Only beat 2 runs uncut.**

**On screen:** the e-District copy sheet filling field by field, each value tagged "from your record", "you said" or "fill on the portal". Then the who-will-sign step, "कौन साइन करेगा?", with the reason chip "ठेकेदार ने मना किया". Then the Self Declaration review: his days with each employer, the entries he logged late, and the warning. Then the PDF, from the print dialog.

| Who | Spoken | English subtitle |
|---|---|---|
| Ramesh | "Board ka form bhar do." | "Fill in the board form for me." |
| Agent | "आपके पिताजी का नाम क्या है?" | "What is your father's name?" |
| Ramesh | "Suresh Kumar." | "Suresh Kumar." |
| Agent | "आपके 90 दिनों के लिए कौन साइन करेगा: ठेकेदार, यूनियन या लेबर ऑफ़िसर?" | "Who will sign for your 90 days: the contractor, a union or the labour officer?" |
| Ramesh | "Sharma ji sign nahi karenge." | "Sharma ji won't sign." |
| Agent (expected shape; the review card's warning, read word for word) | "आगे बढ़ने से पहले अपने दिन देख लीजिए। जिनके नाम इसमें लिखे हैं, बोर्ड उन्हें फ़ोन कर सकता है। कुछ भी गलत निकला तो बोर्ड कार्रवाई कर सकता है और दिए गए फ़ायदे वापस ले सकता है।" | "Check your days before we go on. The board may phone the employers listed here. If anything turns out false, the board can act against you and take back any benefits paid." |
| Ramesh | "मैंने जाँच लिया।" | "I've checked." |
| Agent | "आपका पैक तैयार है। हर पेज PDF में सहेज सकते हैं।" | "Your pack is ready. You can save each page as a PDF." |

Ramesh says "मैंने जाँच लिया" himself. The agent never says it for him, and a plain "haan" doesn't make the declaration.

---

## Beat 5. The delivery rider, in Tamil

**2:13 to 2:33 (20 s)**

**On screen:** Ramesh's demo banner, then a tap on "दूसरा डेमो देखें" (see the other demo). Selvi's Home appears in Tamil script. She taps Type and types to the chat agent. One card appears with two rows, one for each platform. She taps the speaker button, and the phone reads the card aloud in Tamil. She taps the tick. Her tracker shows this financial year's aggregator-days, two more than before.

| Who | Typed or spoken | English subtitle |
|---|---|---|
| Selvi (types, Tamil, **not yet checked by a native speaker**) | "இன்னைக்கு Swiggy-ல 700, Zomato-ல 400 சம்பாதிச்சேன்." | "Today I earned 700 on Swiggy and 400 on Zomato." |
| Selvi, if Tamil is cut (types, Hinglish) | "Aaj Swiggy pe 700, Zomato pe 400 kamaaye." | Same subtitle. |
| The phone's voice, reading the card (expected shape) | [the card's text, as the app writes it in Tamil] | "Today: Swiggy ₹700, Zomato ₹400. Shall I write it down?" |

If Tamil is cut, the beat stays and Selvi types the Hinglish line instead.

---

## Beat 6. No keys needed

**2:33 to 2:48 (15 s)**

**On screen:** the terminal, sped up and labelled "sped up": `git clone https://github.com/vedant-achh/daymark`, `cd daymark`, `docker compose up`. Then the browser at localhost:3000 with Home as Ramesh. A tap on Talk opens the "key not set" sheet. From it, Add by hand: one work day, its card, the tick, and "सहेज लिया".

| Who | Spoken | English subtitle |
|---|---|---|
| VO | "You don't need any keys. Run docker compose up, and the app starts with two demo workers. Without a key, Talk says so, and a hand entry still saves." | Same as spoken. |

---

## Beat 7. How it was built

**2:48 to 2:58 (10 s)**

**On screen:** a text card with "Daymark" and github.com/vedant-achh/daymark. The card carries the repo link, so the voice-over doesn't read it out.

| Who | Spoken | English subtitle |
|---|---|---|
| VO | "ElevenLabs hears, speaks and runs the agent, with Claude as its model." | Same as spoken. |
| VO | **[WISPR FLOW PLACEHOLDER. Keep this line only if the owner built Daymark with Wispr Flow, for example: "I built it by voice, with Wispr Flow." If not, delete this row.]** | Same as spoken. |

---

## Running total

| Beat | Starts | Length |
|---|---|---|
| 1. The problem | 0:00 | 15 s |
| 2. His week, by voice | 0:15 | 40 s |
| 3. What Sharma ji owes | 0:55 | 22 s |
| 4. The board form | 1:17 | 56 s |
| 5. The delivery rider | 2:13 | 20 s |
| 6. No keys needed | 2:33 | 15 s |
| 7. How it was built | 2:48 | 10 s |
| **Total** | | **178 s = 2:58** |

Against the spec's table, beat 3 is 8 s shorter and beat 4 is 6 s longer, because beat 4 has the most speech: about 30 s across eight turns, by a rough count. That leaves 2 s under the 3:00 limit. If beat 2's real wait runs long, take the time from beat 3 first, then from beat 4's edit, never from beat 2. Beat 7 fits its 10 s only with short lines, so keep the Wispr Flow line to about eight words.

---

## Recording checklist

- [ ] Run the screen recorder's mic test.
- [ ] Record one entry outdoors.
- [ ] Keep hash codes off screen.
