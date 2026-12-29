# Adib Syed: portfolio

A 3D study you can walk through. It starts outside at night, with one window lit in a dark building. Scroll to go in through that window, then from project to project, and end on me with a coffee. Pressing a project name goes straight to it. You can also touch things: the lamp, the window, the flasks, the ball and the cat all react.

## Run it

It needs a local server, because the page loads its light and images with `fetch`.

```bash
python -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

## How it works

- `index.html`: the page, its text, the camera and the interactions
- `room.js`: builds every object in the room from code, with no 3D model files
- `outside.js`: the building at night, and the light in the one window
- `me.js`: me in the chair, and how the arm, head and mug move
- `light/`: light baked in Blender in four layers (lamp, screens, night, day), mixed live so the lamp and daylight can switch
- `img/`: screenshots, booklet covers, photo, and the still pictures shown while the page loads (`night*`) or when 3D is not available

Built with Three.js r128. Made by Adib Syed with help from AI tools.
