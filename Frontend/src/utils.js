export function formatLeft(ms) {
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(m, 1)}m`;
}

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export const fmtDay = (iso) => new Date(iso).toLocaleDateString([], { dateStyle: 'medium' });

// The status shown to people. Posts waiting for an admin show as PENDING, and a post
// that is still AVAILABLE but past its time shows as EXPIRED.
export const displayStatus = (p) => {
  if (p.approval === 'REJECTED') return 'REJECTED';
  const timeIsUp = new Date(p.expiresAt) < new Date();
  if (p.status === 'EXPIRED' || (p.status === 'AVAILABLE' && timeIsUp)) return 'EXPIRED';
  if (p.approval === 'PENDING') return 'PENDING';
  return p.status;
};

// One account type for everyone. Only admins are special.
export const roleLabel = (role) => (role === 'ADMIN' ? 'Admin' : 'Member');

/* ---------- Form Validators ---------- */
const EMAIL_RE = /^[a-zA-Z][a-zA-Z0-9._%+-]*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const NAME_RE = /^[a-zA-Z\s.'-]{2,80}$/;
const PHONE_STRIP_RE = /[\s()-]/g;
const PK_PHONE_RE = /^(?:\+92|0092|0)?3[0-9]{9}$/;
const INTL_PHONE_RE = /^\+?[1-9][0-9]{7,13}$/;
const PK_EXACT_11_RE = /^0\d{10}$/;


function hasRepeatedOrSequentialDigits(digits) {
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
  if (/^\d+$/.test(local) || hasRepeatedOrSequentialDigits(local.replace(/\D/g, ''))) {
    return 'Email username cannot be all numbers or repeated digits.';
  }
  return '';
}

export function validatePhone(value, { required = false } = {}) {
  const v = String(value ?? '').trim();
  if (!v) return required ? 'Please enter your phone number.' : '';

  const cleaned = v.replace(PHONE_STRIP_RE, '');
  if (!PK_EXACT_11_RE.test(cleaned)) {
    return 'Phone number must be an exact 11-digit number starting with 0 (e.g., 03001234567).';
  }

  const digitsOnly = cleaned.replace(/\D/g, '');
  if (
    (typeof hasRepeatedOrSequentialDigits === 'function' && hasRepeatedOrSequentialDigits(digitsOnly)) ||
    /^(\d)\1{10}$/.test(cleaned) ||
    cleaned === '01234567890'
  ) {
    return 'Please enter a valid phone number, not repeated or sequential digits.';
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
