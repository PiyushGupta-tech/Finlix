"use client";

import { ChatBubbleLeftRightIcon, MapPinIcon, PhoneIcon } from "@heroicons/react/24/outline";

export default function ContactPage() {
  const whatsappNumber = "8368570384";
  const whatsappLink = `https://wa.me/91${whatsappNumber}`;

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-6xl px-16 lg:px-24">
        {/* Header */}
        <header className="mb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
            Get in Touch
          </span>
          <h1 className="mt-4 text-4xl font-black text-emerald-300 sm:text-5xl lg:text-6xl">
            Contact Us
          </h1>
          <p className="mt-4 text-lg text-slate-200/80">
            Have questions? We&apos;re here to help you on your trading journey.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Left Column: About & Vision */}
          <div className="space-y-8">
            {/* About Finlix Capital */}
            <div className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 shadow-2xl backdrop-blur-sm">
              <div className="pointer-events-none absolute -top-40 right-1/2 h-80 w-80 translate-x-1/2 rounded-full bg-emerald-400/10 blur-3xl" />
              <div className="relative space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-emerald-300 sm:text-3xl">
                    About Finlix Capital
                  </h2>
                  <div className="mt-2 h-1 w-16 rounded-full bg-emerald-400" />
                </div>
                <p className="text-slate-200/90 leading-relaxed">
                  Finlix Capital is a next-generation fintech and prop-funding ecosystem built to empower retail traders in India. Our mission is to bridge the gap between skill and opportunity by providing traders with funding, structured mentorship, and institutional-grade trading systems.
                </p>
                <p className="text-slate-200/90 leading-relaxed">
                  Unlike traditional prop firms or online trading courses, Finlix offers a complete pathway:
                </p>
                <div className="rounded-2xl bg-white/5 p-4 backdrop-blur-sm">
                  <p className="mb-3 font-semibold text-emerald-300">
                    📌 Learn → Practice → Get Evaluated → Get Funded → Scale → Receive Payouts
                  </p>
                  <p className="text-sm text-slate-200/80">
                    We believe that millions of traders have potential — but lack guidance, discipline, psychology support, and capital. Finlix solves this by combining:
                  </p>
                </div>
                <ul className="space-y-3 text-sm text-slate-200/80">
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Smart funding models</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Institutional market concepts</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Risk-managed trading frameworks</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Trader psychology systems</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Community-driven learning</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span>Mentor-led performance tracking</span>
                  </li>
                </ul>
                <p className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-200/90">
                  Our ecosystem is designed for traders who want to grow — not gamble.
                </p>
              </div>
            </div>

            {/* Vision */}
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-xl backdrop-blur-sm">
              <h2 className="mb-4 text-2xl font-bold text-emerald-300 sm:text-3xl">
                Our Vision
              </h2>
              <p className="text-lg leading-relaxed text-slate-200/90">
                To build India&apos;s largest funded trader ecosystem and make trading a respected skill-based profession.
              </p>
              <p className="mt-4 text-slate-200/80">
                Finlix Capital is not just a platform — it&apos;s an opportunity for traders to build a career, scale responsibly, and trade with confidence.
              </p>
            </div>
          </div>

          {/* Right Column: Founders & Contact */}
          <div className="space-y-8">
            {/* Founders */}
            <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-xl backdrop-blur-sm">
              <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
                Our Team
              </h2>
              <div className="space-y-6">
                {/* Nikhil Anand */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6">
                  <h3 className="text-xl font-semibold text-white">Nikhil Anand</h3>
                  <p className="mt-1 text-sm font-medium text-emerald-300">Founder</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-200/80">
                    Nikhil Anand has professional experience in equity dealing, market execution, investment advisory, and research-based decision support. His role involved handling live markets, assisting clients with trade execution, applying risk-management systems, and interpreting market data to provide structured insights. He also worked closely with retail and high-net-worth market participants, helping them navigate trading platforms, understand market behavior, and approach trading with discipline and clarity.
                  </p>
                </div>

                {/* Nancy Singh */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6">
                  <h3 className="text-xl font-semibold text-white">Nancy Singh</h3>
                  <p className="mt-1 text-sm font-medium text-emerald-300">Co-Founder</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-200/80">
                    Nancy Singh is a finance professional with over 4 years of hands-on experience in the Indian and Forex markets. Her expertise spans across price-action trading, market research, risk evaluation, and strategic trade execution.
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 shadow-2xl backdrop-blur-sm">
              <h2 className="mb-6 text-2xl font-bold text-emerald-300 sm:text-3xl">
                Contact Information
              </h2>
              <div className="space-y-6">
                {/* Location */}
                <div className="flex items-start gap-4 rounded-2xl bg-white/5 p-4 backdrop-blur-sm">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-400/20">
                    <MapPinIcon className="h-6 w-6 text-emerald-300" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Location</h3>
                    <p className="mt-1 text-sm text-slate-200/80">Delhi, India</p>
                  </div>
                </div>

                {/* WhatsApp Support */}
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 rounded-2xl bg-emerald-400/10 border border-emerald-400/20 p-4 backdrop-blur-sm transition hover:bg-emerald-400/20 hover:border-emerald-400/40"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-400/20">
                    <ChatBubbleLeftRightIcon className="h-6 w-6 text-emerald-300" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white">WhatsApp Support</h3>
                    <p className="mt-1 text-sm text-slate-200/80">
                      Chat with us on WhatsApp
                    </p>
                    <p className="mt-2 font-mono text-base font-semibold text-emerald-300">
                      +91 {whatsappNumber}
                    </p>
                  </div>
                  <PhoneIcon className="h-5 w-5 shrink-0 text-emerald-300" />
                </a>

                {/* Call to Action */}
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-6 text-center">
                  <p className="text-sm font-semibold text-emerald-200">
                    Need immediate assistance?
                  </p>
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center justify-center rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                  >
                    Start WhatsApp Chat
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/10 via-emerald-400/5 to-transparent p-8 text-center shadow-2xl backdrop-blur-sm">
          <h2 className="text-2xl font-bold text-emerald-300 sm:text-3xl">
            Ready to Start Your Trading Journey?
          </h2>
          <p className="mt-4 text-slate-200/80">
            Join thousands of traders who are building their careers with Finlix Capital.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            >
              <ChatBubbleLeftRightIcon className="h-5 w-5" />
              Contact Us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
