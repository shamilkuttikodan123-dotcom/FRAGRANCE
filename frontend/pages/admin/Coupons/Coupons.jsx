
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createPortal } from "react-dom";
import {
    fetchAdminCoupons,
    createAdminCoupon,
    updateAdminCoupon,
    clearCouponError,
    clearSelectedCoupon
} from "../../../features/adminfeatures/couponSlice";

import CouponForm from "./CouponForm";
import CouponDetail from "./CouponDetail";
import CouponStatusModal from "./CouponStatusModal";
import {
    Plus,
    Search,
    Percent
} from "lucide-react";
import "./Coupons.css";

const PAGE_SIZE = 5;

const Coupons = () => {
    const dispatch = useDispatch();

    // REDUX STATE
    const {
        coupons,
        count,
        next,
        previous,
        stats,
        loading,
        createLoading,
        updateLoading,
        error
    } = useSelector((state) => state.adminCoupons);

    // LIST FILTER STATES
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [expiryFilter, setExpiryFilter] = useState("all");
    const [usageFilter, setUsageFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);

    // FORM STATES
    const [showForm, setShowForm] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState(null);
    const [formError, setFormError] = useState("");

    // DETAIL STATES
    const [showDetails, setShowDetails] = useState(false);
    const [selectedCouponId, setSelectedCouponId] = useState(null);

    // STATUS MODAL STATES
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [statusCoupon, setStatusCoupon] = useState(null);

    // ERROR MESSAGE HELPER
    const getErrorMessage = (err) => {
        if (!err) {
            return "Something went wrong. Please try again.";
        }

        if (typeof err === "string") {
            return err;
        }

        if (typeof err === "object") {
            return Object.values(err)
                .flat(Infinity)
                .filter(Boolean)
                .join(" ");
        }

        return "Something went wrong. Please try again.";
    };

    // FETCH COUPONS
    const refreshCoupons = useCallback(() => {
    return dispatch(
        fetchAdminCoupons({
            page: currentPage,
            page_size: PAGE_SIZE,
            search: search.trim(),
            expiry_status: expiryFilter,
            usage_status: usageFilter
        })
    );
    }, [dispatch, currentPage, search, statusFilter,expiryFilter,usageFilter]);

    // SEARCH / FILTER / PAGINATION FETCH
    useEffect(() => {
        const timer = setTimeout(() => {
            refreshCoupons();
        }, 400);

        return () => clearTimeout(timer);
    }, [refreshCoupons]);

    // RESET PAGE WHEN SEARCH CHANGES
    const handleSearchChange = (value) => {
        setSearch(value);
        setCurrentPage(1);
    };

    // RESET PAGE WHEN STATUS FILTER CHANGES
    const handleStatusFilterChange = (value) => {
        setStatusFilter(value);
        setCurrentPage(1);
    };
    const handleExpiryFilterChange = (value) => {
        setExpiryFilter(value);
        setCurrentPage(1);
    };

    const handleUsageFilterChange = (value) => {
        setUsageFilter(value);
        setCurrentPage(1);
    };

    // OPEN CREATE FORM
    const handleOpenCreateForm = () => {
        setIsEditing(false);
        setEditingCoupon(null);
        setFormError("");

        dispatch(clearCouponError());

        setShowForm(true);
    };

    // OPEN EDIT FORM
    const handleOpenEditForm = (coupon) => {
        if (!coupon) return;

        setIsEditing(true);
        setEditingCoupon(coupon);
        setFormError("");

        dispatch(clearCouponError());

        setShowDetails(false);
        setShowForm(true);
    };

    // CLOSE FORM
    const handleCloseForm = () => {
        setShowForm(false);
        setIsEditing(false);
        setEditingCoupon(null);
        setFormError("");

        dispatch(clearCouponError());
    };

    // CREATE / UPDATE COUPON
    const handleCouponSubmit = async (couponData) => {
        setFormError("");

        dispatch(clearCouponError());

        try {
            if (isEditing && editingCoupon) {
                await dispatch(
                    updateAdminCoupon({
                        couponId: editingCoupon.id,
                        couponData
                    })
                ).unwrap();
            } else {
                await dispatch(
                    createAdminCoupon(couponData)
                ).unwrap();
            }

            handleCloseForm();

            // REFRESH LIST AFTER SUCCESS
            await refreshCoupons();

        } catch (err) {
            setFormError(getErrorMessage(err));
        }
    };

    // OPEN COUPON DETAILS
    const handleOpenDetails = (coupon) => {
        if (!coupon?.id) return;

        dispatch(clearSelectedCoupon());
        dispatch(clearCouponError());

        setSelectedCouponId(coupon.id);
        setShowDetails(true);
    };

    // CLOSE COUPON DETAILS
    const handleCloseDetails = () => {
        setShowDetails(false);
        setSelectedCouponId(null);

        dispatch(clearSelectedCoupon());
        dispatch(clearCouponError());
    };

    // OPEN STATUS MODAL
    const handleOpenStatusModal = (coupon) => {
        if (!coupon) return;

        setStatusCoupon(coupon);
        setShowStatusModal(true);
    };

    // CLOSE STATUS MODAL
    const handleCloseStatusModal = () => {
        setShowStatusModal(false);
        setStatusCoupon(null);
    };

    // AFTER STATUS UPDATE SUCCESS
    const handleStatusSuccess = async () => {
        handleCloseStatusModal();

        await refreshCoupons();
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // FORMAT DISCOUNT
    const formatDiscount = (coupon) => {
        if (coupon.discount_type === "percentage") {
            return `${coupon.discount_value}%`;
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR"
        }).format(Number(coupon.discount_value || 0));
    };

    // PAGINATION
    const totalPages = Math.ceil(count / PAGE_SIZE);

    const handlePreviousPage = () => {
        if (previous && currentPage > 1) {
            setCurrentPage((prev) => prev - 1);
        }
    };

    const handleNextPage = () => {
        if (next && currentPage < totalPages) {
            setCurrentPage((prev) => prev + 1);
        }
    };

    return (
        <div className="coupons-page">

            {/* PAGE HEADER */}
            <div className="coupons-page-header">

                <div>
                    <h1>Coupons</h1>

                    <p>
                        Create and manage discount coupons for your customers.
                    </p>
                </div>

                <button
                    type="button"
                    className="coupon-create-btn"
                    onClick={handleOpenCreateForm}
                >
                    <Plus size={18} strokeWidth={2} />
                    Create Coupon
                </button>

            </div>

            {/* COUPON STATISTICS */}
            <div className="coupon-stats-grid">

                <div className="coupon-stat-card">
                   

                    <div>
                        <p>Total Coupons</p>

                        <h2>
                            {stats?.total_coupons ?? 0}
                        </h2>
                    </div>
                </div>

                <div className="coupon-stat-card">
                  

                    <div>
                        <p>Active Coupons</p>

                        <h2>
                            {stats?.active_coupons ?? 0}
                        </h2>
                    </div>
                </div>

                <div className="coupon-stat-card">
                

                    <div>
                        <p>Inactive Coupons</p>

                        <h2>
                            {stats?.inactive_coupons ?? 0}
                        </h2>
                    </div>
                </div>

            </div>

            {/* COUPON LIST SECTION */}
            <div className="coupons-list-section">

                {/* SECTION HEADER */}
                <div className="coupons-list-header">

                    <div>
                        <h2>All Coupons</h2>

                        <p>
                            Manage your store discount coupons
                        </p>
                    </div>

                </div>

                {/* SEARCH AND FILTER */}
                <div className="coupons-toolbar">

                    <div className="coupon-search-box">

                        <span className="coupon-search-icon">
                           <Search size={18} strokeWidth={2} />
                        </span>

                        <input
                            type="text"
                            placeholder="Search coupon code..."
                            value={search}
                            onChange={(event) =>
                                handleSearchChange(event.target.value)
                            }
                        />

                    </div>

                                                
                            {/* STATUS FILTER */}
                            <select
                                className="coupon-status-filter"
                                value={statusFilter}
                                onChange={(event) =>
                                    handleStatusFilterChange(event.target.value)
                                }
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            {/* Expiry FILTER */}
                            <select
                                className="coupon-status-filter"
                                value={expiryFilter}
                                onChange={(event) =>
                                    handleExpiryFilterChange(event.target.value)
                                }
                            >
                                <option value="all">All Expiry</option>
                                <option value="expired">Expired</option>
                                <option value="unexpired">Unexpired</option>
                            </select>

                            <select
                                className="coupon-status-filter"
                                value={usageFilter}
                                onChange={(event) =>
                                    handleUsageFilterChange(event.target.value)
                                }
                            >
                                <option value="all">All Usage Limits</option>
                                <option value="ended">Limit Ended</option>
                                <option value="not_ended">Limit Not Ended</option>
                            </select>


                </div>

                {/* ERROR MESSAGE */}
                {error && !showForm && !showDetails && (

                    <div className="coupons-error-message">
                        {getErrorMessage(error)}
                    </div>

                )}

                {/* LOADING */}
                {loading ? (

                    <div className="coupons-loading">
                        <div className="coupon-loader"></div>

                        <p>Loading coupons...</p>
                    </div>

                ) : coupons?.length > 0 ? (

                    /* COUPON TABLE */
                    <div className="coupons-table-wrapper">

                        <table className="coupons-table">

                            <thead>
                                <tr>
                                    <th>Coupon Code</th>
                                    <th>Discount</th>
                                    <th>Usage</th>
                                    <th>Expiry Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {coupons.map((coupon) => (

                                    <tr key={coupon.id}>

                                        {/* COUPON CODE */}
                                        <td>
                                            <div className="coupon-code-cell">

                                                <strong>
                                                    {coupon.coupon_code}
                                                </strong>

                                                <span>
                                                    {coupon.description || "No description"}
                                                </span>

                                            </div>
                                        </td>

                                        {/* DISCOUNT */}
                                        <td>
                                            <strong className="coupon-discount-value">
                                                {formatDiscount(coupon)}
                                            </strong>
                                        </td>

                                        {/* USAGE */}
                                        <td>
                                            <div className="coupon-usage-cell">

                                                <strong>
                                                    {coupon.used_count ?? 0}
                                                    {" / "}
                                                    {coupon.usage_limit ?? "∞"}
                                                </strong>

                                            </div>
                                        </td>

                                        {/* EXPIRY DATE */}
                                        <td>
                                            {formatDate(coupon.expiry_date)}
                                        </td>

                                        {/* STATUS */}
                                        <td>
                                            <span
                                                className={
                                                    coupon.status === "Active"
                                                        ? "coupon-status-badge active"
                                                        : "coupon-status-badge inactive"
                                                }
                                            >
                                                {coupon.status}
                                            </span>
                                        </td>

                                        {/* ACTIONS */}
                                        <td>
                                            <div className="coupon-action-buttons">

                                                <button
                                                    type="button"
                                                    className="coupon-view-btn"
                                                    title="View details"
                                                    onClick={() =>
                                                        handleOpenDetails(coupon)
                                                    }
                                                >
                                                    View
                                                </button>

                                                <button
                                                    type="button"
                                                    className="coupon-edit-action"
                                                    title="Edit coupon"
                                                    onClick={() =>
                                                        handleOpenEditForm(coupon)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className={
                                                        coupon.status === "Active"
                                                            ? "coupon-deactivate-action"
                                                            : "coupon-activate-action"
                                                    }
                                                    title={
                                                        coupon.status === "Active"
                                                            ? "Deactivate coupon"
                                                            : "Activate coupon"
                                                    }
                                                    onClick={() =>
                                                        handleOpenStatusModal(coupon)
                                                    }
                                                >
                                                    {coupon.status === "Active"
                                                        ? "Deactivate"
                                                        : "Activate"
                                                    }
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    /* EMPTY STATE */
                    <div className="coupons-empty-state">

                        <div className="coupon-empty-icon">
                             <Percent size={32} strokeWidth={1.8} />
                        </div>

                        <h3>
                            No Coupons Found
                        </h3>

                        <p>
                            {search ||  
                            statusFilter !== "all" ||
                            expiryFilter !== "all" ||
                            usageFilter !== "all"

                                ? "Try changing your search or status filter."
                                : "Create your first coupon to offer discounts to customers."
                            }
                        </p>

                        {!search &&  
                        statusFilter === "all" &&
                         expiryFilter !== "all" &&
                        usageFilter !== "all" &&(

                            <button
                                type="button"
                                className="coupon-create-btn"
                                onClick={handleOpenCreateForm}
                            >
                                Create Coupon
                            </button>

                        )}

                    </div>

                )}

                {/* PAGINATION */}
                {!loading  && (

                    <div className="coupons-pagination">

                

                        <div className="coupon-pagination-controls">

                            <button
                                type="button"
                                onClick={handlePreviousPage}
                                disabled={!previous}
                            >
                                Previous
                            </button>

                            <span>
                                Page {currentPage} of {totalPages}
                            </span>

                            <button
                                type="button"
                                onClick={handleNextPage}
                                disabled={!next}
                            >
                                Next
                            </button>

                        </div>

                    </div>

                )}

            </div>

            {/* CREATE / EDIT FORM */}
            {showForm && createPortal(

                <CouponForm
                    isEditing={isEditing}
                    coupon={editingCoupon}
                    loading={createLoading || updateLoading}
                    error={formError}
                    onSubmit={handleCouponSubmit}
                    onClose={handleCloseForm}
                />,
                document.body

            )}

            {/* COUPON DETAILS */}
            {showDetails && selectedCouponId &&createPortal (

                <CouponDetail
                    couponId={selectedCouponId}
                    onClose={handleCloseDetails}
                    onEdit={handleOpenEditForm}
                    onRefresh={refreshCoupons}
                    onStatusChange={handleOpenStatusModal}
                />,
                document.body

            )}

            {/* ACTIVATE / DEACTIVATE MODAL */}
            {showStatusModal && statusCoupon &&createPortal (

                <CouponStatusModal
                    coupon={statusCoupon}
                    onClose={handleCloseStatusModal}
                    onSuccess={handleStatusSuccess}
                />,
            document.body

            )}

        </div>
    );
};

export default Coupons;
