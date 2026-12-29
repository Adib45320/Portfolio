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
- `outside.js`: the street outside, by night with one lit window and by day
- `me.js`: me in the chair, and how the arm, head and mug move
- `light/`: light baked in Blender in four layers (lamp, screens, night, day), mixed live so the lamp and daylight can switch
- `light/uv.bin`: where each surface sits on those light layers, gzipped (`uv.json` is the same thing for older browsers)
- `light/shapes.bin`: the cat and me as finished shapes, gzipped. The code that shapes them is still in `room.js` and `me.js`. If you change it, the page notices and works the shape out in the browser instead, which looks right but loads slower until the file is made again
- `img/`: screenshots, booklet covers, photo, and the still pictures shown while the page loads (`night*`) or when 3D is not available

The street shows first and the room is prepared behind it, so the page can be used after a couple of seconds.

Built with Three.js r128. Made by Adib Syed with help from AI tools.
