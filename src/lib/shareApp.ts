export interface ShareResult {
  method: 'native' | 'clipboard' | 'cancelled' | 'failed';
}

export async function shareForsaApp(): Promise<ShareResult> {
  const url =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://forsa.app';
  const title = 'فرصة — FORSA';
  const text = 'تطبيق فرصة للوظائف والسوق والتوصيل في جنوب سيناء ومصر. جرّبه الآن!';

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return { method: 'native' };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { method: 'cancelled' };
      }
      // Fall through to clipboard copy if native share fails (e.g. iframe restriction).
    }
  }

  const shareText = `${title}\n${text}\n${url}`;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareText);
      return { method: 'clipboard' };
    } catch {
      // Fall through to legacy textarea copy.
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) return { method: 'clipboard' };
    } catch {
      return { method: 'failed' };
    }
  }

  return { method: 'failed' };
}
