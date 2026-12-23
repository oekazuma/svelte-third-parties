---
'svelte-third-parties': patch
---

Fix the camera of `Map` in `svelte-third-parties/google-maps`. A page that spreads the camera and writes it back, as in `<Map {...camera} onCameraChanged={({ detail }) => (camera = detail)} />`, no longer breaks or creates the map again and again. A vector map keeps its `heading` and a `zoom` with a fraction, also when it is created again.
