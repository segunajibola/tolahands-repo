/**
 * Browser-side photo preparation before upload: corrects orientation, scales
 * the longest side down to `maxDimension` and re-encodes (WebP where the
 * browser supports it, otherwise JPEG). Phone photos of 5–10 MB typically
 * become 300–900 KB. If the browser can't decode the file, the original is
 * returned unchanged and the server/storage limits still apply.
 */
export type PreparedImage = { file: File; width: number | null; height: number | null };

export async function prepareImage(file: File, maxDimension: number, quality = 0.86): Promise<PreparedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { file, width: null, height: null };
  }

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return { file, width: bitmap.width, height: bitmap.height };
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
  if (!blob) return { file, width, height };

  // Keep the original if re-encoding didn't help and no resize was needed.
  if (scale === 1 && blob.size >= file.size) return { file, width, height };

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const name = `${file.name.replace(/\.[^.]+$/, "") || "photo"}.${extension}`;
  return { file: new File([blob], name, { type: blob.type }), width, height };
}
