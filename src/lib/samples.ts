export type Sample = {
  id: string;
  file: string;
  label: string;
  author: string;
  sourceUrl: string;
};

/** Freely licensed photos from Unsplash (via Lorem Picsum). Credits also in public/samples/CREDITS.md. */
export const SAMPLES: readonly Sample[] = [
  {
    id: "portrait",
    file: "/samples/portrait.jpg",
    label: "Portrait",
    author: "Roksolana Zasiadko",
    sourceUrl: "https://unsplash.com/photos/LyeduBb2Auk",
  },
  {
    id: "lioness",
    file: "/samples/lioness.jpg",
    label: "Lioness",
    author: "Samuel Scrimshaw",
    sourceUrl: "https://unsplash.com/photos/sseiVD2XsOk",
  },
  {
    id: "alley",
    file: "/samples/alley.jpg",
    label: "Brick alley",
    author: "sergee bee",
    sourceUrl: "https://unsplash.com/photos/bIQiMWxX_WU",
  },
  {
    id: "strawberries",
    file: "/samples/strawberries.jpg",
    label: "Strawberries",
    author: "veeterzy",
    sourceUrl: "https://unsplash.com/photos/OJJIaFZOeX4",
  },
];
