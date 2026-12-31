import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Gem,
  Loader2,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  User,
  Users
} from 'lucide-react';
import { dataService } from '../services/dataService';
import {
  buildConsultationWhatsAppUrl,
  formatReadableDate,
  getAvailablePartnersForDate,
  getMaxBookingDateISO,
  getTodayISO,
  validateConsultationForm
} from '../utils/consultationValidation';

export default function ConsultationPage({
  products = [],
  partners = [],
  onBackToPublic,
  onInquiryCreated
}) {
  const todayISO = getTodayISO();
  const maxDateISO = getMaxBookingDateISO();

  const [formValues, setFormValues] = useState({
    firstName: '',
    lastName: '',
    mobile: '',
    productId: '',
    visitDate: '',
    partnerId: '',
    message: ''
  });

  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState(null);

  const availablePartners = useMemo(
    () => getAvailablePartnersForDate(partners, formValues.visitDate),
    [partners, formValues.visitDate]
  );

  // Clear partner selection if date changes and previously selected partner is unavailable
  useEffect(() => {
    if (!formValues.partnerId) return;
    const stillAvailable = availablePartners.some(
      (p) => String(p._id) === String(formValues.partnerId) || String(p.name) === String(formValues.partnerId)
    );
    if (!stillAvailable) {
      setFormValues((prev) => ({ ...prev, partnerId: '' }));
    }
  }, [availablePartners, formValues.partnerId]);

  const runValidation = (nextValues) => {
    const result = validateConsultationForm(nextValues, { products, partners });
    setErrors(result.errors);
    return result;
  };

  const handleFieldChange = (field, value) => {
    const nextValues = { ...formValues, [field]: value };
    setFormValues(nextValues);
    setSubmitError('');
    if (touched[field]) {
      runValidation(nextValues);
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    runValidation(formValues);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouched({
      firstName: true,
      lastName: true,
      mobile: true,
      productId: true,
      visitDate: true,
      partnerId: true,
      message: true
    });

    const validation = runValidation(formValues);
    if (!validation.valid) {
      setSubmitError('Please check the highlighted fields.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const { sanitized } = validation;
      const { whatsappUrl } = buildConsultationWhatsAppUrl(sanitized);

      // Persist inquiry into existing RatanFlow system (non-blocking for WhatsApp handoff)
      const res = await dataService.createInquiry({
        customerName: `${sanitized.firstName} ${sanitized.lastName}`,
        phone: sanitized.mobile,
        interestCategory: `${sanitized.product.name} (${sanitized.product.sku})`,
        productId: sanitized.product._id || sanitized.product.sku,
        visitDate: sanitized.visitDate,
        visitTime: formatReadableDate(sanitized.visitDate),
        assignedPartner: sanitized.partner.name,
        partnerId: sanitized.partner._id || sanitized.partner.name,
        notes: sanitized.message
      });

      if (res?.success && res?.data && onInquiryCreated) {
        onInquiryCreated(res.data);
      }

      const finalWhatsappUrl = res?.whatsappUrl || whatsappUrl;
      setSubmittedState({
        whatsappUrl: finalWhatsappUrl,
        customerName: `${sanitized.firstName} ${sanitized.lastName}`,
        productName: `${sanitized.product.name} (${sanitized.product.sku})`,
        visitDateLabel: formatReadableDate(sanitized.visitDate),
        partnerName: sanitized.partner.name
      });

      // Open WhatsApp with pre-filled structured message for customer review & send
      window.open(finalWhatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setSubmitError("We couldn't prepare your WhatsApp request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedState(null);
    setSubmitError('');
    setErrors({});
    setTouched({});
    setFormValues({
      firstName: '',
      lastName: '',
      mobile: '',
      productId: '',
      visitDate: '',
      partnerId: '',
      message: ''
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-charcoal-950 text-slate-100 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top back link */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToPublic}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-gold-400 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Showroom</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-gold-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            RatanFlow Personal Consultation
          </span>
        </div>

        {/* Main Consultation Card */}
        <div className="card-glass rounded-3xl border border-gold-500/30 p-5 sm:p-8 lg:p-10 shadow-2xl space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold">
              <Gem className="w-3.5 h-3.5" />
              <span>Private Showroom Consultation</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-slate-100">
              Schedule a Personal Consultation
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Select the piece you wish to view, choose an upcoming visit date, and pick an available partner.
            </p>
          </div>

          {submittedState ? (
            <div className="p-6 sm:p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4">
              <CheckCircle className="w-11 h-11 text-emerald-400 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-bold font-serif text-slate-100">
                  Your consultation request is ready.
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
                  Please review the WhatsApp message and press Send to complete your request.
                </p>
              </div>

              <div className="max-w-md mx-auto rounded-xl bg-charcoal-900/80 border border-charcoal-800 p-4 text-left text-xs space-y-1.5 text-slate-300">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Customer:</span>
                  <span className="font-medium text-slate-100">{submittedState.customerName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Product:</span>
                  <span className="font-medium text-slate-100 text-right">{submittedState.productName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Visit Date:</span>
                  <span className="font-medium text-slate-100">{submittedState.visitDateLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Partner:</span>
                  <span className="font-medium text-gold-300">{submittedState.partnerName}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={submittedState.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-500 text-charcoal-950 hover:bg-emerald-400 transition inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open WhatsApp to Send</span>
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-charcoal-800 text-slate-200 border border-charcoal-700 hover:bg-charcoal-700 transition"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium"
                >
                  {submitError}
                </div>
              )}

              {/* Group 1: Customer Details */}
              <div className="space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gold-400 flex items-center gap-2 border-b border-charcoal-800 pb-2">
                  <User className="w-3.5 h-3.5" />
                  <span>Customer Details</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="consult-first-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      First Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="consult-first-name"
                      type="text"
                      required
                      value={formValues.firstName}
                      onChange={(e) => handleFieldChange('firstName', e.target.value)}
                      onBlur={() => handleBlur('firstName')}
                      placeholder="e.g. Vishal"
                      className={`w-full bg-charcoal-900 border rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                        touched.firstName && errors.firstName
                          ? 'border-rose-500 focus:border-rose-400'
                          : 'border-charcoal-700 focus:border-gold-500'
                      }`}
                    />
                    {touched.firstName && errors.firstName && (
                      <p className="mt-1 text-[11px] text-rose-400">{errors.firstName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="consult-last-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Last Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="consult-last-name"
                      type="text"
                      required
                      value={formValues.lastName}
                      onChange={(e) => handleFieldChange('lastName', e.target.value)}
                      onBlur={() => handleBlur('lastName')}
                      placeholder="e.g. Soni"
                      className={`w-full bg-charcoal-900 border rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                        touched.lastName && errors.lastName
                          ? 'border-rose-500 focus:border-rose-400'
                          : 'border-charcoal-700 focus:border-gold-500'
                      }`}
                    />
                    {touched.lastName && errors.lastName && (
                      <p className="mt-1 text-[11px] text-rose-400">{errors.lastName}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="consult-mobile" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="consult-mobile"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={12}
                      value={formValues.mobile}
                      onChange={(e) => handleFieldChange('mobile', e.target.value)}
                      onBlur={() => handleBlur('mobile')}
                      placeholder="10-digit Indian mobile (e.g. 9876543210)"
                      className={`w-full bg-charcoal-900 border rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                        touched.mobile && errors.mobile
                          ? 'border-rose-500 focus:border-rose-400'
                          : 'border-charcoal-700 focus:border-gold-500'
                      }`}
                    />
                  </div>
                  {touched.mobile && errors.mobile && (
                    <p className="mt-1 text-[11px] text-rose-400">{errors.mobile}</p>
                  )}
                </div>
              </div>

              {/* Group 2: Visit Details */}
              <div className="space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gold-400 flex items-center gap-2 border-b border-charcoal-800 pb-2">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Visit Details</span>
                </h2>

                <div>
                  <label htmlFor="consult-product" className="block text-xs font-medium text-slate-300 mb-1.5">
                    What would you like to view? <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="consult-product"
                    required
                    value={formValues.productId}
                    onChange={(e) => handleFieldChange('productId', e.target.value)}
                    onBlur={() => handleBlur('productId')}
                    className={`w-full bg-charcoal-900 border rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                      touched.productId && errors.productId
                        ? 'border-rose-500 focus:border-rose-400'
                        : 'border-charcoal-700 focus:border-gold-500'
                    }`}
                  >
                    <option value="">Select a jewelry piece from our vault...</option>
                    {products.map((prod) => (
                      <option key={prod._id || prod.sku} value={prod._id || prod.sku}>
                        {prod.name} — {prod.category} ({prod.sku})
                      </option>
                    ))}
                  </select>
                  {touched.productId && errors.productId && (
                    <p className="mt-1 text-[11px] text-rose-400">{errors.productId}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="consult-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Preferred Visit Date <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="consult-date"
                      type="date"
                      required
                      min={todayISO}
                      max={maxDateISO}
                      value={formValues.visitDate}
                      onChange={(e) => handleFieldChange('visitDate', e.target.value)}
                      onBlur={() => handleBlur('visitDate')}
                      className={`w-full bg-charcoal-900 border rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                        touched.visitDate && errors.visitDate
                          ? 'border-rose-500 focus:border-rose-400'
                          : 'border-charcoal-700 focus:border-gold-500'
                      }`}
                    />
                    {touched.visitDate && errors.visitDate && (
                      <p className="mt-1 text-[11px] text-rose-400">{errors.visitDate}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="consult-partner" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Select Partner <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="consult-partner"
                        required
                        disabled={!formValues.visitDate || availablePartners.length === 0}
                        value={formValues.partnerId}
                        onChange={(e) => handleFieldChange('partnerId', e.target.value)}
                        onBlur={() => handleBlur('partnerId')}
                        className={`w-full bg-charcoal-900 border rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition disabled:opacity-60 ${
                          touched.partnerId && errors.partnerId
                            ? 'border-rose-500 focus:border-rose-400'
                            : 'border-charcoal-700 focus:border-gold-500'
                        }`}
                      >
                        {!formValues.visitDate ? (
                          <option value="">Please select a visit date first</option>
                        ) : availablePartners.length === 0 ? (
                          <option value="">No partners available on this date</option>
                        ) : (
                          <>
                            <option value="">Choose an available partner...</option>
                            {availablePartners.map((partner) => (
                              <option key={partner._id || partner.name} value={partner._id || partner.name}>
                                {partner.name} ({partner.role})
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>
                    {formValues.visitDate && availablePartners.length === 0 ? (
                      <p className="mt-1 text-[11px] text-amber-400">
                        No partners are available on this date. Please choose another date.
                      </p>
                    ) : (
                      touched.partnerId &&
                      errors.partnerId && <p className="mt-1 text-[11px] text-rose-400">{errors.partnerId}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Group 3: Optional Message */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="consult-message" className="block text-xs font-medium text-slate-300">
                    Message / Special Request <span className="text-slate-500">(Optional)</span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {formValues.message.length}/500
                  </span>
                </div>
                <textarea
                  id="consult-message"
                  rows={3}
                  value={formValues.message}
                  onChange={(e) => handleFieldChange('message', e.target.value)}
                  onBlur={() => handleBlur('message')}
                  placeholder="Optional sizing notes, certification preferences, or specific questions..."
                  className={`w-full bg-charcoal-900 border rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition ${
                    touched.message && errors.message
                      ? 'border-rose-500 focus:border-rose-400'
                      : 'border-charcoal-700 focus:border-gold-500'
                  }`}
                />
                {touched.message && errors.message && (
                  <p className="text-[11px] text-rose-400">{errors.message}</p>
                )}
              </div>

              {/* Submit */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting || (Boolean(formValues.visitDate) && availablePartners.length === 0)}
                  className="w-full sm:w-auto px-8 py-3 rounded-xl font-semibold text-xs sm:text-sm bg-gradient-to-r from-gold-500 to-amber-600 text-charcoal-950 hover:brightness-110 shadow-lg shadow-gold-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Preparing Consultation Request...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Consultation Request</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
