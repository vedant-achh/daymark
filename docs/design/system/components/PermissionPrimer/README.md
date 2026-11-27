The sheet shown before the browser asks for the microphone, and the recovery sheet after a denial.

- Provide the permission state (from `navigator.permissions.query({ name: 'microphone' })` where the browser supports it) and the retry handler.
- Before: `MicrophoneIcon` fill in a 72px `signal-soft` disc, a spoken line saying what will appear and which word to press ("Allow"), one sentence on what the audio is used for, and one primary button that calls `getUserMedia`.
- After a denial: `MicrophoneSlashIcon` in `gap` on `gap-soft`, "माइक बंद है", one sentence on where to turn it back on, "फिर से कोशिश करें", and "सुनिए" to hear the steps.
- Speak both sheets. A text-only permission screen fails a worker who reads little.
