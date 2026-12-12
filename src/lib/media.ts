/**
 * Builds a still-image poster for a lesson video.
 *
 * Cloudinary can render a frame of any stored video as a JPG by adding a
 * transformation and swapping the extension, so course cards get real
 * thumbnails without storing separate images. Other hosts return null.
 */
export function videoPosterUrl(
  videoUrl: string | null | undefined,
  { width = 800, height = 450, second = 3 } = {}
): string | null {
  if (!videoUrl) return null;
  // A course cover picture set in the Studio is used as it is (resized on Cloudinary).
  if (/\.(jpe?g|png|webp|avif|gif)(\?.*)?$/i.test(videoUrl)) {
    const img = videoUrl.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i);
    return img ? `${img[1]}w_${width},h_${height},c_fill,q_auto,f_auto/${img[2]}` : videoUrl;
  }
  const match = videoUrl.match(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)\.(mp4|webm|mov)(\?.*)?$/i
  );
  if (!match) return null;
  const [, base, path] = match;
  return `${base}so_${second},w_${width},h_${height},c_fill,q_auto/${path}.jpg`;
}

/** "~30 min" for short courses, "~2 hrs" for longer ones. */
export function formatCourseLength(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "";
  if (hours < 1) return `~${Math.max(5, Math.round((hours * 60) / 5) * 5)} min`;
  const rounded = Math.round(hours * 2) / 2;
  return `~${rounded} hr${rounded === 1 ? "" : "s"}`;
}
