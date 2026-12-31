import React from 'react';
import { ArrowLeft, Gem, ShieldCheck } from 'lucide-react';
import ConsultationForm from '../components/ConsultationForm';

export default function ConsultationPage({
  products = [],
  partners = [],
  onBackToPublic,
  onInquiryCreated
}) {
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

          <ConsultationForm
            products={products}
            partners={partners}
            onInquiryCreated={onInquiryCreated}
          />
        </div>
      </div>
    </div>
  );
}
