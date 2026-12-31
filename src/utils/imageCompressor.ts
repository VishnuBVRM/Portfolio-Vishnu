// Compresses uploaded background and profile images so they remain crisp while
// staying comfortably under Firestore's 1 MB document size limit and localStorage quotas.

export interface CompressOptions {
  maxWidth: number;
  maxHeight: number;
  maxChars: number;
  initialQuality?: number;
}

const loadImageFromFile = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image file.'));
    };
    img.src = objectUrl;
  });

const encodeCanvas = (
  img: HTMLImageElement,
  scale: number,
  mimeType: string,
  quality: number
): string => {
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image compressor.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(mimeType, quality);
};

export const compressImageFile = async (
  file: File,
  { maxWidth, maxHeight, maxChars, initialQuality = 0.8 }: CompressOptions
): Promise<{ ok: true; dataUrl: string; approxBytes: number } | { ok: false; error: string }> => {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please select a valid image file (PNG, JPG, WEBP).' };
  }
  if (file.size > 12 * 1024 * 1024) {
    return { ok: false, error: 'File size exceeds 12 MB. Please choose a smaller image.' };
  }

  try {
    const img = await loadImageFromFile(file);
    const baseScale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    let scale = baseScale;
    let quality = initialQuality;

    // Prefer WebP for best compression ratio, fall back to JPEG if browser emits PNG.
    let mimeType = 'image/webp';
    let dataUrl = encodeCanvas(img, scale, mimeType, quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = encodeCanvas(img, scale, mimeType, quality);
    }

    let attempts = 0;
    while (dataUrl.length > maxChars && attempts < 8) {
      attempts += 1;
      if (quality > 0.45) {
        quality = Number((quality - 0.1).toFixed(2));
      } else {
        scale *= 0.8;
      }
      dataUrl = encodeCanvas(img, scale, mimeType, quality);
    }

    if (dataUrl.length > maxChars) {
      return {
        ok: false,
        error: 'Image is still too large after compression. Please use a simpler or smaller photo.',
      };
    }

    return { ok: true, dataUrl, approxBytes: Math.round((dataUrl.length * 3) / 4) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to process image.',
    };
  }
};
