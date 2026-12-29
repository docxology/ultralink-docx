// A transparent 1x1 RGBA pixel. This must work even if native modules fail to load.
const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=';

function fallbackPNG(asDataURL = false) {
  return asDataURL ? `data:image/png;base64,${pixel}` : Buffer.from(pixel, 'base64');
}

module.exports = { fallbackPNG };
