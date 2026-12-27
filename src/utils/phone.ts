export function extractIndianDigits(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function isValidIndianMobile(raw: string): boolean {
  const digits = extractIndianDigits(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

export function toIndianE164(raw: string): string {
  const digits = extractIndianDigits(raw);
  return digits ? `+91${digits}` : '';
}

export function formatIndianPhone(raw?: string): string {
  if (!raw) return '';
  const digits = extractIndianDigits(raw);
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return raw;
}
