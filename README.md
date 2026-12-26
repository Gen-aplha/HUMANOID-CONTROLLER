# HUMANOID CONTROLLER

Outside-phone web interface for NEXORA LIFE V1.

## Files
- `index.html` — controller dashboard
- `style.css` — responsive dark interface
- `app.js` — connection check, movement requests, camera player, voice recognition and casting prompt

## Publish with GitHub Pages
1. Open **Settings → Pages**.
2. Under Build and deployment, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for GitHub Pages to publish the site.

Expected URL: https://gen-aplha.github.io/HUMANOID-CONTROLLER/

## Current implementation status
- Responsive outside-phone interface: implemented.
- Manual direction controls: UI implemented. They remain preview-only until a compatible ESP32 API is available.
- Connection check: requests `GET /status`.
- Movement command: requests `GET /command?move=forward|backward|left|right|stop`.
- Camera: accepts a direct HTTP(S) video stream URL. The inside-phone streaming service still needs to be built.
- Voice: uses browser Web Speech API where supported; browser microphone permission is required.
- Casting: requests the browser's remote playback prompt for the loaded video when supported.

## Important integration work still required
The ESP32 firmware must implement the exact status and command endpoints, suitable CORS permissions, and safe command handling. The inside-phone app must provide a compatible camera stream. Neither hardware integration is created by this frontend alone.

Before enabling motor commands, test the controller with the robot safely supported and supervised by an adult. Keep an independent physical power cutoff/stop method available. Do not rely on a web button as the only emergency stop.

This repository is separate from HUMANOID-ACCESS (the inside-phone face app). The two apps will communicate through the ESP32/local network or a dedicated relay once implemented.
