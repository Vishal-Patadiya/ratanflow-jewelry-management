import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowDown, ArrowRight, Gem, QrCode } from 'lucide-react';

const PRODUCTION_FALLBACK_ORIGIN = 'https://ratanflow-jewelry-management.vercel.app';

const FAMILY_LINEAGE = {
  root: { name: 'Dayalji Bhai' },
  branches: [
    {
      id: 'branch-kirit',
      parent: { name: 'Kirit Soni' },
      child: { name: 'Deep Soni' }
    },
    {
      id: 'branch-ramesh',
      parent: { name: 'Ramesh Soni' },
      child: { name: 'Arpan Soni' }
    }
  ]
};

export function getConsultationUrl() {
  const envOrigin =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_URL
      ? String(import.meta.env.VITE_PUBLIC_URL).replace(/\/+$/, '')
      : '';

  if (envOrigin) {
    return `${envOrigin}/#vip-appointment`;
  }

  if (typeof window !== 'undefined' && window.location) {
    const { hostname, origin } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocal && origin) {
      return `${origin}/#vip-appointment`;
    }
  }

  return `${PRODUCTION_FALLBACK_ORIGIN}/#vip-appointment`;
}

function HeritageCard({ name, isRoot = false }) {
  return (
    <div
      className={`card-glass card-glass-hover rounded-2xl px-6 py-4 text-center transition ${
        isRoot
          ? 'border border-gold-500/40 bg-charcoal-900/90 shadow-lg shadow-gold-500/10 min-w-[210px]'
          : 'border border-charcoal-800 hover:border-gold-500/30 min-w-[190px]'
      }`}
    >
      <div className="flex items-center justify-center gap-2 mb-1.5">
        <span className="h-px w-4 bg-gold-500/40" aria-hidden="true" />
        <Gem
          className={`w-3.5 h-3.5 ${isRoot ? 'text-gold-400' : 'text-gold-500/70'}`}
          aria-hidden="true"
        />
        <span className="h-px w-4 bg-gold-500/40" aria-hidden="true" />
      </div>
      <p
        className={`font-serif font-bold tracking-wide ${
          isRoot ? 'text-lg sm:text-xl text-gold-300' : 'text-base text-slate-100'
        }`}
      >
        {name}
      </p>
    </div>
  );
}

export default function FamilyHeritage() {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const consultationUrl = getConsultationUrl();

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(consultationUrl, {
      width: 220,
      margin: 3,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#070a12',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [consultationUrl]);

  const handleOpenConsultation = (e) => {
    e.preventDefault();
    const target = document.getElementById('vip-appointment');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="our-legacy"
      aria-labelledby="legacy-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full space-y-14 border-t border-charcoal-800/80"
    >
      {/* 1. FAMILY HERITAGE / BUSINESS LEGACY */}
      <div className="space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 text-gold-400 text-xs font-semibold uppercase tracking-wider">
            <Gem className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Our Legacy</span>
          </div>
          <h2
            id="legacy-heading"
            className="text-2xl sm:text-3xl font-bold font-serif text-slate-100"
          >
            A Legacy Built Across Generations
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Connecting generations through trust, relationships, and personal service.
          </p>
        </div>

        {/* Desktop Family Tree (md and above) */}
        <div className="hidden md:flex flex-col items-center">
          {/* Top Generation */}
          <HeritageCard name={FAMILY_LINEAGE.root.name} isRoot />

          {/* Vertical stem from root */}
          <div className="w-px h-8 bg-gradient-to-b from-gold-500/60 to-gold-500/30" aria-hidden="true" />

          {/* Horizontal branch bar */}
          <div className="w-full max-w-2xl relative">
            <div className="h-px bg-gold-500/35 w-1/2 mx-auto" aria-hidden="true" />

            <div className="grid grid-cols-2 gap-12">
              {FAMILY_LINEAGE.branches.map((branch) => (
                <div key={branch.id} className="flex flex-col items-center">
                  {/* Vertical drop to second generation */}
                  <div className="w-px h-8 bg-gold-500/35" aria-hidden="true" />

                  <HeritageCard name={branch.parent.name} />

                  {/* Vertical connector to third generation */}
                  <div className="w-px h-8 bg-gold-500/30" aria-hidden="true" />

                  <HeritageCard name={branch.child.name} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Family Tree (< md) */}
        <div className="md:hidden flex flex-col items-center space-y-6">
          <HeritageCard name={FAMILY_LINEAGE.root.name} isRoot />

          <div className="w-full max-w-sm grid grid-cols-1 gap-6">
            {FAMILY_LINEAGE.branches.map((branch) => (
              <div
                key={branch.id}
                className="rounded-2xl border border-charcoal-800 bg-charcoal-900/50 p-4 flex flex-col items-center space-y-3"
              >
                <span className="text-[10px] uppercase tracking-wider text-gold-400/80 font-semibold">
                  From {FAMILY_LINEAGE.root.name}
                </span>
                <ArrowDown className="w-4 h-4 text-gold-500/60" aria-hidden="true" />
                <div className="w-full">
                  <HeritageCard name={branch.parent.name} />
                </div>
                <ArrowDown className="w-4 h-4 text-gold-500/60" aria-hidden="true" />
                <div className="w-full">
                  <HeritageCard name={branch.child.name} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. CONSULTATION QR CODE SECTION */}
      <div className="card-glass rounded-3xl border border-gold-500/25 p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left: Consultation Message & Direct CTA */}
          <div className="space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-gold-400 text-xs font-semibold uppercase tracking-wider">
              <QrCode className="w-4 h-4" aria-hidden="true" />
              <span>Connect With Us</span>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-100">
              Prefer a Personal Consultation?
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto lg:mx-0">
              Scan the QR code to connect directly with the RatanFlow consultation experience, or
              open the reservation form below on this device.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <a
                href="#vip-appointment"
                onClick={handleOpenConsultation}
                className="px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm bg-gradient-to-r from-gold-500 to-amber-600 text-charcoal-950 hover:brightness-110 shadow-lg shadow-gold-500/20 transition inline-flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:ring-offset-2 focus:ring-offset-charcoal-950"
              >
                <span>Open Consultation</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right: Scannable QR Code */}
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="bg-white p-4 rounded-2xl shadow-xl border border-slate-200 inline-flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR code to open the RatanFlow consultation page"
                  className="w-44 h-44 sm:w-48 sm:h-48 block"
                />
              ) : (
                <div className="w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center text-charcoal-900 text-xs font-medium">
                  Generating QR...
                </div>
              )}
            </div>
            <p className="text-xs font-semibold text-gold-300 tracking-wide">
              Scan to Book a Consultation
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
