// js/image-utils.js — shrinks photos before they're saved.
//
// Phone photos are often 3–10 MB. resizePhoto() scales the longest side down
// to 1600px and saves as JPEG (~200–400 KB), which is still sharp on any screen.
// Bonus for privacy: re-drawing the photo strips its hidden EXIF data,
// including the GPS location the camera embedded, so shared photos don't
// leak where they were taken.

/**
 * @param {File|Blob} file  from <input type="file" accept="image/*">
 * @param {object} [options]
 * @param {number} [options.maxSize=1600]  longest side, in pixels
 * @param {number} [options.quality=0.82]  JPEG quality, 0–1
 * @returns {Promise<Blob>} a JPEG Blob, ready for addFind()
 */
export async function resizePhoto(file, { maxSize = 1600, quality = 0.82 } = {}) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('That file is not a photo. Try a JPEG or PNG.');
  }

  const source = await loadImage(file);
  const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  const width = Math.round(source.width * scale);
  const height = Math.round(source.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // JPEG has no transparency; fill with Porcelain so see-through PNGs don't turn black.
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  source.close?.(); // frees memory when it's an ImageBitmap

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('Could not process that photo. Try a different one.');
  return blob;
}

// Decodes the file, turning it upright if the camera saved it sideways.
async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Some browsers don't support the option; fall back to <img> below.
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that photo. Try a JPEG or PNG.'));
    };
    img.src = url;
  });
}
