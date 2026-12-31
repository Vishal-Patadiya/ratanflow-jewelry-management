const DEFAULT_ADMIN_NUMBER = '919974874474';

// Dynamic admin routing map by vessel/project/jewelry category keyword.
// Unmapped items fall back to DEFAULT_ADMIN_NUMBER (919974874474).
const DEFAULT_ADMIN_ROUTING = {
  // Example: 'bridal': '919974874474'
};

export function sanitizeWhatsAppNumber(raw, fallback = DEFAULT_ADMIN_NUMBER) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits : fallback;
}

export function resolveAdminNumber(vesselProject = '', overrideNumber = '', routingMap = DEFAULT_ADMIN_ROUTING) {
  if (overrideNumber) {
    return sanitizeWhatsAppNumber(overrideNumber, DEFAULT_ADMIN_NUMBER);
  }

  const lookup = String(vesselProject || '').trim().toLowerCase();
  if (lookup && routingMap) {
    for (const [pattern, mapped] of Object.entries(routingMap)) {
      if (lookup.includes(pattern.toLowerCase())) {
        return sanitizeWhatsAppNumber(mapped, DEFAULT_ADMIN_NUMBER);
      }
    }
  }

  return DEFAULT_ADMIN_NUMBER;
}

export function createWhatsAppNotification({
  name = '',
  contact = '',
  vesselProject = '',
  meetingDate = '',
  meetingTime = '',
  notes = '',
  adminNumber = '',
  routingMap = DEFAULT_ADMIN_ROUTING
} = {}) {
  try {
    const targetNumber = resolveAdminNumber(vesselProject, adminNumber, routingMap);
    const cleanName = String(name || '').trim() || 'Guest';
    const cleanContact = String(contact || '').trim() || 'Not provided';
    const cleanProject = String(vesselProject || '').trim() || 'Showroom Inquiry';
    const cleanDate = String(meetingDate || '').trim();
    const cleanTime = String(meetingTime || '').trim();
    const cleanNotes = String(notes || '').trim();

    const lines = [
      '📅 New RSVP Received',
      '',
      `👤 Name: ${cleanName}`,
      `📞 Contact: ${cleanContact}`,
      `💎 Vessel/Project: ${cleanProject}`
    ];

    if (cleanDate) {
      lines.push(`📅 Meeting Date: ${cleanDate}`);
    }
    if (cleanTime) {
      lines.push(`🕐 Meeting Time: ${cleanTime}`);
    }
    if (cleanNotes) {
      lines.push(`📝 Notes: ${cleanNotes}`);
    }

    lines.push('', 'Source: Website RSVP');

    const message = lines.join('\n');
    const whatsappUrl = `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;

    return {
      ok: true,
      provider: 'wa.me',
      adminNumber: targetNumber,
      message,
      whatsappUrl
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'wa.me',
      adminNumber: DEFAULT_ADMIN_NUMBER,
      message: '',
      whatsappUrl: ''
    };
  }
}
