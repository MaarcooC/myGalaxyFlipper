# myGalaxyFlipper

A retro-futuristic, sci-fi themed web pinball game built with **HTML5 Canvas**, **Matter.js**, and the **Web Audio API**. Designed as a lightweight static site hosted on **GitHub Pages**, with full support for both desktop keyboards and mobile touch screens.

![myGalaxyFlipper Preview](images/preview.png)

## Live Demo
Play it here: **[https://MaarcooC.github.io/myGalaxyFlipper/](https://MaarcooC.github.io/myGalaxyFlipper/)**

---

## Features
- **Custom 2D Pinball Physics:** Powered by `Matter.js` with physics sub-stepping and velocity-clamped steel ball dynamics.
- **Responsive Mobile & Desktop Controls:** Low-latency touch zones on mobile and classic keyboard support on desktop.
- **Full Arcade Mechanics:**
  - **Pop Bumpers & Slingshots:** Reactive neon bounce targets with screen shake and spark particles.
  - **Hyper Multiball:** Hit all 3 **Left Drop Targets (Yellow)** to launch 2 extra bonus balls into play simultaneously (with hyper-jump starfield visuals!).
  - **Shield / Ball Save:** Hit all 3 **Right Drop Targets (Green)** to activate a 10-second Ball Save shield between the flippers.
  - **Rollover Lanes & Lane Change:** Light all 3 top lanes to increase your score multiplier (`1X` → `2X` → `3X` → `5X`). Press your flippers to shift lit lanes left or right.
  - **Warp Standup Targets:** Cycle all 3 upper-left targets to green for a **+1,500 Warp Bonus**.
  - **Orbit Boost:** Shoot the ball up the right orbit sensor for a high-speed boost and **+500 points**.
  - **Gravity Hole (Kickout):** Lock the ball inside the hole for **+750 points** before it blasts back toward the bumpers.
  - **High-Speed Spinner:** Spin through the left lane for rapid tick scoring.
  - **Extra Ball:** Automatically awarded every **10,000 points**.
- **Synthesized Audio (Web Audio API):** 100% copyright-safe real-time sound effects (no external MP3s) with a persistent **Mute (`SFX: ON/OFF`)** toggle.
- **Local High Score:** Automatically saves your best score in `localStorage`.

---

## Controls

| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| **Left Flipper** (+ shift lanes left) | `A` or `←` | Tap / hold **left side** of the screen |
| **Right Flipper** (+ shift lanes right) | `D` or `→` | Tap / hold **right side** of the screen |
| **Launch Ball (Plunger)** | Hold & release `Space` or `↓` | Hold & release **bottom-right corner** |

---

## Project Structure
```text
myGalaxyFlipper/
├── index.html       # Main layout, HUD, Game Over & Info overlays
├── style.css        # Responsive neon sci-fi styling & touch zones
├── game.js          # Physics engine, game rules, renderer & Web Audio synth
├── icons/
│   └── github.png   # Repository link icon
└── images/
    └── preview.png  # Game preview screenshot
```

## License
Open-source and free to use, modify, and share. Made with the help of AI.