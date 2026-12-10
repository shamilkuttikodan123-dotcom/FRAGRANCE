
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { fetchAdminSalesReport } from "../../../features/adminfeatures/adminDashboardSlice";

import {
    downloadSalesReportPDF,
    downloadSalesReportExcel,
} from "./SalesReportExport";

import "./SalesReport.css";


// ========================================
// DATE HELPERS
// ========================================

const getToday = () => {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

};


const getCurrentMonth = () => getToday().slice(0, 7);


const getCurrentYear = () => new Date().getFullYear().toString();


// ========================================
// FORMAT HELPERS
// ========================================

const formatCurrency = (value) => {

    return `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

};


const formatDate = (value) => {

    if (!value) return "-";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

};


const formatLabel = (value) => {

    if (!value) return "-";

    return String(value)
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());

};


// ========================================
// COMPONENT
// ========================================

function SalesReport() {

    const dispatch = useDispatch();


    // ====================================
    // REDUX STATE
    // ====================================

    const {
        salesReport,
        salesReportLoading,
        salesReportError,
    } = useSelector((state) => state.dashboard);


    // ====================================
    // FILTER STATES
    // ====================================

    const [period, setPeriod] = useState("daily");

    const [selectedDate, setSelectedDate] = useState(
        getToday()
    );

    const [selectedMonth, setSelectedMonth] = useState(
        getCurrentMonth()
    );

    const [selectedYear, setSelectedYear] = useState(
        getCurrentYear()
    );

    const [startDate, setStartDate] = useState(
        getToday()
    );

    const [endDate, setEndDate] = useState(
        getToday()
    );


    // ====================================
    // PAGINATION STATE
    // ====================================

    const [currentPage, setCurrentPage] = useState(1);


    // ====================================
    // LOCAL STATES
    // ====================================

    const [filterError, setFilterError] = useState("");

    const [exportLoading, setExportLoading] = useState(false);

    const [exportError, setExportError] = useState("");


    // ====================================
    // BUILD FILTER PARAMETERS
    // ====================================

    const getFilterParams = (page = 1) => {

        const params = {
            period,
            page,
        };

        if (period === "daily" || period === "weekly") {

            params.date = selectedDate;

        } else if (period === "monthly") {

            params.month = selectedMonth;

        } else if (period === "yearly") {

            params.year = selectedYear;

        } else if (period === "custom") {

            params.start_date = startDate;

            params.end_date = endDate;

        }

        return params;

    };


    // ====================================
    // INITIAL REPORT FETCH
    // ====================================

    useEffect(() => {

        dispatch(
            fetchAdminSalesReport({
                period: "daily",
                date: getToday(),
                page: 1,
            })
        );

    }, [dispatch]);


    // ====================================
    // PERIOD CHANGE
    // ====================================

    const handlePeriodChange = (newPeriod) => {

        setPeriod(newPeriod);

        setCurrentPage(1);

        setFilterError("");

        setExportError("");

    };


    // ====================================
    // FILTER VALIDATION
    // ====================================

    const validateFilters = () => {

        if (
            (period === "daily" || period === "weekly") &&
            !selectedDate
        ) {

            setFilterError("Please select a date.");

            return false;

        }

        if (period === "monthly" && !selectedMonth) {

            setFilterError("Please select a month.");

            return false;

        }

        if (period === "yearly") {

            const year = Number(selectedYear);

            if (
                !selectedYear ||
                !Number.isInteger(year) ||
                year < 2000 ||
                year > 2100
            ) {

                setFilterError("Please enter a valid year between 2000 and 2100.");

                return false;

            }

        }

        if (period === "custom") {

            if (!startDate || !endDate) {

                setFilterError(
                    "Please select both start date and end date."
                );

                return false;

            }

            if (startDate > endDate) {

                setFilterError(
                    "Start date cannot be after end date."
                );

                return false;

            }

            const start = new Date(`${startDate}T00:00:00`);

            const end = new Date(`${endDate}T00:00:00`);

            const difference = Math.floor(
                (end - start) / (1000 * 60 * 60 * 24)
            );

            if (difference > 3660) {

                setFilterError(
                    "Selected date range cannot exceed 3660 days."
                );

                return false;

            }

        }

        setFilterError("");

        return true;

    };


    // ====================================
    // APPLY FILTER
    // ====================================

    const handleApplyFilter = async () => {

        if (!validateFilters()) return;

        setCurrentPage(1);

        setExportError("");

        try {

            await dispatch(
                fetchAdminSalesReport(
                    getFilterParams(1)
                )
            ).unwrap();

        } catch {

            // Redux handles the API error.

        }

    };


    // ====================================
    // PAGINATION
    // ====================================

    const handlePageChange = async (page) => {

        const totalPages = salesReport?.pagination?.total_pages || 0;

        if (
            !page ||
            page < 1 ||
            page > totalPages ||
            page === currentPage ||
            salesReportLoading
        ) {
            return;
        }

        try {

            await dispatch(
                fetchAdminSalesReport(
                    getFilterParams(page)
                )
            ).unwrap();

            setCurrentPage(page);

        } catch {

            // Keep the current page if the request fails.

        }

    };


    // ====================================
    // FETCH ALL ITEMS FOR EXPORT
    //
    // Backend page_size = 5.
    // Fetch every page for complete export.
    // ====================================

    const fetchAllReportItems = async () => {

        const firstPage = await dispatch(
            fetchAdminSalesReport(
                getFilterParams(1)
            )
        ).unwrap();

        const allItems = [
            ...(firstPage.items || [])
        ];

        const totalPages = firstPage.pagination?.total_pages || 1;

        for (let page = 2; page <= totalPages; page++) {

            const response = await dispatch(
                fetchAdminSalesReport(
                    getFilterParams(page)
                )
            ).unwrap();

            allItems.push(
                ...(response.items || [])
            );

        }

        return {
            ...firstPage,
            items: allItems,
        };

    };


    // ====================================
    // PDF EXPORT
    // ====================================

    const handlePDFExport = async () => {

        try {

            setExportLoading(true);

            setExportError("");

            const completeReport = await fetchAllReportItems();

            downloadSalesReportPDF(completeReport);

        } catch (error) {

            setExportError(
                typeof error === "string"
                    ? error
                    : "Unable to export PDF report."
            );

        } finally {

            setExportLoading(false);

        }

    };


    // ====================================
    // EXCEL EXPORT
    // ====================================

    const handleExcelExport = async () => {

        try {

            setExportLoading(true);

            setExportError("");

            const completeReport = await fetchAllReportItems();

            downloadSalesReportExcel(completeReport);

        } catch (error) {

            setExportError(
                typeof error === "string"
                    ? error
                    : "Unable to export Excel report."
            );

        } finally {

            setExportLoading(false);

        }

    };


    // ====================================
    // SUMMARY DATA
    // ====================================

    const summary = salesReport?.summary || {};

    const summaryCards = [

        {
            title: "Total Orders",
            value: summary.total_orders ?? 0,
            type: "number",
            className: "sales",
        },

        {
            title: "Pending Order Items",
            value: summary.pending_order_items ?? 0,
            type: "number",
            className: "pending",
        },

        {
            title: "Delivered Order Items",
            value: summary.completed_order_items ?? 0,
            type: "number",
            className: "delivered",
        },

        {
            title: "Gross Amount",
            value: summary.gross_amount ?? 0,
            type: "currency",
            className: "gross",
        },

        {
            title: "Coupon Discount",
            value: summary.coupon_discount ?? 0,
            type: "currency",
            className: "coupon-discount",
        },

        {
            title: "Product Discount",
            value: summary.product_discount ?? 0,
            type: "currency",
            className: "product-discount",
        },

        {
            title: "Total Discount",
            value: summary.total_discount ?? 0,
            type: "currency",
            className: "total-discount",
        },

        {
            title: "Net Sales",
            value: summary.net_sales ?? 0,
            type: "currency",
            className: "net-sales",
        },

    ];


    // ====================================
    // PAGINATION DATA
    // ====================================

    const pagination = salesReport?.pagination || {};

    const totalPages = pagination.total_pages || 0;

    const pageNumbers = Array.from(
        { length: totalPages },
        (_, index) => index + 1
    );


    // ====================================
    // TABLE DATA
    // ====================================

    const items = salesReport?.items || [];


    // ====================================
    // RENDER
    // ====================================

    return (

        <div className="sales-report-page">


            {/* =================================
                PAGE HEADER
            ================================= */}

            <div className="sales-report-header">

                <div>

                    <h1>Sales Report</h1>

                    <p>
                        View and analyze your store sales performance.
                    </p>

                </div>


                <div className="sales-report-export-actions">

                    <button
                        type="button"
                        className="sales-export-btn pdf-btn"
                        onClick={handlePDFExport}
                        disabled={
                            exportLoading ||
                            salesReportLoading ||
                            !salesReport
                        }
                    >

                        {exportLoading
                            ? "Preparing..."
                            : "Export PDF"}

                    </button>


                    <button
                        type="button"
                        className="sales-export-btn excel-btn"
                        onClick={handleExcelExport}
                        disabled={
                            exportLoading ||
                            salesReportLoading ||
                            !salesReport
                        }
                    >

                        {exportLoading
                            ? "Preparing..."
                            : "Export Excel"}

                    </button>

                </div>

            </div>



            {/* =================================
                FILTER BAR
            ================================= */}

            <section className="sales-filter-section">


                <div className="sales-filter-tabs">

                    {[
                        { label: "Daily", value: "daily" },
                        { label: "Weekly", value: "weekly" },
                        { label: "Monthly", value: "monthly" },
                        { label: "Yearly", value: "yearly" },
                        { label: "Custom", value: "custom" },
                    ].map((filter) => (

                        <button
                            type="button"
                            key={filter.value}
                            className={
                                period === filter.value
                                    ? "sales-filter-tab active"
                                    : "sales-filter-tab"
                            }
                            onClick={() => handlePeriodChange(filter.value)}
                        >

                            {filter.label}

                        </button>

                    ))}

                </div>



                {/* FILTER INPUTS */}

                <div className="sales-filter-controls">


                    {(period === "daily" || period === "weekly") && (

                        <div className="sales-filter-field">

                            <label>

                                {period === "daily"
                                    ? "Select Date"
                                    : "Select a Date in the Week"}

                            </label>


                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(event) => {
                                    setSelectedDate(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />

                        </div>

                    )}



                    {period === "monthly" && (

                        <div className="sales-filter-field">

                            <label>Select Month</label>


                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={(event) => {
                                    setSelectedMonth(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />

                        </div>

                    )}



                    {period === "yearly" && (

                        <div className="sales-filter-field">

                            <label>Select Year</label>


                            <input
                                type="number"
                                min="2000"
                                max="2100"
                                value={selectedYear}
                                onChange={(event) => {
                                    setSelectedYear(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />

                        </div>

                    )}



                    {period === "custom" && (

                        <>

                            <div className="sales-filter-field">

                                <label>Start Date</label>


                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(event) => {
                                        setStartDate(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                />

                            </div>



                            <div className="sales-filter-field">

                                <label>End Date</label>


                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(event) => {
                                        setEndDate(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                />

                            </div>

                        </>

                    )}



                    <button
                        type="button"
                        className="sales-apply-btn"
                        onClick={handleApplyFilter}
                        disabled={salesReportLoading}
                    >

                        {salesReportLoading
                            ? "Loading..."
                            : "Apply Filter"}

                    </button>

                </div>



                {filterError && (

                    <p className="sales-error-message">
                        {filterError}
                    </p>

                )}

            </section>



            {/* =================================
                API ERROR
            ================================= */}

            {salesReportError && (

                <div className="sales-error-message sales-api-error">
                    {salesReportError}
                </div>

            )}



            {/* =================================
                EXPORT ERROR
            ================================= */}

            {exportError && (

                <div className="sales-error-message sales-api-error">
                    {exportError}
                </div>

            )}



            {/* =================================
                SALES OVERVIEW
            ================================= */}

            <section className="sales-summary-section">


                <div className="sales-section-heading">

                    <div>

                        <h2>Sales Overview</h2>

                        <p>
                            Summary for the selected date range
                        </p>

                    </div>


                    {salesReport && (

                        <span className="sales-report-date-range">

                            {formatDate(salesReport.start_date)}

                            {" — "}

                            {formatDate(salesReport.end_date)}

                        </span>

                    )}

                </div>



                <div className="sales-summary-grid">

                    {summaryCards.map((card) => (

                        <div
                            className={`sales-summary-card ${card.className}`}
                            key={card.title}
                        >

                            <p>
                                {card.title}
                            </p>


                            <h3>

                                {card.type === "currency"
                                    ? formatCurrency(card.value)
                                    : Number(card.value).toLocaleString("en-IN")}

                            </h3>

                        </div>

                    ))}

                </div>

            </section>



            {/* =================================
                DELIVERED ORDER ITEMS
            ================================= */}

            <section className="sales-details-section">


                <div className="sales-section-heading">

                    <div>

                        <h2>Delivered Order Items</h2>

                        <p>
                            Delivered products within the selected period
                        </p>

                    </div>


                    {salesReport && (

                        <span className="sales-record-count">

                            {pagination.count || 0} Records

                        </span>

                    )}

                </div>



                {/* TABLE */}

                <div className="sales-table-wrapper">

                    <table className="sales-details-table">


                        <thead>

                            <tr>

                                <th>Order Number</th>

                                <th>Customer Email</th>

                                <th>Payment Method</th>

                                <th>Delivery Date</th>

                                <th>Product</th>

                                <th>Size</th>

                                <th>Quantity</th>

                                <th>Gross Amount</th>

                                <th>Product Discount</th>

                                <th>Coupon Discount</th>

                                <th>Total Discount</th>

                                <th>Net Sales</th>

                            </tr>

                        </thead>



                        <tbody>


                            {/* INITIAL LOADING */}

                            {salesReportLoading && !salesReport && (

                                <tr>

                                    <td
                                        colSpan="12"
                                        className="sales-table-message"
                                    >

                                        Loading sales report...

                                    </td>

                                </tr>

                            )}



                            {/* EMPTY STATE */}

                            {!salesReportLoading && salesReport && items.length === 0 && (

                                <tr>

                                    <td
                                        colSpan="12"
                                        className="sales-table-message"
                                    >

                                        No delivered order items found for this period.

                                    </td>

                                </tr>

                            )}



                            {/* DELIVERED ITEMS */}

                            {items.map((item, index) => (

                                <tr
                                    key={`${item.order_number}-${item.product_name}-${index}`}
                                >

                                    <td className="sales-order-number">

                                        {item.order_number || "-"}

                                    </td>


                                    <td>

                                        {item.customer_email || "-"}

                                    </td>


                                    <td>

                                        {formatLabel(item.payment_method)}

                                    </td>


                                    <td>

                                        {formatDate(item.delivered_date)}

                                    </td>


                                    <td className="sales-product-name">

                                        {item.product_name || "-"}

                                    </td>


                                    <td>

                                        {item.size || "-"}

                                    </td>


                                    <td>

                                        {item.quantity ?? 0}

                                    </td>


                                    <td>

                                        {formatCurrency(item.gross_amount)}

                                    </td>


                                    <td>

                                        {formatCurrency(item.product_discount)}

                                    </td>


                                    <td>

                                        {formatCurrency(item.coupon_discount)}

                                    </td>


                                    <td>

                                        {formatCurrency(item.total_discount)}

                                    </td>


                                    <td className="sales-net-amount">

                                        {formatCurrency(item.net_sales)}

                                    </td>

                                </tr>

                            ))}


                        </tbody>

                    </table>

                </div>



                {/* =================================
                    PAGINATION
                ================================= */}

               

                    {pagination.count > 0 && (

                        <div className="sales-pagination">


                            <div className="sales-pagination-buttons">

                                <button
                                    type="button"
                                    disabled={
                                        !pagination.previous ||
                                        salesReportLoading
                                    }
                                    onClick={() => handlePageChange(pagination.previous)}
                                >
                                    Previous
                                </button>

                                <span className="sales-page-info">
                                    Page {pagination.current_page} of {pagination.total_pages}
                                </span>
                                <button
                                    type="button"
                                    disabled={
                                        !pagination.next ||
                                        salesReportLoading
                                    }
                                    onClick={() => handlePageChange(pagination.next)}
                                >
                                    Next
                                </button>

                            </div>

                        </div>

                    )}

            </section>

        </div>

    );

}

export default SalesReport;
