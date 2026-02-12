export interface KPI_INTERFACE {
  mainText: string;
  count: number;
  increaseSinceLastMonth: string;
  key: string
}
export interface GRAPHS_DATA {
  ACTIVE_USERS: USERS_LINE_CHART;
  USER_SIGNUPS: USERS_LINE_CHART;
}
interface USERS_LINE_CHART {
  LABELS: string[];
  DATA: number[];
}
export interface ADMIN_DASHBOARD_KPI_KEYS_INTERFACE {
  totalUsers: KPI_INTERFACE;
  phaseOne: KPI_INTERFACE;
  phaseTwo: KPI_INTERFACE;
  phaseThree: KPI_INTERFACE;
  userLoginsToday: KPI_INTERFACE;
}

export const ADMIN_DASHBOARD_KPI_KEYS: ADMIN_DASHBOARD_KPI_KEYS_INTERFACE = {
  totalUsers: {
    mainText: "Total Users",
    count: 1242,
    key:"totalUsers",
    increaseSinceLastMonth: "12% increase since last month",
  },
  userLoginsToday: {
    mainText: "User logins today",
    count: 5766,
    key:"userLoginsToday",
    increaseSinceLastMonth: "5% increase since last month",
  },
  phaseOne: {
    mainText: "Users in Phase-I",
    count: 256,
    key:"phaseOne",
    increaseSinceLastMonth: "2% increase since last month",
  },
  phaseTwo: {
    mainText: "Users in Phase-II",
    count: 327,
    key:"phaseTwo",
    increaseSinceLastMonth: "4% increase since last month",
  },
  phaseThree: {
    mainText: "Users in Phase-III",
    count: 1242,
    key:"phaseThree",
    increaseSinceLastMonth: "3% increase since last month",
  },
};
