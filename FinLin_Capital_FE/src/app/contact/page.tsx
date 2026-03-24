"use client";

import Link from "next/link";
import {
  ChatBubbleLeftRightIcon,
  MapPinIcon,
  PhoneIcon,
  UserGroupIcon,
  BuildingOffice2Icon,
} from "@heroicons/react/24/outline";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

export default function ContactPage() {
  const whatsappNumber = "8368570384";
  const whatsappLink = `https://wa.me/91${whatsappNumber}`;

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-6xl px-16 lg:px-24">
        {/* Header */}
        <ScrollReveal variant="zoom-in" delay={0}>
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
        </ScrollReveal>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Left Column: About & Vision */}
          <div className="space-y-8">
            <ScrollReveal variant="zoom-in" delay={100}>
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
            </ScrollReveal>

            <ScrollReveal variant="zoom-in" delay={200}>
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
            </ScrollReveal>
          </div>

          {/* Right Column: Founders & Contact */}
          <div className="space-y-8">
            <ScrollReveal variant="zoom-in" delay={150}>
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
            </ScrollReveal>

            <ScrollReveal variant="zoom-in" delay={250}>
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
            </ScrollReveal>
          </div>
        </div>

        {/* Follow Us on Social Media */}
        <ScrollReveal variant="fade-up" delay={0}>
          <div className="mt-12 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/50 shadow-xl backdrop-blur-sm">
            <div className="grid md:grid-cols-2">
              {/* Left: Clean gradient accent */}
              <div className="flex flex-col justify-center bg-gradient-to-br from-emerald-600/40 via-emerald-700/30 to-teal-700/40 p-8 sm:p-10 lg:p-12">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                    <UserGroupIcon className="h-6 w-6 text-emerald-300" />
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-white">Join the Community</h3>
                    <p className="text-sm text-white/80">500+ traders funded across India</p>
                  </div>
                </div>
                <p className="mt-6 text-white/90">
                  Connect with us for trading insights, strategies, and updates.
                </p>
              </div>
              {/* Right: Text and social icons */}
              <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">
                <h3 className="text-2xl font-bold text-white sm:text-3xl">Follow Us on Social Media</h3>
                <p className="mt-4 text-slate-300 leading-relaxed">
                  Discover authentic trading stories, share your own journey, and tap into insights to stay sharp and inspired.
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                  {[
                    { name: "WhatsApp", href: whatsappLink, icon: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" },
                    { name: "YouTube", href: "#", icon: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
                    { name: "Instagram", href: "#", icon: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" },
                    { name: "Facebook", href: "#", icon: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" },
                    { name: "X", href: "#", icon: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
                    { name: "LinkedIn", href: "#", icon: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
                  ].map(({ name, href, icon }) => (
                    <Link
                      key={name}
                      href={href}
                      target={href.startsWith("http") ? "_blank" : undefined}
                      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-emerald-400"
                      aria-label={name}
                    >
                      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d={icon} />
                      </svg>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Company Information */}
        <ScrollReveal variant="zoom-in" delay={0}>
          <h2 className="mt-12 mb-8 text-2xl font-bold text-white sm:text-3xl">Company Information</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 backdrop-blur-sm">
              <BuildingOffice2Icon className="mb-3 h-8 w-8 text-emerald-400" />
              <h3 className="font-semibold text-white">Finlix Capital</h3>
              <p className="mt-2 text-sm text-slate-300">
                Delhi, India
              </p>
              <p className="mt-2 text-xs text-slate-400">+91 8368570384</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 backdrop-blur-sm">
              <BuildingOffice2Icon className="mb-3 h-8 w-8 text-emerald-400" />
              <h3 className="font-semibold text-white">Finlix Trading</h3>
              <p className="mt-2 text-sm text-slate-300">
                Delhi, India
              </p>
              <p className="mt-2 text-xs text-slate-400">Trading & Funding</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 backdrop-blur-sm sm:col-span-2 lg:col-span-1">
              <BuildingOffice2Icon className="mb-3 h-8 w-8 text-emerald-400" />
              <h3 className="font-semibold text-white">Finlix Support</h3>
              <p className="mt-2 text-sm text-slate-300">
                Delhi, India<br />
                Serving traders across India & globally
              </p>
              <Link
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-sm font-medium text-emerald-400 transition hover:text-emerald-300"
              >
                Contact on WhatsApp →
              </Link>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal variant="zoom-in" delay={300}>
        {/* Bottom CTA */}
        <div className="mt-10 rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/10 via-emerald-400/5 to-transparent p-8 text-center shadow-2xl backdrop-blur-sm">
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
        </ScrollReveal>
      </div>
    </section>
  );
}
