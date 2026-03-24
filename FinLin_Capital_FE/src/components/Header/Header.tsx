
"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRightIcon, ChevronDownIcon } from "@heroicons/react/20/solid";
import { toast } from "react-toastify";

import { useLogoutMutation } from "@/app/store/apis/authApi";
import {
  logoutAction,
  showLoginDialogBox,
} from "@/app/store/slices/user/authSlice";
import type { RootState } from "@/app/store/store";

import Avatar from "../Avatar/Avatar";
import AdminNotifications from "../admin/AdminNotifications/AdminNotifications";
import {
  ADMIN_ROUTE,
  REFERRAL_ROUTE,
  HEADER_ADMIN_KEYS,
  HEADER_ADMIN_PATHS,
  HEADER_ADMIN_VALUES,
  HEADER_KEYS,
  HEADER_PATHS,
  HEADER_VALUES,
  HEADER_REFERRAL_KEYS,
  HEADER_REFERRAL_PATHS,
  HEADER_REFERRAL_VALUES,
} from "./HeaderData";

type HeaderEntry = {
  key: string;
  label: string;
  href: string;
  isStartTrading: boolean;
};

const START_TRADING_KEY = "START_TRADING";

const Header = () => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const [logout] = useLogoutMutation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const headerVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = headerVideoRef.current;
    if (!video) return;
    video.playbackRate = 1.5;
  }, []);

  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth
  );
  const isAdminView = pathname.includes(ADMIN_ROUTE) || user?.role === "admin";
  const isReferralView = pathname.includes(REFERRAL_ROUTE) || user?.role === "referral";

  const links = buildHeaderEntries(isAdminView && !isReferralView, isReferralView);
  const startTradingLink = links.find((link) => link.isStartTrading);
  const primaryLinks = links.filter((link) => {
    // Hide Home from nav (logo links to home)
    if (link.href === "/") return false;
    // Filter out dashboard link if user is not authenticated
    if (!isAuthenticated && link.href === HEADER_PATHS[HEADER_KEYS.DASHBOARD]) {
      return false;
    }
    if (!isAuthenticated && link.href?.startsWith("/referral")) {
      return false;
    }
    return !link.isStartTrading;
  });

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      
      // Clear password hash on logout
      const { clearPasswordHash } = await import("@/utils/encryption");
      clearPasswordHash();
      console.log("🔐 Password hash cleared on logout");
      
      dispatch(logoutAction());
      toast.success("Logged out successfully!");
      router.push("/");
      setIsMobileMenuOpen(false);
    } catch {
      toast.error("Logout failed");
    }
  };

  const handleMobileMenuToggle = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleMobileLinkClick = () => {
    setIsMobileMenuOpen(false);
  };
  
  return (
    <header className="header-bar-effect sticky top-0 z-50 border-b border-white/10 mb-8 mt-2 w-full relative overflow-hidden">
      {/* Video background: wave runs start to end in container */}
      <div className="header-bg-video-wrap" aria-hidden>
        <video
          ref={headerVideoRef}
          autoPlay
          muted
          loop
          playsInline
          className="header-bg-video"
          aria-hidden
        >
          <source src="/videos/header-background.mp4" type="video/mp4" />
        </video>
      </div>
      {/* Overlay: lighter in middle so wave and color show; darker at edges so wave reads start→end */}
      <div className="header-bg-overlay absolute inset-0" aria-hidden />
      {/* Inner container: same max-width as page content so logo/nav align */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:gap-6 sm:py-5 lg:px-20 lg:py-6">
        <Link href="/" className="header-logo-link flex items-center gap-2 text-white sm:gap-3">
          <span className="header-logo-circle flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300 sm:h-10 sm:w-10">
            FC
          </span>
          <div className="leading-tight">
            <p className="text-base font-semibold uppercase tracking-[0.35em] text-emerald-300 sm:text-lg">
              FinLix
            </p>
            <p className="text-xs text-slate-300 sm:text-sm">Prop Capital Programs</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-200 lg:flex">
          {primaryLinks.map(({ key, label, href }) => (
            <Link
              key={key}
              href={href}
              className={resolveNavClassName(href, pathname)}
            >
              {label}
            </Link>
          ))}
          {isAdminView && !isReferralView && <AdminNotifications />}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-4 lg:flex">
          {!isAuthenticated && (
            <div
              onClick={() => dispatch(showLoginDialogBox())}
              className="cursor-pointer text-sm font-semibold text-slate-200 transition-colors duration-200 hover:text-white"
            >
              Log In
            </div>
          )}
          {/* <Link
            href={startTradingLink?.href ?? "/services"}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
          >
            Start Trading
            <ArrowRightIcon className="h-4 w-4" />
          </Link> */}
          {isAuthenticated && <Avatar handleLogout={handleLogout} />}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={handleMobileMenuToggle}
          className="lg:hidden inline-flex items-center justify-center rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          aria-label="Toggle menu"
        >
          <ChevronDownIcon
            className={`h-6 w-6 transition-transform duration-200 ${
              isMobileMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-slate-950/95 backdrop-blur">
          <nav className="w-full py-3 sm:py-4">
            <div className="space-y-1">
              {/* Navigation Links */}
              {primaryLinks.map(({ key, label, href }) => (
                <Link
                  key={key}
                  href={href}
                  onClick={handleMobileLinkClick}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-semibold transition sm:px-4 sm:py-3 ${
                    pathname === href
                      ? "bg-emerald-400/10 text-emerald-300"
                      : "text-slate-200 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              ))}

              {/* Admin Notifications (if admin) */}
              {isAdminView && !isReferralView && (
                <div className="px-3 py-2.5 sm:px-4 sm:py-3">
                  <AdminNotifications />
                </div>
              )}

              {/* Divider */}
              <div className="my-2 h-px bg-white/10" />

              {/* Login Button (if not authenticated) */}
              {!isAuthenticated && (
                <button
                  onClick={() => {
                    dispatch(showLoginDialogBox());
                    handleMobileLinkClick();
                  }}
                  className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white sm:px-4 sm:py-3"
                >
                  Log In
                </button>
              )}

              {/* Start Trading Button */}
              <Link
                href={startTradingLink?.href ?? "/services"}
                onClick={handleMobileLinkClick}
                className="flex items-center justify-between rounded-lg bg-emerald-400 px-3 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 sm:px-4 sm:py-3"
              >
                Start Trading
                <ArrowRightIcon className="h-4 w-4" />
              </Link>

              {/* Logout Button (if authenticated) */}
              {isAuthenticated && (
                <>
                  <div className="my-2 h-px bg-white/10" />
                  <button
                    onClick={handleLogout}
                    className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/10 hover:text-red-200 sm:px-4 sm:py-3"
                  >
                    Log Out
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;

function buildHeaderEntries(isAdmin: boolean, isReferral: boolean): HeaderEntry[] {
  if (isReferral) {
    return Object.values(HEADER_REFERRAL_KEYS).map((key) => ({
      key,
      label: HEADER_REFERRAL_VALUES[key] ?? key,
      href: HEADER_REFERRAL_PATHS[key] ?? "#",
      isStartTrading: false,
    }));
  }
  const keys = isAdmin ? HEADER_ADMIN_KEYS : HEADER_KEYS;
  const values = isAdmin ? HEADER_ADMIN_VALUES : HEADER_VALUES;
  const paths = isAdmin ? HEADER_ADMIN_PATHS : HEADER_PATHS;

  return Object.keys(keys).map((key) => {
    const typedKey = key as keyof typeof keys;
    const routeKey = keys[typedKey] as keyof typeof paths;
    const href = paths[routeKey] ?? "#";
    return {
      key,
      label: values[routeKey],
      href,
      isStartTrading: key === START_TRADING_KEY,
    };
  });
}

function resolveNavClassName(targetPath: string, currentPath: string) {
  const baseClasses =
    "relative inline-block py-1 transition-colors duration-200 hover:text-white after:absolute after:-bottom-0.5 after:left-0 after:h-0.5 after:w-0 after:bg-emerald-300 after:transition-[width] after:duration-300 hover:after:w-full";

  if (targetPath === currentPath) {
    return `${baseClasses} text-white after:w-full`;
  }

  return `${baseClasses} text-slate-300`;
}
