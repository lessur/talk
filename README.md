# Talk

A "tap to speak" page: tap a box and the phone says the words out loud. Made for someone who cannot speak for a while.

Live at **https://talk.theorycanvas.com**

## For your iPhone

1. **Turn the silent switch off** (the little switch on the left side of the phone; no orange showing) and turn the volume up. With it on, nothing is heard.
2. Open the page, tap **Voice**, then **Test** once. This wakes up the phone's voice and lets you pick a different voice or speed.
3. Optional: tap the Share button in Safari, then **Add to Home Screen**, to get an app icon.

## Using it

- Tap a box to speak it. Type in the top box and tap **Speak** for anything else. **Stop** cuts the voice off.
- **Edit** lets you change a box: tap it to rename it, change what it says or recolour it, use ◀ ▶ to move it, **+ Add button** to make a new one, or **Delete** inside a box to remove it. Tap **Done** when finished.
- Your boxes are saved in this phone's browser only. Nothing is sent anywhere. Clearing Safari's website data erases them.

## Technical

Plain HTML, CSS and JavaScript, no build step, no backend. Speech uses the browser's `speechSynthesis`. Phrases are stored in `localStorage` under the key `talk.v1`. Hosted on GitHub Pages.
