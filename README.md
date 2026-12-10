# Sky Patrol

A small, browser-based vertical scrolling airplane game. Avoid the ground guns'
shots and fire your plane's gun upward to destroy them and score points.
You have three hits.

## Play

Open `index.html` in a browser, or serve this directory with
`python3 -m http.server 8000` and visit `http://localhost:8000/`.

- **Desktop:** use the arrow keys to fly and space to fire upward.
- **Mobile:** drag on the game field to fly, and tap **Fire gun**. To use
  motion controls, tap **Enable tilt controls**, grant permission if prompted,
  and hold the device comfortably to calibrate. Tilt to steer. Motion controls
  require a supported device and a secure (HTTPS) connection.

## GitHub Pages

In the repository's **Settings → Pages**, select **GitHub Actions** as the
build and deployment source. After changes are merged to `main`, the Pages
workflow publishes the game at <https://heikomayer.github.io/gametest/>.
The domain root, <https://heikomayer.github.io/>, is reserved for the separate
`HeikoMayer.github.io` user site.
