import { BLUEPRINT_LIMITS, CurrencyCode } from '../types/catalog';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatPrice(amount: number, currency: CurrencyCode = 'USD'): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '$';
  return `${symbol}${amount.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a PNG, JPEG, or WebP image file.');
  }

  const imageBitmap = await createImageBitmap(file);
  const maxWidth = 1120;
  const maxHeight = 840;

  let targetWidth = imageBitmap.width;
  let targetHeight = imageBitmap.height;

  const widthRatio = maxWidth / targetWidth;
  const heightRatio = maxHeight / targetHeight;
  const ratio = Math.min(1, widthRatio, heightRatio);

  targetWidth = Math.max(1, Math.round(targetWidth * ratio));
  targetHeight = Math.max(1, Math.round(targetHeight * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in this browser.');
  }

  ctx.fillStyle = '#F2EFE9';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const qualities = [0.84, 0.72, 0.58, 0.45];
  for (const quality of qualities) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= BLUEPRINT_LIMITS.imageUrlMaxLength - 5000) {
      return dataUrl;
    }
  }

  // Final smaller pass if image is extraordinarily detailed
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = Math.round(targetWidth * 0.65);
  smallCanvas.height = Math.round(targetHeight * 0.65);
  const smallCtx = smallCanvas.getContext('2d');
  if (smallCtx) {
    smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
    const fallbackUrl = smallCanvas.toDataURL('image/jpeg', 0.6);
    if (fallbackUrl.length <= BLUEPRINT_LIMITS.imageUrlMaxLength) {
      return fallbackUrl;
    }
  }

  throw new Error('Image is still too large after compression. Please use a smaller photo.');
}
