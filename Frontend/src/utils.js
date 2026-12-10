const EMAIL_RE = /^[a-zA-Z][a-zA-Z0-9._%+-]*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const NAME_RE = /^[a-zA-Z\s.'-]{2,80}$/;
const PHONE_STRIP_RE = /[\s()-]/g;
const PK_PHONE_RE = /^(?:\+92|0092|0)?3[0-9]{9}$/;
const INTL_PHONE_RE = /^\+?[1-9][0-9]{7,13}$/;

function hasRepeatedDigits(digits) {
  return /^(\d)\1{5,}$/.test(digits) || /^012345|123456|987654/.test(digits);
}

export function validateEmail(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return 'Please enter your email address.';
  if (!EMAIL_RE.test(v)) return 'Please enter a valid email (e.g., name@example.com).';

  const [local, domain] = v.split('@');
  const tld = domain.split('.').pop();
  if (!tld || tld.length < 2 || !/^[a-z]+$/.test(tld)) {
    return 'Please enter a valid domain extension (like .com or .pk).';
  }
  if (/^\d+$/.test(local) || hasRepeatedDigits(local.replace(/\D/g, ''))) {
    return 'Email username cannot be random numbers or repeated characters.';
  }
  return '';
}

export function validatePhone(value, { required = false } = {}) {
  const v = String(value ?? '').trim();
  if (!v) return required ? 'Please enter your phone number.' : '';

  const cleaned = v.replace(PHONE_STRIP_RE, '');
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (hasRepeatedDigits(digitsOnly)) {
    return 'Please enter a real phone number, not repeated or random digits.';
  }

  const isPk = cleaned.startsWith('+92') || cleaned.startsWith('0092') || cleaned.startsWith('03');
  if (isPk) {
    if (!PK_PHONE_RE.test(cleaned)) {
      return 'Enter a valid Pakistani mobile number (e.g., 03001234567 or +923001234567).';
    }
    return '';
  }

  if (!INTL_PHONE_RE.test(cleaned)) {
    return 'Enter a valid phone number with 8 to 14 digits.';
  }
  return '';
}

export function validateName(value, label = 'name') {
  const v = String(value ?? '').trim();
  if (!v) return `Please enter your ${label}.`;
  if (!NAME_RE.test(v) || /^\d+$/.test(v)) {
    return `Please enter a valid ${label} using letters only.`;
  }
  return '';
}

export function validatePassword(value, { min = 8 } = {}) {
  const v = String(value ?? '');
  if (!v) return 'Please enter your password.';
  if (v.length < min) return `Password must be at least ${min} characters.`;
  return '';
}

export function validateRequiredText(value, message = 'This field is required.', minLen = 1) {
  const v = String(value ?? '').trim();
  if (!v) return message;
  if (v.length < minLen) return `Please enter at least ${minLen} characters.`;
  return '';
}
