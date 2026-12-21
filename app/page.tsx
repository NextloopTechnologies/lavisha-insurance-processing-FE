"use client";
import React, { useEffect, useState } from "react";
import { useRoles } from "@/lib/roles";
import SidebarLayout from "@/components/SidebarLayout";
import { getDashboardByDate } from "@/services/dashboard";
import AdminDashboard from "@/components/AdminDashboard";

const count = (n?: number) => (n ?? 0).toLocaleString("en-IN");
const rupees = (n?: number) => `₹${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const Dashboard = () => {
  const [loggedInUserName, setLoggedInUserName] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<any>([]);
  const [loading, setLoading] = useState(false);

  const [dateRange, setDateRange] = useState(() => {
    const to = new Date();
    const from = new Date();
    from.setMonth(from.getMonth() - 1);

    return { from, to };
  });
  const [selectHospital, setSelectHospital] = useState("");
  const handleHospitalChange = (value: string) => {
    setSelectHospital(value);
  };

  // read after mount: the server has no cookies, so reading them during render
  // gave the server an empty dashboard and the browser a full one (a hydration mismatch)
  const roles = useRoles();

  useEffect(() => {
    setLoggedInUserName(localStorage.getItem("userName"));
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await getDashboardByDate(
        dateRange.from,
        dateRange.to,
        selectHospital
      );
      if (res?.status === 200) {
        setDashboardData(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [dateRange, selectHospital]);
  const summary = dashboardData?.summary;
  // count and amount of the same claims, side by side
  const statCardData = [
    { label: "Total Claims", value: count(summary?.totalClaims), amountLabel: "Total Amount", amount: rupees(summary?.totalAmount) },
    { label: "Total Settled Claims", value: count(summary?.settledClaims), amountLabel: "Total Settled Amount", amount: rupees(summary?.settledAmount) },
    { label: "Total Pending Claims", value: count(summary?.pendingClaims), amountLabel: "Total Pending Amount", amount: rupees(summary?.pendingAmount) },
  ];

  return (
    <SidebarLayout>
      <div className="relative  p-6 space-y-6 h-[calc(100vh-100px)] overflow-y-scroll">
        {(roles?.includes("ADMIN") || roles?.includes("SUPER_ADMIN")) && (
          <AdminDashboard
            dashboardData={dashboardData}
            loggedInUserName={loggedInUserName}
            dateRange={dateRange}
            setDateRange={setDateRange}
            statCardData={statCardData}
            hospitalFilter={true}
            roles={roles}
            handleHospitalChange={handleHospitalChange}
            selectHospital={selectHospital}
          />
        )}
        {(roles?.includes("HOSPITAL") ||
          roles?.includes("HOSPITAL_MANAGER")) && (
          <AdminDashboard
            dashboardData={dashboardData}
            loggedInUserName={loggedInUserName}
            dateRange={dateRange}
            setDateRange={setDateRange}
            statCardData={statCardData}
            roles={roles}
          />
        )}
      </div>
    </SidebarLayout>
  );
};

export default Dashboard;
