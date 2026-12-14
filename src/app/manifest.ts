import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NIASEA — Style Within Reach",
    short_name: "NIASEA",
    description: "Curated international fashion delivered across Nigeria.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4efe7",
    theme_color: "#242321",
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}