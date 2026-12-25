# hutri.fi

Personal site of [Hugo Hutri](https://hutri.fi): developer by day, [@hugojuoksee](https://www.instagram.com/hugojuoksee/)
most evenings. It's a running track after the rain. The projects are reflections in its puddles, the career is
painted on the rubber, and by the finish line the sun is up and the track is dry.

## The track is a flat plane

There is no 3D library and there are no models. `src/shaders.js` draws one full-screen triangle and works out, per
pixel, where on a real 400 m track that pixel lands.

- **The rubber** is a tiling height map, generated on the GPU when the page loads. Each ray is marched a couple of
  millimetres into it, which is where the crumbs and their shadows come from.
- **The puddles** are a water level compared with that height map, so the edges follow the crumbs. Each one mirrors a
  picture hanging above the water, just out of frame.
- **The lens** has real depth of field. On a flat plane, one over depth is linear in screen height, so the blur needs
  no depth buffer.

Scrolling moves the camera from stop to stop. "Run it for me" does it at an easy running speed, measured in metres.

If frames get slow the resolution drops first. With reduced motion the camera cuts instead of glides, and without
WebGL 2 the page is plain, readable HTML. Add `?plain` to the address to see that version.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
```

## Editing it

- **Projects:** `projects.js`. Add an entry, drop its picture in `src/pictures/`, done. The order there is the order on
  the track, and the spacing and the brightness of the reflection work themselves out. Without a picture the puddle
  shows the project's name.
- **Other words:** `index.html`. Each `<section>` is one stop.
- **Other stops:** the `ST` list at the top of `src/main.js`, in the same order as the sections. `s` is metres along
  the straight, `u` is metres across the lanes. Painted words also need to be in `words`, further down.

In development, `__track.at(3)` freezes the page at one stop.

## Deploying

Pushing to `master` builds the site and publishes `dist/` to `gh-pages`. Other branches publish nothing. Project pages
such as `/istu` live in their own repos.
