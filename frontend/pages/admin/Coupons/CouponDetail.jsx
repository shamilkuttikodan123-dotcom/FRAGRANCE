
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    fetchAdminCouponDetail,
    updateAdminCoupon,
    clearSelectedCoupon,
    clearCouponError
} from "../../../features/adminfeatures/couponSlice";

import {
    X,
} from "lucide-react";
import CouponForm from "./CouponForm";

import "./CouponDetail.css";

const PAGE_SIZE = 5;

const CouponDetail = ({
    couponId,
    onClose,
    onEdit,
    onRefresh,
    onStatusChange
}) => {
    const dispatch = useDispatch();

    const {
        selectedCoupon,
        couponUsages,
        usageCount,
        usagePagination,
        detailLoading,
        updateLoading,
        error
    } = useSelector((state) => state.adminCoupons);

    // LOCAL STATES
    const [detailsPage, setDetailsPage] = useState(1);
    const [showEditForm, setShowEditForm] = useState(false);
    const [localError, setLocalError] = useState("");
    const [editLoading, setEditLoading] = useState(false);

    // RESET WHEN COUPON CHANGES
    useEffect(() => {
        setDetailsPage(1);
        setShowEditForm(false);
        setLocalError("");
    }, [couponId]);

    // FETCH COUPON DETAILS AND USAGE HISTORY
    useEffect(() => {
        if (!couponId) return;

        dispatch(
            fetchAdminCouponDetail({
                couponId,
                page: detailsPage,
                page_size: PAGE_SIZE
            })
        );
    }, [dispatch, couponId, detailsPage]);

    // CLEANUP
    useEffect(() => {
        return () => {
            dispatch(clearSelectedCoupon());
            dispatch(clearCouponError());
        };
    }, [dispatch]);

    // CHECK WHETHER CURRENT COUPON IS ACTIVE
    const isActive = selectedCoupon?.status === "Active";

    // CHECK WHETHER THE SELECTED COUPON MATCHES THE REQUESTED ID
    const isCurrentCoupon =
        selectedCoupon &&
        String(selectedCoupon.id) === String(couponId);

    // ERROR MESSAGE HELPER
    const getErrorMessage = (err) => {
        if (!err) {
            return "Something went wrong.";
        }

        if (typeof err === "string") {
            return err;
        }

        if (typeof err === "object") {
            const messages = Object.values(err)
                .flat(Infinity)
                .filter(Boolean);

            return messages.join(" ") || "Something went wrong.";
        }

        return "Something went wrong.";
    };

    // OPEN EDIT FORM
    const handleEdit = () => {
        if (!isCurrentCoupon) return;

        setLocalError("");
        dispatch(clearCouponError());

        if (onEdit) {
            onEdit(selectedCoupon);
        } else {
            setShowEditForm(true);
        }
    };

    // CLOSE EDIT FORM
    const handleCloseEdit = () => {
        setShowEditForm(false);
        setLocalError("");

        dispatch(clearCouponError());
    };

    // UPDATE COUPON
    const handleEditSubmit = async (payload) => {
        if (editLoading || updateLoading) return;

        setEditLoading(true);
        setLocalError("");

        try {
            await dispatch(
                updateAdminCoupon({
                    couponId,
                    couponData: payload
                })
            ).unwrap();

            handleCloseEdit();

            // REFRESH COUPON DETAILS
            await dispatch(
                fetchAdminCouponDetail({
                    couponId,
                    page: detailsPage,
                    page_size: PAGE_SIZE
                })
            ).unwrap();

            // REFRESH PARENT COUPON LIST
            if (onRefresh) {
                onRefresh();
            }

        } catch (err) {
            setLocalError(getErrorMessage(err));
        } finally {
            setEditLoading(false);
        }
    };

    // OPEN ACTIVATE / DEACTIVATE CONFIRMATION
    const handleStatusChange = () => {
        if (!isCurrentCoupon || !onStatusChange) return;

        onStatusChange(selectedCoupon);
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // FORMAT CURRENCY
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR"
        }).format(Number(amount || 0));
    };

    // LOADING STATE
    if (detailLoading && !isCurrentCoupon) {
        return (
            <div className="coupon-detail-overlay">
                <div className="coupon-detail-modal">
                    <p>Loading coupon details...</p>
                </div>
            </div>
        );
    }

    // ERROR / NOT FOUND
    if (!isCurrentCoupon) {
        return (
            <div className="coupon-detail-overlay">
                <div className="coupon-detail-modal">

                    <p>
                        {getErrorMessage(error)}
                    </p>

                    <button
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </button>

                </div>
            </div>
        );
    }

    return (
        <>
            <div className="coupon-detail-overlay">

                <div className="coupon-detail-modal">

                    {/* HEADER */}
                    <div className="coupon-detail-header">

                        <div>
                            <h2>Coupon Details</h2>

                            <p>
                                View and manage coupon information
                            </p>
                        </div>

                        <button
                            type="button"
                            className="coupon-detail-close"
                            onClick={onClose}
                            aria-label="Close coupon details"
                        >
                            <X size={20} />
                        </button>

                    </div>

                    {/* ERROR MESSAGE */}
                    {(localError || error) && (
                        <div className="coupon-detail-error">
                            {localError || getErrorMessage(error)}
                        </div>
                    )}

                    {/* COUPON INFORMATION */}
                    <div className="coupon-detail-content">

                        {/* COUPON CODE */}
                        <div className="coupon-detail-code">

                            <span>Coupon Code</span>

                            <h3>
                                {selectedCoupon.coupon_code}
                            </h3>

                        </div>

                        {/* DETAILS GRID */}
                        <div className="coupon-detail-grid">

                            <div className="coupon-detail-item">
                                <span>Description</span>

                                <strong>
                                    {selectedCoupon.description || "No description"}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Status</span>

                                <strong
                                    className={
                                        isActive
                                            ? "coupon-status-active"
                                            : "coupon-status-inactive"
                                    }
                                >
                                    {selectedCoupon.status}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Discount Type</span>

                                <strong>
                                    {selectedCoupon.discount_type === "percentage"
                                        ? "Percentage"
                                        : "Fixed Amount"
                                    }
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Discount Value</span>

                                <strong>
                                    {selectedCoupon.discount_type === "percentage"
                                        ? `${selectedCoupon.discount_value}%`
                                        : formatCurrency(selectedCoupon.discount_value)
                                    }
                                </strong>
                            </div>
                            {/* MINIMUM ORDER AMOUNT */}
                            <div className="coupon-detail-item">

                                <span>Minimum Order Amount</span>

                                <strong>
                                    {formatCurrency(selectedCoupon.minimum_order_amount)}
                                </strong>

                            </div>

                            {/* MAXIMUM DISCOUNT */}
                            {selectedCoupon.discount_type === "percentage" && (
                                <div className="coupon-detail-item">

                                    <span>Maximum Discount</span>

                                    <strong>
                                        {formatCurrency(selectedCoupon.max_discount)}
                                    </strong>

                                </div>
                            )}

                            <div className="coupon-detail-item">
                                <span>Expiry Date</span>

                                <strong>
                                    {formatDate(selectedCoupon.expiry_date)}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Usage Limit</span>

                                <strong>
                                    {selectedCoupon.usage_limit ?? "Unlimited"}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Used Count</span>

                                <strong>
                                    {selectedCoupon.used_count ?? 0}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Created At</span>

                                <strong>
                                    {formatDate(selectedCoupon.created_at)}
                                </strong>
                            </div>

                            <div className="coupon-detail-item">
                                <span>Updated At</span>

                                <strong>
                                    {formatDate(selectedCoupon.updated_at)}
                                </strong>
                            </div>

                        </div>

                    </div>


                    {/* USAGE HISTORY */}
                    <div className="coupon-usage-section">

                        <div className="coupon-usage-header">

                            <div>
                                <h3>Usage History</h3>

                                <p>
                                    Total usages: {usageCount ?? 0}
                                </p>
                            </div>

                        </div>

                        {/* LOADING */}
                        {detailLoading ? (

                            <div className="coupon-no-usage">
                                Loading usage history...
                            </div>

                        ) : couponUsages?.length > 0 ? (

                            /* USAGE TABLE */
                            <div className="coupon-usage-table-wrapper">

                                <table className="coupon-usage-table">

                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Order</th>
                                            <th>Discount</th>
                                            <th>Used At</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {couponUsages.map((usage) => (

                                            <tr key={usage.id}>

                                                <td>
                                                    {usage.user_email ||
                                                        usage.user ||
                                                        "N/A"}
                                                </td>

                                                <td>
                                                    {usage.order_number ||
                                                        usage.order ||
                                                        "N/A"}
                                                </td>

                                                <td>
                                                    {formatCurrency(
                                                        usage.discount_amount
                                                    )}
                                                </td>

                                                <td>
                                                    {formatDate(usage.used_at)}
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        ) : (

                            <div className="coupon-no-usage">
                                No usage history available.
                            </div>

                        )}

                        {/* USAGE PAGINATION */}
                        {usagePagination?.count > PAGE_SIZE && (

                            <div className="coupon-usage-pagination">

                                <button
                                    type="button"
                                    disabled={
                                        !usagePagination.previous ||
                                        detailLoading
                                    }
                                    onClick={() =>
                                        setDetailsPage((prev) =>
                                            Math.max(prev - 1, 1)
                                        )
                                    }
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {detailsPage} of{" "}
                                    {Math.ceil(
                                        usagePagination.count / PAGE_SIZE
                                    )}
                                </span>

                                <button
                                    type="button"
                                    disabled={
                                        !usagePagination.next ||
                                        detailLoading
                                    }
                                    onClick={() =>
                                        setDetailsPage((prev) => prev + 1)
                                    }
                                >
                                    Next
                                </button>

                            </div>

                        )}

                    </div>

                </div>

            </div>

            {/* EDIT FORM */}
            {showEditForm && (

                <CouponForm
                    isEditing={true}
                    coupon={selectedCoupon}
                    loading={editLoading || updateLoading}
                    error={localError}
                    onSubmit={handleEditSubmit}
                    onClose={handleCloseEdit}
                />

            )}

        </>
    );
};

export default CouponDetail;
