/**
 * Photos from a phone, made ready for upload. The server accepts JPEG, PNG, WebP and HEIC (iPhone) up to
 * 20 MB and shrinks them itself. A big JPEG, PNG or WebP is shrunk here first so it goes up quickly; HEIC
 * cannot be read by the browser, so it goes as it is.
 */
export const PHOTO_ACCEPT =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif";
export const PHOTO_HINT = "JPEG, PNG, WebP or HEIC (iPhone) photos, up to 20 MB each.";
export const PHOTO_MAX_BYTES = 20 * 1024 * 1024;
/** Above this a JPEG, PNG or WebP is shrunk in the browser first. */
export const SHRINK_ABOVE_BYTES = 15 * 1024 * 1024;
const LONGEST_SIDE = 2560;

export const isHeic = (f: { name: string; type: string }): boolean =>
  /^image\/hei[cf]$/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

/** The words for a photo that cannot be sent, or null when it can. */
export function photoProblem(f: { name: string; type: string; size: number }): string | null {
  const known = isHeic(f) || /^image\/(jpeg|png|webp)$/i.test(f.type);
  if (!known)
    return `${f.name || "This file"} is not a photo we accept. Use a JPEG, PNG, WebP or HEIC photo.`;
  // A big JPEG, PNG or WebP is shrunk first; HEIC is sent as it is, so it must fit.
  if (isHeic(f) && f.size > PHOTO_MAX_BYTES)
    return `${f.name || "This photo"} is larger than 20 MB. Choose a smaller one, or send it as a JPEG.`;
  return null;
}

/** Shrinks a large photo in the browser; returns the file as it is when it is small enough or cannot be read. */
export async function preparePhoto(file: File): Promise<File> {
  if (isHeic(file) || file.size <= SHRINK_ABOVE_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
