# Mission Manana ❤️
A cinematic apology experience: **ASCII eyes → Marathi letter in a glowing envelope → blooming flowers → drone-light portrait show.**

Stack: React + Vite, GSAP, Framer Motion, Three.js, Canvas. Fonts are bundled locally (works offline).

## Run it (Windows / VS Code)
1. Extract the ZIP and open the `mission-manana` folder in VS Code.
2. Open the terminal and run:
   ```
   npm install
   npm run dev
   ```
3. Open the local URL Vite prints (usually http://localhost:5173).
   To try it on your phone, run `npm run dev -- --host` and open the "Network" URL on the same Wi-Fi.

## Replace the portrait photos (drone show)
The show turns each portrait into a regular lattice of glowing drones (like a real light show): bright skin = bright drones, black = no drone. Up to ~9,800 drones on desktop, ~5,600 on phones.
1. Make a drone-ready portrait (cut-out + high-contrast monochrome) with the included tool:
   ```
   pip install rembg onnxruntime opencv-python pillow numpy
   python tools/prepare_portrait.py my_photo.jpg public/assets/portraits/mine.jpg --crop 100,50,700,800
   ```
   `--crop x0,y0,x1,y1` = head-and-shoulders area of the original photo. **Crop tightly on the face** – more drones land on her eyes, nose and smile. Use clean photos (no captions, stickers or app screens).
2. Add it to `PORTRAITS` in `src/config.js` (they play in order; the entry with `final: true` must be last – it ends up inside the glowing heart).
Without Python you can put a raw photo in `public/assets/portraits/` and set `prepared: false` (quick in-browser preparation, less accurate).
Missing files fall back to a placeholder silhouette, so the show never breaks.
`green.jpg` (AR-filter stickers on the face) is included but disabled in `src/config.js`.

## Replace the music
Replace `public/assets/audio/bgm.mp3` (or change `MUSIC.src` / `MUSIC.volume` in `src/config.js`).
The bundled track is an **original instrumental generated for this project** (no copyright issues). A commercial Bollywood song may only be used if you have the licence/permission to use it.
Music starts on the first **Continue** click, fades in smoothly, and is never restarted between scenes. The floating control (top-right) has play/pause, mute and a volume slider. During the drone show the music gently swells on the big moments (heart, each portrait, the final heart) and settles afterwards.

## Edit the text
All text is in `src/config.js`: `EYES_LINE`, `LETTER` (the Marathi letter), `FLOWER_LINE`, `FINALE`.

## Production build
```
npm run build      # output in dist/
npm run preview    # test the build locally
```
Upload the `dist/` folder to any static host (Netlify, Vercel, GitHub Pages). Don't open `dist/index.html` by double-clicking — browsers block image sampling from `file://`; use `npm run preview` or a host.

## Notes
- Jump to a scene while customising: `http://localhost:5173/?scene=3` (0 eyes, 1 letter, 2 flowers, 3 drone show).
- Mobile uses fewer drones/particles automatically (5,600 vs 9,800 drones).
- Tap the letter while it is typing to reveal it all instantly.
- Move the mouse / finger: the eyes follow it and the drone sky gently parallaxes.
