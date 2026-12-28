export const EGYPT_PHONE_REGEX = /^01[0125]\d{8}$/;
export const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 150,
  EMPLOYER_MIN: 2,
  EMPLOYER_MAX: 120,
  CITY_MIN: 2,
  CITY_MAX: 80,
  DESC_JOB_MIN: 15,
  DESC_JOB_MAX: 2500,
  DESC_PRODUCT_MIN: 10,
  DESC_PRODUCT_MAX: 2000,
  NOTE_MAX: 800,
  CV_SUMMARY_MAX: 2000,
} as const;

export function normalizeEgyptPhone(raw: string): string {
  return raw.replace(/[\s-]/g, '');
}

export function isValidEgyptPhone(raw: string): boolean {
  return EGYPT_PHONE_REGEX.test(normalizeEgyptPhone(raw));
}
