import { getApp, getApps, initializeApp } from 'firebase/app';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export type VerificationDocKind = 'national_id' | 'criminal_record';

export interface ProcessedVerificationDoc {
  fileName: string;
  dataUrl: string;
  blob: Blob;
  sizeBytes: number;
}

export interface UploadedVerificationResult {
  fileName: string;
  url?: string;
  dataUrl?: string;
  storageMode: 'storage' | 'firestore_fallback';
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_COMPRESSED_DATA_URL_LENGTH = 300_000; // ~220 KB binary, safely fits 1 MB doc cap even for 2 docs
const STORAGE_UPLOAD_TIMEOUT_MS = 6000;

function sanitizeFileName(raw: string): string {
  const base = raw.replace(/[^a-zA-Z0-9._\-\u0600-\u06FF ]/g, '').trim();
  return (base || 'document.jpg').slice(0, 120);
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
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
          reject(new Error('تعذر معالجة الصورة المختارة.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressVerificationImage(file: File): Promise<ProcessedVerificationDoc> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط.');
  }
  if (file.size <= 0 || file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 10 ميجابايت.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const scaleCandidates = [900, 760, 640];
  const qualityCandidates = [0.68, 0.56, 0.44, 0.34];

  for (const maxDim of scaleCandidates) {
    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر ضغط الصورة في هذا المتصفح.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualityCandidates) {
      const blob = await canvasToBlob(canvas, quality);
      const dataUrl = await readFileAsDataUrl(blob);
      if (dataUrl.length <= MAX_COMPRESSED_DATA_URL_LENGTH && dataUrl.startsWith('data:image/jpeg;base64,')) {
        return {
          fileName: sanitizeFileName(file.name),
          dataUrl,
          blob,
          sizeBytes: blob.size,
        };
      }
    }
  }

  throw new Error('الصورة كبيرة جداً بعد الضغط. جرّب تصويرها بوضوح أقل أو اقتصاص الحواف.');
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

export async function uploadVerificationDocument(
  userId: string,
  kind: VerificationDocKind,
  docFile: ProcessedVerificationDoc
): Promise<UploadedVerificationResult> {
  try {
    const storage = getFirebaseStorageSafe();
    const safePath = `users/${userId}/verification/${kind}_${Date.now()}.jpg`;
    const fileRef = ref(storage, safePath);
    await withTimeout(
      uploadBytes(fileRef, docFile.blob, { contentType: 'image/jpeg' }),
      STORAGE_UPLOAD_TIMEOUT_MS
    );
    const url = await withTimeout(getDownloadURL(fileRef), STORAGE_UPLOAD_TIMEOUT_MS);
    if (url.startsWith('https://')) {
      return {
        fileName: docFile.fileName,
        url,
        storageMode: 'storage',
      };
    }
  } catch {
    // Firebase Storage may not be enabled or rules not yet published in Console.
    // Fallback to saving the compressed JPEG strictly inside the admin/owner-only Firestore doc.
  }

  return {
    fileName: docFile.fileName,
    dataUrl: docFile.dataUrl,
    storageMode: 'firestore_fallback',
  };
}

export function isSafeVerificationImageSrc(src: string | undefined | null): boolean {
  if (!src) return false;
  if (src.startsWith('https://')) return true;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
}
