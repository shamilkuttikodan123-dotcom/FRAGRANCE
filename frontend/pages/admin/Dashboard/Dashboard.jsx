// Dashboard.jsx

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { fetchAdminDashboard } from "../../../features/adminfeatures/adminDashboardSlice";
import SalesSummary from "./SalesSummary";
import CustomerSummary from "./CustomerSummary";
import DashboardAnalytics from "./DashboardAnalytics";
import BestSellingOverview from "./BestSellingOverview";
import './Dashboard.css'
const Dashboard = () => {
    const dispatch = useDispatch();

    const {
        dashboardData,
        dashboardLoading,
        dashboardError,
    } = useSelector((state) => state.dashboard);

    const [filters, setFilters] = useState({
        period: "monthly",
    });

    // Initial dashboard API call
    useEffect(() => {
        dispatch(fetchAdminDashboard({ period: "monthly" }));
    }, [dispatch]);

    console.log("Best Selling Products:", dashboardData?.best_selling_products);
console.log("Best Selling Categories:", dashboardData?.best_selling_categories);

    // Called when user applies a date filter
    const handleFilterChange = (newFilters) => {
        setFilters(newFilters);
        dispatch(fetchAdminDashboard(newFilters));
    };

    return (
        <div className="admin-dashboard">

            <div className="dashboard-header">
                <div>
                    <h1>Dashboard</h1>
                    <p>Overview of your store performance</p>
                </div>
            </div>

            {dashboardError && (
                <div className="dashboard-error">
                    {dashboardError}
                </div>
            )}

            {dashboardLoading && !dashboardData ? (
                <div className="dashboard-loading">
                    Loading dashboard...
                </div>
            ) : (
                <>
                    {/* FIRST ROW - SALES SUMMARY */}
                    <SalesSummary
                        data={dashboardData?.sales_summary}
                        loading={dashboardLoading}
                    />

                    {/* SECOND ROW - CUSTOMER SUMMARY */}
                    <CustomerSummary
                        data={dashboardData?.customer_summary}
                    />

                    {/* THIRD ROW - SALES CHART + ORDER STATUS */}
                    <DashboardAnalytics
                        salesData={dashboardData?.sales_overview || []}
                        orderStatusData={
                            dashboardData?.order_status_overview
                        }
                        period={filters.period}
                        startDate={dashboardData?.start_date}
                        endDate={dashboardData?.end_date}
                        onApplyFilter={handleFilterChange}
                        loading={dashboardLoading}
                    />

                    {/* FOURTH ROW - BEST SELLING */}
                    <BestSellingOverview
                        products={
                            dashboardData?.best_selling_products || []
                        }
                        categories={
                            dashboardData?.best_selling_categories || []
                        }
                    />
                </>
            )}

        </div>
    );
};

export default Dashboard;