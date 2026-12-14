export interface CompressedUploadImage {
  id: string;
  name: string;
  dataUrl: string;
  sizeKb: number;
}

export async function compressImageFile(file: File): Promise<CompressedUploadImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read ${file.name}`));
      el.src = objectUrl;
    });

    const maxWidth = 1600;
    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    }
    const base64Len = dataUrl.split(',')[1]?.length ?? 0;
    const sizeKb = Math.max(1, Math.round((base64Len * 3) / 4 / 1024));

    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      dataUrl,
      sizeKb,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
