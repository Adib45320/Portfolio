# Adib Syed: portfolio

A 3D study you can walk through. Scroll to move from project to project, or touch things: the lamp, the window, the flasks, the ball and the cat all react.

## Run it

It needs a local server, because the page loads its light and images with `fetch`.

```bash
python -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

## How it works

- `index.html`: the page, its text, the camera and the interactions
- `room.js`: builds every object in the room from code, with no 3D model files
- `light/`: light baked in Blender in four layers (lamp, screens, night, day), mixed live so the lamp and daylight can switch
- `img/`: screenshots, photo, and the still picture shown while the room loads

Built with Three.js r128. Made by Adib Syed with help from AI tools.
