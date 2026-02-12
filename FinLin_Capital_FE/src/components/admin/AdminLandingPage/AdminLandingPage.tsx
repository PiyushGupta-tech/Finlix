"use client";

import {
  type ADMIN_DASHBOARD_KPI_KEYS_INTERFACE,
  type KPI_INTERFACE,
} from "@/app/admin/Admin.data";
import ShadowCard from "@/components/ShadowCard/ShadowCard";
import LineChart from "../Graphs/TotalUsersLineChart";
import PhaseDistribution from "../Graphs/PhaseDistribution";
import {
  useGetAdminDashboardDataQuery,
  type AdminDashboardData,
} from "@/app/store/apis/admin/adminDashboard";
import { useGetUserDataQuery } from "@/app/store/slices/admin/adminLandingPageAPI";

const KPI_KEYS: Array<keyof ADMIN_DASHBOARD_KPI_KEYS_INTERFACE> = [
  "totalUsers",
  "phaseOne",
  "phaseTwo",
  "phaseThree",
  "userLoginsToday",
];

const AdminLandingPage = () => {
  const {
    data: kpiContent,
    isLoading: isKpiLoading,
    error: kpiError,
  } = useGetUserDataQuery();
  const {
    data: adminDashboardData,
    isLoading: isAdminDashboardDataLoading,
    error: adminDashboardError,
  } = useGetAdminDashboardDataQuery();

  if (isKpiLoading || isAdminDashboardDataLoading) {
    return <div>Loading...</div>;
  }

  if (kpiError || adminDashboardError || !kpiContent || !adminDashboardData) {
    return <p>Error fetching dashboard data.</p>;
  }

  const { valueMap, increaseMap } = buildKpiMaps(adminDashboardData);
  const {
    usersInPhases: { phaseOne, phaseTwo, phaseThree },
    monthWiseUserLogin,
  } = adminDashboardData;

  return (
    <div>
      <div className="grid md:grid-cols-5 gap-5 my-8">
        {KPI_KEYS.map((key) => {
          const kpiData = kpiContent[key] as KPI_INTERFACE | undefined;

          if (!kpiData) {
            return null;
          }

          return (
            <ShadowCard
              key={kpiData.key}
              mainText={kpiData.mainText}
              percentageIncrease={`${increaseMap[key]}% increase since last month`}
              totalCount={valueMap[key]}
            />
          );
        })}
      </div>
      <div className="grid md:grid-cols-2 my-8 gap-5">
        <ShadowCard>
          <LineChart data={monthWiseUserLogin} />
        </ShadowCard>
        <ShadowCard>
          <PhaseDistribution
            data={[phaseOne.count, phaseTwo.count, phaseThree.count]}
          />
        </ShadowCard>
      </div>
    </div>
  );
};

export default AdminLandingPage;

function buildKpiMaps(adminDashboardData: AdminDashboardData) {
  const {
    totalUsers,
    userLoginsToday,
    usersInPhases: { phaseOne, phaseTwo, phaseThree },
  } = adminDashboardData;

  const valueMap = {
    totalUsers: totalUsers.count,
    userLoginsToday: userLoginsToday.count,
    phaseOne: phaseOne.count,
    phaseTwo: phaseTwo.count,
    phaseThree: phaseThree.count,
  } as const;

  const increaseMap = {
    totalUsers: totalUsers.increaseSinceLastMonth,
    userLoginsToday: userLoginsToday.increaseSinceLastMonth,
    phaseOne: phaseOne.increaseSinceLastMonth,
    phaseTwo: phaseTwo.increaseSinceLastMonth,
    phaseThree: phaseThree.increaseSinceLastMonth,
  } as const;

  return { valueMap, increaseMap };
}
