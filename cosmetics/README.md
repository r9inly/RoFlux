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

- Borders are 512×512 and are drawn at 124% of the avatar, so the avatar sits
  inside a circle of radius ~206px in the middle.
- Frames are 1536×512 (3:1) with a thin transparent margin, stretched over the
  profile banner.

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
