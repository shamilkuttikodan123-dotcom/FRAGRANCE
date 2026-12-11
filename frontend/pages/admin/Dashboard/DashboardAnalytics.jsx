
import { useState } from "react";
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
} from "recharts";

import "./DashboardAnalytics.css";

const STATUS_COLORS = {
    Pending: "#E5A000",
    Processing: "#4285F4",
    Shipped: "#9B59B6",
    Delivered: "#27AE60",
    Cancelled: "#E74C3C",
    Returned: "#F39C12",
};

const STATUS_FALLBACK_COLOR = "#777777";

const DashboardAnalytics = ({
    salesData = [],
    orderStatusData,
    period,
    startDate,
    endDate,
    onApplyFilter,
    loading,
}) => {

    const today = new Date().toISOString().split("T")[0];

    const [selectedPeriod, setSelectedPeriod] = useState(
        period || "monthly"
    );

    const [selectedDate, setSelectedDate] = useState(today);

    const [selectedMonth, setSelectedMonth] = useState(
        today.slice(0, 7)
    );

    const [selectedYear, setSelectedYear] = useState(
        String(new Date().getFullYear())
    );

    const [customStartDate, setCustomStartDate] = useState(today);
    const [customEndDate, setCustomEndDate] = useState(today);

    const [filterError, setFilterError] = useState("");


    // ---------------------------------------
    // APPLY DATE FILTER
    // ---------------------------------------

    const handleApplyFilter = () => {

        setFilterError("");

        let params = {
            period: selectedPeriod,
        };

        if (
            selectedPeriod === "daily" ||
            selectedPeriod === "weekly"
        ) {

            if (!selectedDate) {
                setFilterError("Please select a date.");
                return;
            }

            params.date = selectedDate;

        } else if (selectedPeriod === "monthly") {

            if (!selectedMonth) {
                setFilterError("Please select a month.");
                return;
            }

            params.month = selectedMonth;

        } else if (selectedPeriod === "yearly") {

            const year = Number(selectedYear);

            if (
                !Number.isInteger(year) ||
                year < 2000 ||
                year > 2100
            ) {
                setFilterError(
                    "Please enter a valid year between 2000 and 2100."
                );
                return;
            }

            params.year = selectedYear;

        } else if (selectedPeriod === "custom") {

            if (!customStartDate || !customEndDate) {
                setFilterError(
                    "Please select both start and end dates."
                );
                return;
            }

            if (customStartDate > customEndDate) {
                setFilterError(
                    "Start date cannot be after end date."
                );
                return;
            }

            const difference =
                (
                    new Date(customEndDate) -
                    new Date(customStartDate)
                ) / (1000 * 60 * 60 * 24);

            if (difference > 3660) {
                setFilterError(
                    "Selected date range is too large."
                );
                return;
            }

            params.start_date = customStartDate;
            params.end_date = customEndDate;
        }

        onApplyFilter(params);
    };


    // ---------------------------------------
    // FORMAT CURRENCY
    // ---------------------------------------

    const formatCurrency = (value) => {

        return `₹${Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };


    // ---------------------------------------
    // SALES LINE CHART DATA
    // ---------------------------------------

    const formattedSalesData = salesData.map((item) => ({
        ...item,
        sales: Number(item.sales) || 0,
    }));

    const maximumSales = Math.max(
        ...formattedSalesData.map((item) => item.sales),
        0
    );


    // ---------------------------------------
    // ORDER STATUS DONUT CHART DATA
    // ---------------------------------------

    const statuses = orderStatusData?.statuses || [];

    const donutData = statuses.map((item) => ({
        ...item,
        count: Number(item.count) || 0,
        color:
            STATUS_COLORS[item.status] ||
            STATUS_FALLBACK_COLOR,
    }));

    const totalOrderItems =
        orderStatusData?.total_order_items ??
        donutData.reduce(
            (total, item) => total + item.count,
            0
        );


    // ---------------------------------------
    // CUSTOM LINE CHART TOOLTIP
    // ---------------------------------------

    const SalesTooltip = ({
        active,
        payload,
        label,
    }) => {

        if (
            !active ||
            !payload ||
            payload.length === 0
        ) {
            return null;
        }

        return (
            <div className="analytics-chart-tooltip">

                <p className="analytics-tooltip-label">
                    {label}
                </p>

                <strong>
                    {formatCurrency(payload[0].value)}
                </strong>

            </div>
        );
    };


    // ---------------------------------------
    // CUSTOM DONUT CHART TOOLTIP
    // ---------------------------------------

    const StatusTooltip = ({
        active,
        payload,
    }) => {

        if (
            !active ||
            !payload ||
            payload.length === 0
        ) {
            return null;
        }

        const item = payload[0].payload;

        return (
            <div className="analytics-chart-tooltip">

                <p className="analytics-tooltip-label">
                    {item.status}
                </p>

                <strong>
                    {item.count} Items
                </strong>

            </div>
        );
    };


    // ---------------------------------------
    // RENDER
    // ---------------------------------------

    return (
        <section className="dashboard-section">

            <div className="dashboard-section-header">
                <h2>Analytics Overview</h2>
            </div>


            <div className="dashboard-analytics-grid">


                {/* ================================= */}
                {/* SALES OVERVIEW - LINE CHART */}
                {/* ================================= */}

                <div className="dashboard-chart-card sales-overview-card">

                    <div className="chart-card-header">

                        <div>

                            <h3>Sales Overview</h3>

                            {startDate && endDate && (
                                <p>
                                    {startDate} to {endDate}
                                </p>
                            )}

                        </div>

                    </div>


                    {/* DATE FILTER */}

                    <div className="dashboard-filter-controls">

                        <div className="dashboard-filter-group">

                            <label htmlFor="dashboard-period">
                                Period
                            </label>

                            <select
                                id="dashboard-period"
                                value={selectedPeriod}
                                onChange={(e) => {
                                    setSelectedPeriod(e.target.value);
                                    setFilterError("");
                                }}
                            >
                                <option value="daily">Daily</option>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                                <option value="custom">Custom</option>
                            </select>

                        </div>


                        {(
                            selectedPeriod === "daily" ||
                            selectedPeriod === "weekly"
                        ) && (

                            <div className="dashboard-filter-group">

                                <label htmlFor="dashboard-date">
                                    Select Date
                                </label>

                                <input
                                    id="dashboard-date"
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) =>
                                        setSelectedDate(e.target.value)
                                    }
                                />

                            </div>
                        )}


                        {selectedPeriod === "monthly" && (

                            <div className="dashboard-filter-group">

                                <label htmlFor="dashboard-month">
                                    Select Month
                                </label>

                                <input
                                    id="dashboard-month"
                                    type="month"
                                    value={selectedMonth}
                                    onChange={(e) =>
                                        setSelectedMonth(e.target.value)
                                    }
                                />

                            </div>
                        )}


                        {selectedPeriod === "yearly" && (

                            <div className="dashboard-filter-group">

                                <label htmlFor="dashboard-year">
                                    Select Year
                                </label>

                                <input
                                    id="dashboard-year"
                                    type="number"
                                    min="2000"
                                    max="2100"
                                    value={selectedYear}
                                    onChange={(e) =>
                                        setSelectedYear(e.target.value)
                                    }
                                />

                            </div>
                        )}


                        {selectedPeriod === "custom" && (

                            <>

                                <div className="dashboard-filter-group">

                                    <label htmlFor="custom-start-date">
                                        Start Date
                                    </label>

                                    <input
                                        id="custom-start-date"
                                        type="date"
                                        value={customStartDate}
                                        onChange={(e) =>
                                            setCustomStartDate(e.target.value)
                                        }
                                    />

                                </div>


                                <div className="dashboard-filter-group">

                                    <label htmlFor="custom-end-date">
                                        End Date
                                    </label>

                                    <input
                                        id="custom-end-date"
                                        type="date"
                                        value={customEndDate}
                                        onChange={(e) =>
                                            setCustomEndDate(e.target.value)
                                        }
                                    />

                                </div>

                            </>
                        )}


                        <button
                            type="button"
                            className="dashboard-filter-button"
                            onClick={handleApplyFilter}
                            disabled={loading}
                        >
                            {loading ? "Loading..." : "Apply Filter"}
                        </button>

                    </div>


                    {filterError && (
                        <p className="dashboard-filter-error">
                            {filterError}
                        </p>
                    )}


                    {/* LINE CHART */}

                    <div className="sales-chart-container">

                        {salesData.length === 0 ? (

                            <div className="chart-empty-state">
                                No sales data available for this period.
                            </div>

                        ) : (

                            <div className="sales-line-chart">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >

                                    <LineChart
                                        data={formattedSalesData}
                                        margin={{
                                            top: 20,
                                            right: 20,
                                            left: 15,
                                            bottom: 10,
                                        }}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#343434"
                                            vertical={false}
                                        />

                                        <XAxis
                                            dataKey="label"
                                            stroke="#999999"
                                            tick={{
                                                fill: "#b8b8b8",
                                                fontSize: 11,
                                            }}
                                            tickLine={false}
                                            axisLine={{
                                                stroke: "#454545",
                                            }}
                                            minTickGap={15}
                                        />

                                        <YAxis
                                            stroke="#999999"
                                            tick={{
                                                fill: "#b8b8b8",
                                                fontSize: 10,
                                            }}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(value) => {

                                                if (value >= 100000) {
                                                    return `₹${(
                                                        value / 100000
                                                    ).toFixed(1)}L`;
                                                }

                                                if (value >= 1000) {
                                                    return `₹${(
                                                        value / 1000
                                                    ).toFixed(1)}K`;
                                                }

                                                return `₹${value}`;
                                            }}
                                            domain={[0, "auto"]}
                                            width={65}
                                        />

                                        <Tooltip
                                            content={<SalesTooltip />}
                                            cursor={{
                                                stroke: "#D4AF37",
                                                strokeDasharray: "4 4",
                                            }}
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="sales"
                                            name="Sales"
                                            stroke="#D4AF37"
                                            strokeWidth={3}
                                            dot={{
                                                r: 3,
                                                fill: "#D4AF37",
                                                stroke: "#131314",
                                                strokeWidth: 2,
                                            }}
                                            activeDot={{
                                                r: 7,
                                                fill: "#F2CA50",
                                                stroke: "#ffffff",
                                                strokeWidth: 2,
                                            }}
                                            connectNulls
                                        />

                                    </LineChart>

                                </ResponsiveContainer>

                            </div>

                        )}

                    </div>

                </div>


                {/* ================================= */}
                {/* ORDER STATUS - DONUT CHART */}
                {/* ================================= */}

                <div className="dashboard-chart-card order-status-card">

                    <div className="chart-card-header">

                        <div>

                            <h3>Order Status Overview</h3>

                            <p>
                                Order item status distribution
                            </p>

                        </div>

                    </div>


                    {/* DONUT CHART */}

                    <div className="order-status-donut-container">

                        {donutData.length === 0 || totalOrderItems === 0 ? (

                            <div className="chart-empty-state">
                                No order status data available.
                            </div>

                        ) : (

                            <div className="order-status-donut">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >

                                    <PieChart>

                                        <Pie
                                            data={donutData.filter(
                                                (item) => item.count > 0
                                            )}
                                            dataKey="count"
                                            nameKey="status"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius="62%"
                                            outerRadius="85%"
                                            paddingAngle={2}
                                            stroke="none"
                                        >

                                            {donutData
                                                .filter(
                                                    (item) => item.count > 0
                                                )
                                                .map((item) => (

                                                    <Cell
                                                        key={item.status}
                                                        fill={item.color}
                                                    />

                                                ))}

                                        </Pie>

                                        <Tooltip
                                            content={<StatusTooltip />}
                                        />

                                    </PieChart>

                                </ResponsiveContainer>


                                <div className="order-status-donut-center">

                                    <strong>
                                        {totalOrderItems}
                                    </strong>

                                    <span>Items</span>

                                </div>

                            </div>

                        )}

                    </div>


                    {/* STATUS LEGEND */}

                    <div className="order-status-legend">

                        {statuses.map((item) => (

                            <div
                                className="order-status-legend-item"
                                key={item.status}
                            >

                                <div className="order-status-legend-label">

                                    <span
                                        className="order-status-dot"
                                        style={{
                                            backgroundColor:
                                                STATUS_COLORS[item.status] ||
                                                STATUS_FALLBACK_COLOR,
                                        }}
                                    />

                                    <span>
                                        {item.status}
                                    </span>

                                </div>

                                <strong>
                                    {item.count}
                                </strong>

                            </div>

                        ))}

                    </div>

                </div>

            </div>

        </section>
    );
};

export default DashboardAnalytics;
