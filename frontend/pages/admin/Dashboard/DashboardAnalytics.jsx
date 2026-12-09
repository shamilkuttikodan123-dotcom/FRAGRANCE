// components/DashboardAnalytics.jsx

import { useState } from "react";
import './DashboardAnalytics.css'
const STATUS_COLORS = {
    Pending: "#E5A000",
    Processing: "#4285F4",
    Shipped: "#9B59B6",
    Delivered: "#27AE60",
    Cancelled: "#E74C3C",
    Returned: "#F39C12",
};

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
                setFilterError("Please enter a valid year between 2000 and 2100.");
                return;
            }

            params.year = selectedYear;

        } else if (selectedPeriod === "custom") {

            if (!customStartDate || !customEndDate) {
                setFilterError("Please select both start and end dates.");
                return;
            }

            if (customStartDate > customEndDate) {
                setFilterError("Start date cannot be after end date.");
                return;
            }

            const difference =
                (
                    new Date(customEndDate) -
                    new Date(customStartDate)
                ) / (1000 * 60 * 60 * 24);

            if (difference > 3660) {
                setFilterError("Selected date range is too large.");
                return;
            }

            params.start_date = customStartDate;
            params.end_date = customEndDate;
        }

        onApplyFilter(params);
    };


    // ---------------------------------------
    // SALES CHART DATA
    // ---------------------------------------

    const maximumSales = Math.max(
        ...salesData.map((item) => Number(item.sales) || 0),
        0
    );

    const chartHeight = 220;

    const getBarHeight = (sales) => {

        const amount = Number(sales) || 0;

        if (maximumSales === 0) {
            return 0;
        }

        return Math.max(
            (amount / maximumSales) * chartHeight,
            amount > 0 ? 4 : 0
        );
    };


    // ---------------------------------------
    // ORDER STATUS DATA
    // ---------------------------------------

    const statuses = orderStatusData?.statuses || [];

    const totalOrderItems =
        orderStatusData?.total_order_items ??
        statuses.reduce(
            (total, item) => total + Number(item.count || 0),
            0
        );

    const radius = 43;
    const circumference = 2 * Math.PI * radius;

    let accumulatedLength = 0;

    const donutSegments = statuses.map((item) => {

        const count = Number(item.count) || 0;

        const segmentLength =
            totalOrderItems > 0
                ? (count / totalOrderItems) * circumference
                : 0;

        const segment = {
            ...item,
            count,
            color: STATUS_COLORS[item.status] || "#777777",
            dashArray: `${segmentLength} ${circumference - segmentLength}`,
            dashOffset: -accumulatedLength,
        };

        accumulatedLength += segmentLength;

        return segment;
    });


    // ---------------------------------------
    // FORMAT CURRENCY
    // ---------------------------------------

    const formatCurrency = (value) => {

        return `₹${Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };


    return (
        <section className="dashboard-section">

            <div className="dashboard-section-header">
                <h2>Analytics Overview</h2>
            </div>

            <div className="dashboard-analytics-grid">

                {/* ================================= */}
                {/* SALES OVERVIEW */}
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


                    {/* BAR CHART */}

                    <div className="sales-chart-container">

                        {salesData.length === 0 ? (

                            <div className="chart-empty-state">
                                No sales data available for this period.
                            </div>

                        ) : (

                            <div className="sales-chart-scroll">

                                <div className="sales-chart">

                                    <div className="sales-chart-y-axis">
                                        <span>
                                            {formatCurrency(maximumSales)}
                                        </span>
                                        <span>
                                            {formatCurrency(maximumSales / 2)}
                                        </span>
                                        <span>₹0</span>
                                    </div>


                                    <div className="sales-chart-bars">

                                        {salesData.map((item, index) => {

                                            const barHeight = getBarHeight(
                                                item.sales
                                            );

                                            return (
                                                <div
                                                    className="sales-chart-bar-item"
                                                    key={`${item.label}-${index}`}
                                                >

                                                    <div className="sales-chart-bar-area">

                                                        <span className="sales-chart-tooltip">
                                                            {formatCurrency(item.sales)}
                                                        </span>

                                                        <div
                                                            className="sales-chart-bar"
                                                            style={{
                                                                height: `${barHeight}px`,
                                                            }}
                                                        />

                                                    </div>

                                                    <span className="sales-chart-label">
                                                        {item.label}
                                                    </span>

                                                </div>
                                            );
                                        })}

                                    </div>

                                </div>

                            </div>
                        )}

                    </div>

                </div>


                {/* ================================= */}
                {/* ORDER STATUS DONUT */}
                {/* ================================= */}

                <div className="dashboard-chart-card order-status-card">

                    <div className="chart-card-header">
                        <div>
                            <h3>Order Status Overview</h3>
                            <p>Order item status distribution</p>
                        </div>
                    </div>


                    <div className="order-status-donut-container">

                        <div className="order-status-donut">

                            <svg
                                viewBox="0 0 120 120"
                                className="order-status-donut-svg"
                                role="img"
                                aria-label="Order item status distribution"
                            >

                                <circle
                                    cx="60"
                                    cy="60"
                                    r={radius}
                                    fill="none"
                                    stroke="#343434"
                                    strokeWidth="13"
                                />

                                {donutSegments.map((segment, index) => (

                                    segment.count > 0 && (

                                        <circle
                                            key={segment.status}
                                            cx="60"
                                            cy="60"
                                            r={radius}
                                            fill="none"
                                            stroke={segment.color}
                                            strokeWidth="13"
                                            strokeDasharray={segment.dashArray}
                                            strokeDashoffset={segment.dashOffset}
                                            transform="rotate(-90 60 60)"
                                            strokeLinecap="butt"
                                        />
                                    )
                                ))}

                            </svg>

                            <div className="order-status-donut-center">
                                <strong>
                                    {totalOrderItems}
                                </strong>
                                <span>Items</span>
                            </div>

                        </div>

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
                                                "#777777",
                                        }}
                                    />

                                    <span>{item.status}</span>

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