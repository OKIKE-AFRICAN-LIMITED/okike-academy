import type { MetadataRoute } from "next";

/** Makes Okike Academy installable as an app on phones and computers. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Okike Academy",
    short_name: "Okike Academy",
    description: "Short, focused video courses from Okike. Learn practical skills like cybersecurity at your own pace.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#0e0e0e",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "My learning",
        short_name: "My learning",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Browse courses",
        short_name: "Courses",
        url: "/",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
