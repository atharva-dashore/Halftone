export type Sample = {
  id: string;
  label: string;
  author: string;
  /** Full-size photo, loaded when the sample is opened. */
  file: string;
  /** 640px copy for the contact sheet on the start screen. */
  thumb: string;
};

const sample = (id: string, label: string, author: string): Sample => ({
  id,
  label,
  author,
  file: `/samples/${id}.jpg`,
  thumb: `/samples/thumbs/${id}.jpg`,
});

/** Freely licensed photos from Unsplash (via Lorem Picsum). Sources in public/samples/CREDITS.md. */
export const SAMPLES: readonly Sample[] = [
  sample("portrait", "Portrait", "Roksolana Zasiadko"),
  sample("lioness", "Lioness", "Samuel Scrimshaw"),
  sample("alley", "Brick alley", "sergee bee"),
  sample("strawberries", "Strawberries", "veeterzy"),
];
