export interface CompressedImageResult {
  base64: string;
  sizeKB: number;
  mimeType: string;
}

/**
 * 클라이언트 내부에서 가로 360px 이하, WebP/JPEG 품질 0.65 수준으로
 * 자동 리사이징 및 압축하여 Base64 문자열(목표 15~30KB)로 변환합니다.
 */
export async function compressImageToBase64(
  file: File,
  maxWidth = 360,
  quality = 0.65
): Promise<CompressedImageResult> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('이미지를 디코딩할 수 없습니다.'));
    image.src = dataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D 컨텍스트를 생성할 수 없습니다.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // WebP 우선 시도 후 미지원 시 JPEG 폴백
  let base64 = canvas.toDataURL('image/webp', quality);
  let mimeType = 'image/webp';
  if (!base64.startsWith('data:image/webp')) {
    base64 = canvas.toDataURL('image/jpeg', quality);
    mimeType = 'image/jpeg';
  }

  // 만약 35KB를 초과하면 품질을 살짝 낮춰 목표 용량(15~30KB)에 맞춤
  let sizeKB = Math.round(((base64.length * 3) / 4) / 1024);
  if (sizeKB > 35) {
    const lowerBase64 = canvas.toDataURL(mimeType, 0.5);
    const lowerKB = Math.round(((lowerBase64.length * 3) / 4) / 1024);
    if (lowerKB < sizeKB) {
      base64 = lowerBase64;
      sizeKB = lowerKB;
    }
  }

  return { base64, sizeKB, mimeType };
}
