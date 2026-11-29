/**
 * Shrinks a photo before it is uploaded so pages download far fewer bytes.
 * Photos are resized to fit `maxSize` and re-encoded; small files, GIFs and
 * SVGs are returned untouched so animation/vector quality is never lost.
 */
export async function compressImage(
  file: File,
  { maxSize = 1600, quality = 0.82 }: { maxSize?: number; quality?: number } = {},
): Promise<File> {
  const compressible = /^image\/(jpeg|jpg|png|webp)$/i.test(file.type);
  if (!compressible) return file;
  // Already light enough — leave it exactly as the admin supplied it.
  if (file.size < 400 * 1024) return file;

  try {
    const image = await loadImage(file);
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(image, 0, 0, width, height);

    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, type === "image/png" ? undefined : quality),
    );
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.(jpe?g|png|webp)$/i, type === "image/png" ? ".png" : ".jpg");
    return new File([blob], name, { type });
  } catch {
    // Any decode/canvas failure: fall back to the original file.
    return file;
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    image.src = url;
  });
}
