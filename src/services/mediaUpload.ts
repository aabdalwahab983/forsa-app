import { getApp, getApps, initializeApp } from 'firebase/app';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export interface UploadedAvatarResult {
  photoUrl: string;
  storageMode: 'storage' | 'firestore_fallback';
}

export interface UploadedPostMediaResult {
  mediaType: 'image' | 'video';
  mediaUrl: string;
  storageMode: 'storage' | 'firestore_fallback';
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/3gpp',
]);

const MAX_IMAGE_RAW_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_RAW_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_AVATAR_DATA_URL_LENGTH = 110_000; // ~80 KB binary, fits comfortably inside users/{uid}
const MAX_POST_IMAGE_DATA_URL_LENGTH = 300_000; // ~220 KB binary, fits safely inside posts/{id}
const STORAGE_IMAGE_TIMEOUT_MS = 6000;
const STORAGE_VIDEO_TIMEOUT_MS = 35000;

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

function getFirebaseStorageSafe() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return getStorage(app);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('storage-timeout')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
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
  return src.startsWith('https://');
}

export async function compressAvatarImage(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  const isImageMime = !file.type || file.type.startsWith('image/') || ALLOWED_IMAGE_TYPES.has(file.type);
  if (!isImageMime) {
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

  for (const dim of [320, 256, 200]) {
    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة الصورة في هذا المتصفح.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dim, dim);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);

    for (const quality of [0.78, 0.64, 0.5]) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH && dataUrl.startsWith('data:image/jpeg;base64,')) {
        return { blob, dataUrl };
      }
    }
  }

  throw new Error('تعذر ضغط الصورة الشخصية. جرّب اختيار صورة أخرى.');
}

export async function uploadUserAvatar(
  userId: string,
  file: File
): Promise<UploadedAvatarResult> {
  const { blob, dataUrl } = await compressAvatarImage(file);

  try {
    const storage = getFirebaseStorageSafe();
    const fileRef = ref(storage, `users/${userId}/avatar/profile_${Date.now()}.jpg`);
    await withTimeout(
      uploadBytes(fileRef, blob, { contentType: 'image/jpeg' }),
      STORAGE_IMAGE_TIMEOUT_MS
    );
    const url = await withTimeout(getDownloadURL(fileRef), STORAGE_IMAGE_TIMEOUT_MS);
    if (url.startsWith('https://')) {
      return { photoUrl: url, storageMode: 'storage' };
    }
  } catch {
    // Fallback to compact square JPEG inside users/{uid}.photoUrl when Storage is unavailable.
  }

  return { photoUrl: dataUrl, storageMode: 'firestore_fallback' };
}

async function compressPostImage(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  for (const maxDim of [1080, 900, 760, 640]) {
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

    for (const quality of [0.74, 0.6, 0.46, 0.34]) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (dataUrl.length <= MAX_POST_IMAGE_DATA_URL_LENGTH && dataUrl.startsWith('data:image/jpeg;base64,')) {
        return { blob, dataUrl };
      }
    }
  }

  throw new Error('الصورة كبيرة جداً بعد الضغط. اختر صورة أصغر.');
}

function getSafeVideoExtension(mimeType: string): string {
  if (mimeType === 'video/webm') return 'webm';
  if (mimeType === 'video/quicktime') return 'mov';
  if (mimeType === 'video/3gpp') return '3gp';
  return 'mp4';
}

export async function uploadSellerPostMedia(
  userId: string,
  file: File
): Promise<UploadedPostMediaResult> {
  if (file.type.startsWith('video/')) {
    if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
      throw new Error('صيغة الفيديو غير مدعومة. اختر فيديو MP4 أو WebM أو MOV.');
    }
    if (file.size <= 0 || file.size > MAX_VIDEO_RAW_BYTES) {
      throw new Error('حجم الفيديو يجب ألا يتجاوز 25 ميجابايت.');
    }
    const ext = getSafeVideoExtension(file.type);
    try {
      const storage = getFirebaseStorageSafe();
      const fileRef = ref(storage, `posts/${userId}/media_${Date.now()}.${ext}`);
      await withTimeout(
        uploadBytes(fileRef, file, { contentType: file.type }),
        STORAGE_VIDEO_TIMEOUT_MS
      );
      const url = await withTimeout(getDownloadURL(fileRef), STORAGE_IMAGE_TIMEOUT_MS);
      if (url.startsWith('https://')) {
        return { mediaType: 'video', mediaUrl: url, storageMode: 'storage' };
      }
      throw new Error('تعذر الحصول على رابط الفيديو.');
    } catch {
      throw new Error(
        'رفع الفيديو يحتاج تفعيل Firebase Storage ونشر ملف storage.rules أولاً. يمكنك رفع صورة الآن بدلاً من الفيديو.'
      );
    }
  }

  const { blob, dataUrl } = await compressPostImage(file);
  try {
    const storage = getFirebaseStorageSafe();
    const fileRef = ref(storage, `posts/${userId}/media_${Date.now()}.jpg`);
    await withTimeout(
      uploadBytes(fileRef, blob, { contentType: 'image/jpeg' }),
      STORAGE_IMAGE_TIMEOUT_MS
    );
    const url = await withTimeout(getDownloadURL(fileRef), STORAGE_IMAGE_TIMEOUT_MS);
    if (url.startsWith('https://')) {
      return { mediaType: 'image', mediaUrl: url, storageMode: 'storage' };
    }
  } catch {
    // Fallback to compact JPEG inside Firestore post document when Storage is unavailable.
  }

  return { mediaType: 'image', mediaUrl: dataUrl, storageMode: 'firestore_fallback' };
}
