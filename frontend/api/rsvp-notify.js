const DEFAULT_ADMIN_NUMBER = '919974874474';
const DEDUPE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const recentNotifications = new Map();

// Dynamic routing map by vessel/project/jewelry category keyword (server-side only).
// Unmapped items fall back to ADMIN_WHATSAPP_NUMBER or DEFAULT_ADMIN_NUMBER.
const ADMIN_ROUTING = {
  // Example: 'bridal': '919974874474'
};

function sanitizePhoneNumber(raw, fallback = DEFAULT_ADMIN_NUMBER) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits : fallback;
}

export function resolveAdminWhatsAppNumber(payload = {}) {
  const defaultNumber = sanitizePhoneNumber(
    process.env.ADMIN_WHATSAPP_NUMBER,
    DEFAULT_ADMIN_NUMBER
  );

  const lookupKey = String(
    payload.interestCategory || payload.project || payload.vessel || ''
  )
    .trim()
    .toLowerCase();

  if (lookupKey) {
    for (const [pattern, mappedNumber] of Object.entries(ADMIN_ROUTING)) {
      if (lookupKey.includes(pattern.toLowerCase())) {
        return sanitizePhoneNumber(mappedNumber, defaultNumber);
      }
    }
  }

  return defaultNumber;
}

export function validateRsvpPayload(payload = {}) {
  const customerName = String(payload.customerName || '').trim();
  const phone = String(payload.phone || '').trim();
  const interestCategory = String(
    payload.interestCategory || payload.project || payload.vessel || ''
  ).trim();
  const visitTime = String(payload.visitTime || '').trim();
  const notes = String(payload.notes || '').trim();

  if (!customerName || !phone || !interestCategory || !visitTime) {
    return {
      valid: false,
      message: 'Missing required RSVP fields (customerName, phone, interestCategory, visitTime).'
    };
  }

  if (notes.length > 500) {
    return {
      valid: false,
      message: 'Message must be within 500 characters.'
    };
  }

  // Enforce stricter server-side validation when submitted from /consultation
  if (payload.visitDate) {
    const cleanDigits = phone.replace(/[\s-]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanDigits) || /^(\d)\1{9}$/.test(cleanDigits)) {
      return {
        valid: false,
        message: 'Invalid 10-digit Indian mobile number.'
      };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.visitDate))) {
      return {
        valid: false,
        message: 'Invalid visit date format.'
      };
    }
    if (!payload.productId || !payload.partnerId) {
      return {
        valid: false,
        message: 'Missing productId or partnerId.'
      };
    }
  }

  return {
    valid: true,
    data: {
      customerName: customerName.slice(0, 120),
      phone: phone.slice(0, 40),
      interestCategory: interestCategory.slice(0, 160),
      visitTime: visitTime.slice(0, 100),
      notes: notes.slice(0, 500)
    }
  };
}

export function formatRsvpWhatsAppMessage(data) {
  const lines = [
    '📅 New RSVP Received',
    '',
    `👤 Name: ${data.customerName}`,
    `📞 Contact: ${data.phone}`,
    `💎 Piece / Project: ${data.interestCategory}`,
    `🕐 Visit Date & Time: ${data.visitTime}`
  ];

  if (data.notes) {
    lines.push(`📝 Notes: ${data.notes}`);
  }

  lines.push('', 'Source: RatanFlow Website RSVP');
  return lines.join('\n');
}

function pruneDedupeCache(now) {
  for (const [key, ts] of recentNotifications.entries()) {
    if (now - ts > DEDUPE_TTL_MS) {
      recentNotifications.delete(key);
    }
  }
}

export async function sendRsvpWhatsAppNotification(payload = {}) {
  const validation = validateRsvpPayload(payload);
  if (!validation.valid) {
    return {
      status: 'failed',
      message: validation.message
    };
  }

  const requestId = payload.requestId || payload._id;
  const now = Date.now();
  pruneDedupeCache(now);

  if (requestId && recentNotifications.has(String(requestId))) {
    return {
      status: 'duplicate_skipped',
      message: 'Notification already processed for this RSVP.'
    };
  }

  const adminNumber = resolveAdminWhatsAppNumber(payload);
  const message = formatRsvpWhatsAppMessage(validation.data);
  const whatsappUrl = `https://wa.me/${adminNumber}?text=${encodeURIComponent(message)}`;
  const apiKey = String(process.env.CALLMEBOT_API_KEY || '').trim();

  // Zero-budget wa.me mode (default when CALLMEBOT_API_KEY is not configured)
  if (!apiKey) {
    return {
      status: 'wa_me_ready',
      provider: 'wa.me',
      fallbackAvailable: true,
      whatsappUrl,
      fallbackUrl: whatsappUrl
    };
  }

  if (requestId) {
    recentNotifications.set(String(requestId), now);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url =
      `https://api.callmebot.com/whatsapp.php` +
      `?phone=${encodeURIComponent(adminNumber)}` +
      `&text=${encodeURIComponent(message)}` +
      `&apikey=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal
    });

    const bodyText = await response.text();
    const hasProviderError = !response.ok || /error/i.test(bodyText);

    if (hasProviderError) {
      console.warn(`[WhatsApp RSVP] Optional CallMeBot returned status (${response.status}); using wa.me link.`);
      return {
        status: 'wa_me_ready',
        provider: 'wa.me',
        fallbackAvailable: true,
        whatsappUrl,
        fallbackUrl: whatsappUrl
      };
    }

    return {
      status: 'sent',
      provider: 'callmebot',
      whatsappUrl
    };
  } catch (err) {
    console.warn('[WhatsApp RSVP] Optional CallMeBot request failed; using wa.me link.');
    return {
      status: 'wa_me_ready',
      provider: 'wa.me',
      fallbackAvailable: true,
      whatsappUrl,
      fallbackUrl: whatsappUrl
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const result = await sendRsvpWhatsAppNotification(req.body || {});
  const statusCode = result.status === 'failed' && result.message ? 400 : 200;

  return res.status(statusCode).json({
    success:
      result.status === 'wa_me_ready' ||
      result.status === 'sent' ||
      result.status === 'duplicate_skipped',
    notification: result
  });
}
