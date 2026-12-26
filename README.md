# Talk

A "tap to speak" page: tap a box and the phone says the words out loud. Made for someone who cannot speak for a while.

Live at **https://talk.theorycanvas.com**

## First steps (any phone)

1. **iPhone:** turn the silent switch off (no orange showing) and turn the volume up, or nothing is heard.
2. Tap **Voice → Test voice** once, so the phone's voice is awake. You can also pick a voice and speed there.
3. **Put it on your home screen** (⋯ → *Put it on my home screen*): iPhone Safari Share → Add to Home Screen; Android Chrome ⋮ → Install app. It then opens full screen, works with no connection, and Safari will not clear its saved data.

## Using it

- **Tap a button to speak it.** At the top, type anything and tap **Speak**. **Stop** cuts the voice off, **Voice** sets the voice, speed and button size.
- **Tabs** along the bottom switch between sets of buttons (Quick, Needs, ...) and **lists** of phrases. **⋯ → Tabs** adds, renames, reorders and deletes tabs.
- **History** keeps everything you typed and spoke. Tap a line to say it again; tap its **⋯** to make it a **button** (you choose the tab), **move it to a list**, or delete it.
- **Edit** (top): tap a button to change its words, colour or tab, **drag** a button anywhere (on a touch screen press and hold a moment, then drag; or use ◀ ▶), **+ Add button**, or Delete.
- **Voice** also has a smaller button size to fit more on screen.

## Privacy

Everything you type, every button, tab and the history is stored **only in this phone's browser** (localStorage). Nothing is sent to a server, there are no accounts and no analytics. Speech is made by the phone's own voice. Some phones also offer online voices; they are marked "online" in the voice list and are never used unless you pick one and approve the prompt that says it sends your words over the internet. **⋯ → Privacy and backup** can save and restore a backup file, clear the history or erase everything.

On iPhone the Home Screen app keeps its data separately from Safari: set up your buttons in whichever you will use, or move them with a backup.

## Technical

Plain HTML, CSS and JavaScript, no build step, no backend. Speech uses `speechSynthesis`. Data is in `localStorage` under `talk.v2` (the first version's `talk.v1` is read once and migrated, and left in place). `sw.js` caches the page's own files so it works offline (network first, so updates still arrive). Hosted on GitHub Pages; the CSP is a `<meta>` tag.
