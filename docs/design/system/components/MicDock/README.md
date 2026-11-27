The mic button and the sheet that rises while Daymark listens or thinks.

- Provide the state (idle, listening, thinking, speaking, waiting, disabled), the live audio level from 0 to 1 while listening, and the seconds elapsed for the 28-second ring.
- Idle: a 96px `signal` disc in the bottom third with `MicrophoneIcon` fill at 40px and the caption "दबाकर बोलिए".
- Listening: the sheet rises to 40% of the screen in `signal-soft`. The meter (ElevenLabs `live-waveform`) draws `signal` bars, and the mic turns into Stop inside the 28-second ring. At 28 seconds it stops by itself.
- Thinking: the sheet turns `surface`, `thinking-orbs` (libraries.dev) runs at 64px, and the status reads "समझ रहा हूँ…". After 4 seconds the app says "एक पल…" and shows it in `ink-2`.
- While the app speaks, the mic is hidden, so it never hears itself.
- Play `listen-start` on open and `listen-stop` on close. Android also vibrates for 10ms on open.
- This is the only component with continuous motion, and only while listening or thinking. Under reduced motion the meter steps without smoothing and the orb holds still.
