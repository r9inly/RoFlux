# RoFlux cosmetics

Avatar borders and profile frames for the RoFlux Store. They're served to the
extension from this folder through jsDelivr
(`https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics/<file>.webp`), so
they aren't part of the extension download.

## Winter + Neon drop (free)

| Borders | Frames |
| --- | --- |
| Frostbite, Snowfall, Holiday Lights | Frosted Edges, Snowy Night, String Lights |
| Neon Pulse, Neon Orbit, Aurora | Neon Outline, Neon Circuit, Aurora Glow |

Every design has a still `.webp` and a looping `-animated.webp`.

- Borders are 480×480 and are drawn at 124% of the avatar, so the avatar sits
  inside a circle of radius ~206px in the middle.
- Frames are 1836×576 (3:1) with a thin transparent margin, stretched over the
  profile banner.

## Cozy drop (free)

| Borders | Frames |
| --- | --- |
| Black Cat Ears, Ginger Cat Ears, White Cat Ears | Peeking Black Cat, Peeking Ginger Cat, Peeking White Cat |
| Rain Cloud | Rainy Day |

Snowfall (border) and Snowy Night (frame) were redrawn in the same style. They keep
their file names, so anyone who already has them gets the new look automatically.

`source/cozy.py` draws the Cozy drop and the new snow designs at 2x, with fur
strokes, soft shading and light from the top left. `source/cozy-preview.png` shows
them on a profile header.

```sh
python3 cosmetics/source/cozy.py cosmetics                      # all of them
python3 cosmetics/source/cozy.py cosmetics border-cat-ginger    # just one
```

## Adding them to the store

The store reads its catalog from your RoFlux API. Run once (Node 18+):

```sh
ADMIN_KEY=your-admin-key node api/scripts/add-cosmetics.mjs
```

It merges with what's already in the store and can be run again safely.

## Editing or making more

`source/generate.py` draws all of them (needs `pip install cairocffi
opencv-python-headless pillow`):

```sh
python3 cosmetics/source/generate.py cosmetics            # all designs
python3 cosmetics/source/generate.py cosmetics border-aurora   # just one
```
