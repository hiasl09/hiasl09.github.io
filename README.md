# Last Ape

VR horror for Meta Quest, made as a website that is also packed as a headset app.

- `index.html`, `js/`, `assets/`: the game
- `manifest.webmanifest`, `sw.js`, `icons/`, `.well-known/`: what makes it an app
- `privacy.html`, `support.html`: the pages the store asks for
- `app/`: the Android project, made with Meta's Bubblewrap
- `.github/workflows/build-app.yml`: builds the app; the file is under Actions, in the newest run

The finished app must be signed with the game's own key. The key is not in here and must never be put in here.
