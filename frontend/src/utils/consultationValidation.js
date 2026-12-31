// Partner weekly availability schedule (0 = Sunday ... 6 = Saturday)
// Today's availability also respects the live `isAvailableToday` toggle from Admin.
const PARTNER_WEEKLY_SCHEDULE = {
  'kirit soni': [1, 2, 3, 4, 5, 6],   // Off Sunday
  'ramesh soni': [0, 2, 3, 4, 5, 6],  // Off Monday
  'deep soni': [0, 1, 3, 4, 5, 6],    // Off Tuesday
  'arpan soni': [0, 1, 2, 3, 4, 5]    // Off Saturday
};

const DEFAULT_WEEKLY_DAYS = [1, 2, 3, 4, 5, 6];
const NAME_REGEX = /^[A-Za-z][A-Za-z\s'.-]{0,49}$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMaxBookingDateISO(daysAhead = 90) {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysAhead);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function formatReadableDate(dateStr) {
  const dt = parseISODate(dateStr);
  if (!dt) return dateStr || '';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

export function isPartnerAvailableOnDate(partner, dateStr) {
  if (!partner || !dateStr) return false;
  const dt = parseISODate(dateStr);
  if (!dt) return false;

  const todayISO = getTodayISO();
  if (dateStr === todayISO) {
    return Boolean(partner.isAvailableToday);
  }

  const key = String(partner.name || '').trim().toLowerCase();
  const allowedDays = PARTNER_WEEKLY_SCHEDULE[key] || DEFAULT_WEEKLY_DAYS;
  return allowedDays.includes(dt.getDay());
}

export function getAvailablePartnersForDate(partners = [], dateStr = '') {
  if (!dateStr || !parseISODate(dateStr)) return [];
  return (partners || []).filter((p) => isPartnerAvailableOnDate(p, dateStr));
}

export function normalizeName(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

export function validateConsultationForm(values, { products = [], partners = [] } = {}) {
  const errors = {};

  const firstName = normalizeName(values.firstName);
  if (!firstName) {
    errors.firstName = 'First name is required.';
  } else if (firstName.length < 2 || firstName.length > 50 || !NAME_REGEX.test(firstName)) {
    errors.firstName = 'Please enter a valid first name.';
  }

  const lastName = normalizeName(values.lastName);
  if (!lastName) {
    errors.lastName = 'Last name is required.';
  } else if (lastName.length < 2 || lastName.length > 50 || !NAME_REGEX.test(lastName)) {
    errors.lastName = 'Please enter a valid last name.';
  }

  const mobileDigits = String(values.mobile || '').replace(/[\s-]/g, '');
  if (!mobileDigits) {
    errors.mobile = 'Mobile number is required.';
  } else if (!INDIAN_MOBILE_REGEX.test(mobileDigits) || /^(\d)\1{9}$/.test(mobileDigits)) {
    errors.mobile = 'Please enter a valid 10-digit mobile number.';
  }

  const selectedProduct = (products || []).find(
    (p) => String(p._id) === String(values.productId) || String(p.sku) === String(values.productId)
  );
  if (!values.productId) {
    errors.productId = 'Please select a product.';
  } else if (!selectedProduct) {
    errors.productId = 'Please select a valid product.';
  }

  const visitDate = String(values.visitDate || '').trim();
  const parsedDate = parseISODate(visitDate);
  const todayISO = getTodayISO();
  const maxISO = getMaxBookingDateISO();
  if (!visitDate) {
    errors.visitDate = 'Please select your preferred visit date.';
  } else if (!parsedDate || visitDate < todayISO || visitDate > maxISO) {
    errors.visitDate = 'Please select a valid upcoming visit date.';
  }

  const availablePartners = getAvailablePartnersForDate(partners, visitDate);
  const selectedPartner = availablePartners.find(
    (p) => String(p._id) === String(values.partnerId) || String(p.name) === String(values.partnerId)
  );

  if (visitDate && parsedDate && availablePartners.length === 0) {
    errors.partnerId = 'No partners are available on this date. Please choose another date.';
  } else if (!values.partnerId) {
    errors.partnerId = 'Please select an available partner.';
  } else if (!selectedPartner) {
    errors.partnerId = 'The selected partner is no longer available for this date. Please choose another partner or date.';
  }

  const message = String(values.message || '').trim();
  if (message.length > 500) {
    errors.message = 'Message must be within 500 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      firstName,
      lastName,
      mobile: mobileDigits,
      product: selectedProduct || null,
      visitDate,
      partner: selectedPartner || null,
      message
    }
  };
}

export function buildConsultationWhatsAppUrl(sanitized, adminNumber = '919974874474') {
  const digits = String(adminNumber || '').replace(/\D/g, '') || '919974874474';
  const productLabel = sanitized.product
    ? `${sanitized.product.name} (${sanitized.product.sku})`
    : 'Showroom Consultation';

  const lines = [
    'RATANFLOW CONSULTATION REQUEST',
    '',
    'Customer:',
    `${sanitized.firstName} ${sanitized.lastName}`,
    '',
    'Mobile:',
    sanitized.mobile,
    '',
    'Product:',
    productLabel,
    '',
    'Visit Date:',
    formatReadableDate(sanitized.visitDate),
    '',
    'Requested Partner:',
    sanitized.partner ? sanitized.partner.name : 'Available Partner'
  ];

  if (sanitized.message) {
    lines.push('', 'Message:', sanitized.message);
  }

  const text = lines.join('\n');
  return {
    message: text,
    whatsappUrl: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
  };
}
