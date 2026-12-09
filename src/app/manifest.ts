import type { MetadataRoute } from "next";

/** Name and icons used when the store is added to a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VYBD",
    short_name: "VYBD",
    description: "Heavyweight 350 GSM hoodies with large illustrated artwork.",
    start_url: "/",
    display: "standalone",
    background_color: "#efebe6",
    theme_color: "#0e0e0e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
