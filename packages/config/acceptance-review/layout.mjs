const area = (x, y, width, height) => ({ x, y, width, height });

/** The captions are above the desktop browsers, and the phones stand at the right. */
export const captionArea = area(0, 0, 1280, 360);

const places = {
  "Google Chrome": area(0, 360, 640, 360),
  "Microsoft Edge": area(640, 360, 640, 360),
  Firefox: area(0, 720, 640, 360),
  "Safari (WebKit)": area(640, 720, 640, 360),
  "Android (Chrome)": area(1280, 0, 320, 1080),
  "iPhone (Safari)": area(1600, 0, 320, 1080),
};

export const placeOf = (browser) => {
  if (!Object.hasOwn(places, browser)) {
    throw new Error(`The video has no place for ${browser}.`);
  }
  return places[browser];
};
