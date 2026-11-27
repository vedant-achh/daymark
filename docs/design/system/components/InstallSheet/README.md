The sheet that offers to put Daymark on the home screen, shown only after the first saved entry.

- Provide the platform (Android with a captured `beforeinstallprompt` event, or iPhone Safari) and the install and later handlers.
- Android: the app icon, a title, one line, a 64px primary "इंस्टॉल करें" button with `DownloadSimpleIcon` that calls `prompt()`, and a quiet "बाद में".
- iPhone Safari (`navigator.standalone === false`): iOS has no install prompt, so the sheet speaks three numbered steps and shows `ExportIcon` (the share button) and `PlusSquareIcon` (Add to Home Screen) in `signal`, with "फिर से सुनिए" to hear them again.
- Never show it inside the installed app, in other iPhone browsers, or before the worker has seen Daymark work. "बाद में" hides it until the next saved entry.
