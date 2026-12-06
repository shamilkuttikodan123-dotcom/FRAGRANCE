
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchAdminReturns,
    clearReturnError,
} from "../../../features/adminfeatures/adminReturnSlice";
import "./Returns.css";
import Loading from "../../../components/Home page/Loading";

const Returns = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();


    // =========================================
    // REDUX STATE
    // =========================================

    const {
        returns,
        count,
        next,
        previous,
        listLoading,
        error,
        stats,
    } = useSelector(
        (state) => state.adminReturns
    );


    // =========================================
    // LOCAL STATE
    // =========================================

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [returnStatus, setReturnStatus] = useState("");

    const [sortBy, setSortBy] = useState("-requested_at");

    const [page, setPage] = useState(1);

    const [pageSize] = useState(5);


    // =========================================
    // SEARCH DEBOUNCE
    // =========================================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(search.trim());

        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


    // =========================================
    // FETCH RETURNS
    // =========================================

    useEffect(() => {

        dispatch(
            fetchAdminReturns({
                page,
                page_size: pageSize,
                search: debouncedSearch,
                return_status: returnStatus,
                sort_by: sortBy,
            })
        );

    }, [
        dispatch,
        page,
        pageSize,
        debouncedSearch,
        returnStatus,
        sortBy,
    ]);


    // =========================================
    // CLEAR ERROR ON UNMOUNT
    // =========================================

    useEffect(() => {

        return () => {

            dispatch(clearReturnError());

        };

    }, [dispatch]);


    // =========================================
    // PAGINATION
    // =========================================

    const totalPages = Math.ceil(
        count / pageSize
    );


    const handlePrevious = () => {

        if (previous && page > 1) {

            setPage((prev) => prev - 1);

        }

    };


    const handleNext = () => {

        if (next && page < totalPages) {

            setPage((prev) => prev + 1);

        }

    };


    // =========================================
    // SEARCH HANDLER
    // =========================================

    const handleSearch = (e) => {

        setSearch(e.target.value);

        setPage(1);

    };


    // =========================================
    // STATUS FILTER HANDLER
    // =========================================

    const handleStatusFilter = (e) => {

        setReturnStatus(e.target.value);

        setPage(1);

    };


    // =========================================
    // SORT HANDLER
    // =========================================

    const handleSort = (e) => {

        setSortBy(e.target.value);

        setPage(1);

    };


    // =========================================
    // CLEAR ALL FILTERS
    // =========================================

    const handleClear = () => {

        setSearch("");

        setDebouncedSearch("");

        setReturnStatus("");

        setSortBy("-requested_at");

        setPage(1);

    };


    // =========================================
    // VIEW RETURN DETAILS
    // =========================================

    const handleViewDetails = (returnId) => {

        navigate(`/admin/returns/${returnId}`);

    };


    // =========================================
    // DATE FORMAT
    // =========================================

    const formatDate = (date) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }
        );

    };


    // =========================================
    // STATUS CLASS
    // =========================================

    const getStatusClass = (status) => {

        switch (status) {

            case "Requested":
                return "return-status-requested";

            case "Approved":
                return "return-status-approved";

            case "Rejected":
                return "return-status-rejected";

            case "Completed":
                return "return-status-completed";

            default:
                return "";

        }

    };


    // =========================================
    // DISPLAY RANGE
    // =========================================

    const startItem = count === 0
        ? 0
        : (page - 1) * pageSize + 1;

    const endItem = Math.min(
        page * pageSize,
        count
    );


    // =========================================
    // RENDER
    // =========================================

    return (

        <div className="admin-returns-page">


            {/* =================================
                PAGE HEADER
            ================================= */}

            <div className="returns-page-header">

                <div>

                    <h2>Return Management</h2>

                    <p>
                        Manage and track customer return requests.
                    </p>

                </div>

            </div>


            {/* =================================
                stats
            ================================= */}

            <div className="returns-summary">

                <div className="returns-summary-card">
                    <span>Total Return Requests</span>
                    <strong>{stats.total_returns}</strong>
                </div>

                <div className="returns-summary-card">
                    <span>Requested</span>
                    <strong>{stats.requested}</strong>
                </div>

                <div className="returns-summary-card">
                    <span>Approved</span>
                    <strong>{stats.approved}</strong>
                </div>

                <div className="returns-summary-card">
                    <span>Rejected</span>
                    <strong>{stats.rejected}</strong>
                </div>


            </div>


            {/* =================================
                SEARCH AND FILTER
            ================================= */}

            <div className="returns-toolbar">


                {/* SEARCH */}

                <div className="returns-search">

                    <input
                        type="text"
                        placeholder="Search order, customer or product..."
                        value={search}
                        onChange={handleSearch}
                    />

                </div>


                {/* STATUS FILTER */}

                <div className="returns-filter">

                    <select
                        value={returnStatus}
                        onChange={handleStatusFilter}
                    >

                        <option value="">
                            All Return Status
                        </option>

                        <option value="Requested">
                            Requested
                        </option>

                        <option value="Approved">
                            Approved
                        </option>

                        <option value="Rejected">
                            Rejected
                        </option>

                    </select>

                </div>


                {/* SORT */}

                <div className="returns-sort">

                    <select
                        value={sortBy}
                        onChange={handleSort}
                    >

                        <option value="-requested_at">
                            Latest First
                        </option>

                        <option value="requested_at">
                            Oldest First
                        </option>
                    </select>

                </div>


                {/* CLEAR */}

                <button
                    type="button"
                    className="returns-clear-btn"
                    onClick={handleClear}
                >
                    Clear
                </button>

            </div>


            {/* =================================
                ERROR MESSAGE
            ================================= */}

            {error && (

                <div className="returns-error">

                    {error}

                </div>

            )}


            {/* =================================
                RETURNS TABLE
            ================================= */}

            <div className="returns-table-container">

                <table className="returns-table">


                    {/* TABLE HEADER */}

                    <thead>

                        <tr>

                            <th>Return ID</th>

                            <th>Order Number</th>

                            <th>Customer</th>

                            <th>Product</th>

                            <th>Quantity</th>

                            <th>Reason</th>

                            <th>Requested Date</th>

                            <th>Status</th>

                            <th>Action</th>

                        </tr>

                    </thead>


                    {/* TABLE BODY */}

                    <tbody>


                        {/* LOADING */}

                        {listLoading && (

                            <Loading/>

                        )}


                        {/* EMPTY STATE */}

                        {!listLoading && returns.length === 0 && (

                            <tr>

                                <td
                                    colSpan="9"
                                    className="returns-empty"
                                >

                                    No return requests found.

                                </td>

                            </tr>

                        )}


                        {/* RETURN ITEMS */}

                        {!listLoading && returns.map((item) => (

                            <tr key={item.id}>


                                {/* RETURN ID */}

                                <td>
                                    #{item.id}
                                </td>


                                {/* ORDER NUMBER */}

                                <td className="returns-order-number">

                                    {item.order_number || "N/A"}

                                </td>


                                {/* CUSTOMER */}

                                <td>

                                    <div className="returns-customer">

                                        <strong>
                                            {item.user?.full_name || "N/A"}
                                        </strong>

                                        <span>
                                            {item.user?.email || "N/A"}
                                        </span>

                                    </div>

                                </td>


                                {/* PRODUCT */}

                                <td>

                                    <div className="returns-product">

                                        {item.order_item?.product_image ? (

                                            <img
                                                src={item.order_item.product_image}
                                                alt={item.order_item.product_name}
                                            />

                                        ) : (

                                            <div className="returns-no-image">
                                                No Image
                                            </div>

                                        )}

                                        <div>

                                            <strong>
                                                {item.order_item?.product_name || "N/A"}
                                            </strong>

                                            <span>
                                                {item.order_item?.product_size_value
                                                    ? `${item.order_item.product_size_value} ml`
                                                    : ""}
                                            </span>

                                        </div>

                                    </div>

                                </td>


                                {/* QUANTITY */}

                                <td>
                                    {item.quantity}
                                </td>


                                {/* REASON */}

                                <td className="returns-reason">

                                    {item.reason || "N/A"}

                                </td>


                                {/* REQUESTED DATE */}

                                <td>

                                    {formatDate(item.requested_at)}

                                </td>


                                {/* STATUS */}

                                <td>

                                    <span
                                        className={`returns-status-badge ${getStatusClass(item.return_status)}`}
                                    >

                                        {item.return_status}

                                    </span>

                                </td>


                                {/* ACTION */}

                                <td>

                                    <button
                                        type="button"
                                        className="returns-view-btn"
                                        onClick={() => handleViewDetails(item.id)}
                                    >

                                        View Details

                                    </button>

                                </td>


                            </tr>

                        ))}


                    </tbody>

                </table>

            </div>


            {/* =================================
                PAGINATION
            ================================= */}

            <div className="returns-pagination">


                {/* PAGINATION INFO */}

                <div className="returns-pagination-info">

                    Showing {startItem} - {endItem} of {count} requests

                </div>


                {/* PAGINATION BUTTONS */}

                <div className="returns-pagination-buttons">

                    <button
                        type="button"
                        onClick={handlePrevious}
                        disabled={!previous || listLoading}
                    >

                        Previous

                    </button>


                    <span>

                        Page {totalPages > 0 ? page : 0} of {totalPages}

                    </span>


                    <button
                        type="button"
                        onClick={handleNext}
                        disabled={!next || listLoading}
                    >

                        Next

                    </button>

                </div>

            </div>


        </div>

    );

};


export default Returns;
