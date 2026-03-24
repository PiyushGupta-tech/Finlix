interface HEADER_KEYS_INTERFACE {
  HOME: string;
  DASHBOARD: string;
  SERVICES: string;
  BLOG: string;
  ABOUT: string;
  CONTACT: string;
  RULES: string;
  START_TRADING: string;
}

interface HEADER_ADMIN_KEYS_INTERFACE {
  USERS: string;
  REFERRALS: string;
  TRANSACTION_HISTORY: string;
  PHASE_HISTORY: string;
  DASHBOARD: string;
}

interface HEADER_REFERRAL_KEYS_INTERFACE {
  DASHBOARD: string;
  USERS: string;
  SUBSCRIPTIONS: string;
  EARNINGS: string;
}

type HeaderKeys = typeof HEADER_KEYS;
type HeaderValues = HeaderKeys[keyof HeaderKeys];
type AdminHeaderKeys = typeof HEADER_ADMIN_KEYS;
type AdminHeaderValues = AdminHeaderKeys[keyof AdminHeaderKeys];

export const HEADER_KEYS: HEADER_KEYS_INTERFACE = {
  HOME: "home",
  DASHBOARD: "DASHBOARD",
  SERVICES: "services",
  BLOG: "blog",
  ABOUT: "about",
  CONTACT: "contact",
  RULES: "rules",
  START_TRADING: "start_trading",
};

export const HEADER_ADMIN_KEYS: HEADER_ADMIN_KEYS_INTERFACE = {
  DASHBOARD: "dashboard",
  USERS: "users",
  REFERRALS: "referrals",
  TRANSACTION_HISTORY: "transaction_history",
  PHASE_HISTORY: "phase_history",
};

export const HEADER_REFERRAL_KEYS = {
  DASHBOARD: "dashboard",
  USERS: "users",
  SUBSCRIPTIONS: "subscriptions",
  EARNINGS: "earnings",
} as const;

export const HEADER_VALUES: Readonly<Record<HeaderValues, string>> = {
  [HEADER_KEYS.HOME]: "Home",
  [HEADER_KEYS.DASHBOARD]: "Dashboard",
  [HEADER_KEYS.SERVICES]: "Services",
  [HEADER_KEYS.BLOG]: "Blog",
  [HEADER_KEYS.ABOUT]: "About",
  [HEADER_KEYS.CONTACT]: "Contact",
  [HEADER_KEYS.RULES]: "Rules",
  [HEADER_KEYS.START_TRADING]: "Start Trading",
};

export const HEADER_ADMIN_VALUES: Readonly<Record<AdminHeaderValues, string>> =
  {
    [HEADER_ADMIN_KEYS.DASHBOARD]: "Dashboard",
    [HEADER_ADMIN_KEYS.USERS]: "Users",
    [HEADER_ADMIN_KEYS.REFERRALS]: "Referrals",
    [HEADER_ADMIN_KEYS.PHASE_HISTORY]: "Phase History",
    [HEADER_ADMIN_KEYS.TRANSACTION_HISTORY]: "Transaction History",
  };

export const HEADER_REFERRAL_VALUES: Record<string, string> = {
  [HEADER_REFERRAL_KEYS.DASHBOARD]: "Dashboard",
  [HEADER_REFERRAL_KEYS.USERS]: "Users",
  [HEADER_REFERRAL_KEYS.SUBSCRIPTIONS]: "Subscriptions",
  [HEADER_REFERRAL_KEYS.EARNINGS]: "Earnings",
};

export const HEADER_ADMIN_PATHS: Readonly<Record<AdminHeaderValues, string>> = {
  [HEADER_ADMIN_KEYS.DASHBOARD]: "/admin",
  [HEADER_ADMIN_KEYS.USERS]: "/admin/users",
  [HEADER_ADMIN_KEYS.REFERRALS]: "/admin/referrals",
  [HEADER_ADMIN_KEYS.PHASE_HISTORY]: "/admin/phase_history",
  [HEADER_ADMIN_KEYS.TRANSACTION_HISTORY]: "/admin/transactions_history",
};

export const HEADER_REFERRAL_PATHS: Record<string, string> = {
  [HEADER_REFERRAL_KEYS.DASHBOARD]: "/referral",
  [HEADER_REFERRAL_KEYS.USERS]: "/referral/users",
  [HEADER_REFERRAL_KEYS.SUBSCRIPTIONS]: "/referral/subscriptions",
  [HEADER_REFERRAL_KEYS.EARNINGS]: "/referral/earnings",
};

export const HEADER_PATHS = {
  [HEADER_KEYS.START_TRADING]: "/services",
  [HEADER_KEYS.HOME]: "/",
  [HEADER_KEYS.DASHBOARD]: "/user",
  [HEADER_KEYS.SERVICES]: "/services",
  [HEADER_KEYS.BLOG]: "/blog",
  [HEADER_KEYS.ABOUT]: "/about",
  [HEADER_KEYS.CONTACT]: "/contact",
  [HEADER_KEYS.RULES]: "/rules",
};

export const ADMIN_ROUTE = "/admin";
export const REFERRAL_ROUTE = "/referral";