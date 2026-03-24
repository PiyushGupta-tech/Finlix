"use client";

import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal/ScrollReveal";

const Footer = () => {
  const navigateLinks = [
    { href: "/services", label: "Funding Programs" },
    { href: "/blog", label: "Blog" },
    { href: "/about", label: "About FinLix" },
    { href: "/user", label: "Trader Log In" },
  ];

  const resourcesLinks = [
    { href: "/rules", label: "Rules" },
    { href: "/services#support", label: "Support Hub" },
  ];

  return (
    <footer className="mt-24 border-t border-white/10 bg-slate-950/95 text-slate-200">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-6 py-16 sm:px-12 lg:px-20">
        <ScrollReveal variant="zoom-in" delay={0}>
        <div className="grid gap-12 lg:grid-cols-4">
          {/* Column 1: Logo and Company Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white font-semibold">
                FC
              </span>
              <div className="leading-tight">
                <p className="text-lg font-semibold text-emerald-300">
                  FINLIX
                </p>
                <p className="text-sm text-white">
                  Capital
                </p>
              </div>
            </div>
            <p className="text-sm text-white">
              We fund, coach, and scale disciplined traders across the globe. Master the craft with a disciplined approach.
            </p>
            <div className="text-xs text-white">
              © 2025 FinLix Capital. All rights reserved.
            </div>
          </div>

          {/* Column 2: NAVIGATE */}
          <FooterColumn title="NAVIGATE" links={navigateLinks} />

          {/* Column 3: RESOURCES */}
          <FooterColumn title="RESOURCES" links={resourcesLinks} />

          {/* Column 4: STAY UPDATED */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-300">
              STAY UPDATED
            </h3>
            <p className="text-sm text-white">
              Weekly trade ideas, platform updates.
            </p>
            <a
              href="https://wa.me/918368570384"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            >
              Contact Support on WhatsApp
            </a>
            <div className="space-y-1 text-sm text-white">
              <p>📍 Delhi, India</p>
              <p className="text-xs text-slate-400">+91 8368570384</p>
            </div>
          </div>
        </div>
        </ScrollReveal>
      </div>
    </footer>
  );
};

type FooterColumnProps = {
  title: string;
  links: Array<{ href: string; label: string }>;
};

function FooterColumn({ title, links }: FooterColumnProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-300">
        {title}
      </h3>
      <ul className="space-y-2 text-sm text-white">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link className="transition hover:text-emerald-300" href={href}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Footer;
