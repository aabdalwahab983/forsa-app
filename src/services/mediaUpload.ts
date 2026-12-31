export interface UploadedAvatarResult {
  photoUrl: string;
  storageMode: 'firestore_base64';
}

export interface UploadedPostMediaResult {
  mediaType: 'image' | 'video';
  mediaUrl: string;
  storageMode: 'firestore_base64' | 'external_link';
}

const MAX_IMAGE_RAW_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_AVATAR_DATA_URL_LENGTH = 110_000; // Strictly under Firestore rules' 120,000 limit
const MAX_COVER_DATA_URL_LENGTH = 280_000; // Strictly under Firestore rules' 310,000 limit
const MAX_POST_IMAGE_DATA_URL_LENGTH = 300_000; // Strictly under Firestore rules' 310,000 limit
const MAX_VIDEO_URL_LENGTH = 600; // Matches Firestore rules' https URL max length

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف المختار.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('تعذر ضغط الصورة.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export function isSafeMediaUrl(src: string | undefined | null): boolean {
  if (!src) return false;
  if (src.startsWith('https://')) return true;
  if (src.startsWith('http://localhost') || src.startsWith('blob:')) return true;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
}

export function isSafeVideoUrl(src: string | undefined | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed.startsWith('https://') || trimmed.length > MAX_VIDEO_URL_LENGTH) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] ?? '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
      }
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function isDirectVideoFileUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return /\.(mp4|webm|mov|ogg|m3u8)(\?.*)?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function isValidImageFile(file: File): boolean {
  return !file.type || file.type.startsWith('image/');
}

export async function compressAvatarImage(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  if (!isValidImageFile(file)) {
    throw new Error('يرجى اختيار ملف صورة صالح من موبايلك.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  // Center crop to square avatar
  const side = Math.min(img.width, img.height);
  const sx = Math.max(0, Math.round((img.width - side) / 2));
  const sy = Math.max(0, Math.round((img.height - side) / 2));

  for (const dim of [320, 256, 200, 160]) {
    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة الصورة في هذا المتصفح.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dim, dim);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);

    for (const quality of [0.78, 0.64, 0.5, 0.38]) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (
        dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH &&
        dataUrl.startsWith('data:image/jpeg;base64,')
      ) {
        return { blob, dataUrl };
      }
    }
  }

  throw new Error('تعذر ضغط الصورة الشخصية. جرّب اختيار صورة أخرى.');
}

// Directly encodes and returns base64 data URL for Firestore (no Firebase Storage required).
export async function uploadUserAvatar(
  _userId: string,
  file: File
): Promise<UploadedAvatarResult> {
  const { dataUrl } = await compressAvatarImage(file);
  return { photoUrl: dataUrl, storageMode: 'firestore_base64' };
}

export async function uploadUserCover(
  _userId: string,
  file: File
): Promise<{ coverPhotoUrl: string; storageMode: 'firestore_base64' }> {
  if (!isValidImageFile(file)) {
    throw new Error('يرجى اختيار ملف صورة صالح للغلاف.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('حجم صورة الغلاف يجب ألا يتجاوز 10 ميجابايت.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  // Crop to wide 16:6 banner ratio like Facebook cover
  const targetRatio = 16 / 6;
  const imgRatio = img.width / Math.max(img.height, 1);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > targetRatio) {
    sw = Math.round(img.height * targetRatio);
    sx = Math.max(0, Math.round((img.width - sw) / 2));
  } else {
    sh = Math.round(img.width / targetRatio);
    sy = Math.max(0, Math.round((img.height - sh) / 2));
  }

  for (const width of [1200, 960, 800, 640]) {
    const height = Math.max(1, Math.round(width / targetRatio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة صورة الغلاف.');
    ctx.fillStyle = '#0A2463';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

    for (const quality of [0.76, 0.62, 0.48, 0.34]) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (
        dataUrl.length <= MAX_COVER_DATA_URL_LENGTH &&
        dataUrl.startsWith('data:image/jpeg;base64,')
      ) {
        return { coverPhotoUrl: dataUrl, storageMode: 'firestore_base64' };
      }
    }
  }

  throw new Error('تعذر ضغط صورة الغلاف. جرّب اختيار صورة أخرى.');
}

async function compressPostImage(
  file: File,
  maxDataUrlLength = MAX_POST_IMAGE_DATA_URL_LENGTH
): Promise<{ blob: Blob; dataUrl: string }> {
  if (!isValidImageFile(file)) {
    throw new Error('يرجى اختيار ملف صورة صالح من موبايلك.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  for (const maxDim of [1080, 900, 760, 640, 520]) {
    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة الصورة في هذا المتصفح.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.74, 0.6, 0.46, 0.34, 0.28]) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (
        dataUrl.length <= maxDataUrlLength &&
        dataUrl.startsWith('data:image/jpeg;base64,')
      ) {
        return { blob, dataUrl };
      }
    }
  }

  throw new Error('الصورة كبيرة جداً بعد الضغط. اختر صورة أصغر.');
}

// Saves post images directly as compressed base64 in Firestore (no Firebase Storage required).
export async function uploadSellerPostMedia(
  _userId: string,
  file: File
): Promise<UploadedPostMediaResult> {
  if (file.type.startsWith('video/')) {
    throw new Error('لإضافة فيديو، اختر "رابط فيديو" والصق رابط الفيديو (https://...).');
  }
  const { dataUrl } = await compressPostImage(file);
  return { mediaType: 'image', mediaUrl: dataUrl, storageMode: 'firestore_base64' };
}

export async function uploadSellerPostImages(
  _userId: string,
  files: File[]
): Promise<string[]> {
  const capped = files.slice(0, 4);
  if (capped.length === 0) return [];
  if (capped.length === 1) {
    const single = await uploadSellerPostMedia(_userId, capped[0]);
    return [single.mediaUrl];
  }
  // Keep per-image payload strictly under 190 KB when storing up to 4 images in one Firestore document
  const perImageCap = capped.length <= 2 ? 280_000 : 190_000;
  const results: string[] = [];
  for (const file of capped) {
    if (file.type.startsWith('video/')) {
      throw new Error('لإضافة فيديو، اختر "رابط فيديو" والصق رابط الفيديو (https://...).');
    }
    const { dataUrl } = await compressPostImage(file, perImageCap);
    results.push(dataUrl);
  }
  return results;
}
