const files = import.meta.glob<string>("../assets/work/*.webp", {
  eager: true,
  import: "default",
});

/** filename (no extension) -> hashed asset url */
export const IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path.split("/").pop()!.replace(".webp", ""),
    url,
  ]),
);
