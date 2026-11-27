# Install on Android and iPhone

Checked against WebKit, MDN-derived and vendor docs on 26 Nov:
- Android Chrome fires `beforeinstallprompt`. Daymark shows its own install button after the first saved entry. The manifest's `share_target` lets a worker share a UPI screenshot straight into the app.
- iPhone and iPad have no install prompt and no `beforeinstallprompt`. Installing is Share, then Add to Home Screen. Since iOS 26, every site added that way opens as a web app by default.
- iPhone has no share target, so the UPI screenshot uses a file picker there.
- On iPhone, Web Push works only inside the installed app, and only after the worker taps to allow it (iOS 16.4 and later).
- Safari 26 added PCM and ALAC recording to MediaRecorder. Daymark records raw PCM through Web Audio and encodes 16 kHz WAV itself, which Wispr requires and Saaras accepts. The same code runs on both platforms.

What the design needs:
- Manifest: `name`, `short_name` "Daymark", `start_url` "/?src=app", `display` "standalone", `background_color` = `canvas`, icons at 192 and 512, a maskable 512 with the mark inside the central 80%, and an opaque 180px `apple-touch-icon`.
- `theme_color` per scheme: two `<meta name="theme-color">` tags with `media="(prefers-color-scheme: …)"`, `#f7f9fc` and `#11151b`.
- `viewport-fit=cover`, with `env(safe-area-inset-*)` padding on the header and the mic dock.
- Standalone mode has no browser back button, so every sub-page has its own back button.
- InstallSheet on iPhone appears only in a Safari tab (`navigator.standalone === false`), after the first saved entry. It speaks the steps and shows the share icon.
- Audio on iPhone: create and resume one `AudioContext` on the mic tap, then play the read-back through it. This needs testing on a real iPhone.

Status to state plainly: it installs on both platforms; the voice loop has been tested on Android only until an iPhone runs it.

Later: a Play Store listing through a Trusted Web Activity (Bubblewrap); an App Store listing needs a native wrapper such as Capacitor.
