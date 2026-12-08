
import React from "react";
import "./AvailableCouponsModal.css";

const AvailableCouponsModal = ({
    coupons = [],
    loading,
    error,
    onClose,
    onApply,
    onCopy,
    applyingCoupon,
    copiedCode,
    appliedCouponCode,
}) => {

    const formatDate = (date) => {
        if (!date) return "No expiry date";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getDiscountText = (coupon) => {
        if (coupon.discount_type === "percentage") {
            return `${coupon.discount_value}% OFF`;
        }

        return `₹${coupon.discount_value} OFF`;
    };

    const getUnavailableReason = (coupon) => {
        if (coupon.is_expired) return "Expired";
        if (coupon.is_used) return "Already used";
        if (
            coupon.remaining_uses !== null &&
            coupon.remaining_uses <= 0
        ) {
            return "Usage limit reached";
        }

        return "";
    };

    return (
        <div
            className="available-coupons-overlay"
            onClick={onClose}
        >
            <div
                className="available-coupons-modal"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="available-coupons-header">
                    <div>
                        <p>FRAGRANCE OFFERS</p>
                        <h2>Available Coupons</h2>
                        <span>
                            Choose an offer and apply it to your order.
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close coupons"
                    >
                        ×
                    </button>
                </div>

                {loading ? (
                    <div className="coupons-loading">
                        Loading available coupons...
                    </div>
                ) : error ? (
                    <div className="coupons-error">
                        {error}
                    </div>
                ) : coupons.length === 0 ? (
                    <div className="coupons-empty">
                        No coupons are currently available.
                    </div>
                ) : (
                    <div className="available-coupons-list">
                        {coupons.map((coupon) => {
                            const unavailableReason =
                                getUnavailableReason(coupon);

                            const isApplied =
                                appliedCouponCode?.toUpperCase() ===
                                coupon.coupon_code?.toUpperCase();

                            const isDisabled =
                                Boolean(unavailableReason) ||
                                applyingCoupon;

                            return (
                                <div
                                    className={`available-coupon-card ${
                                        unavailableReason ? "coupon-unavailable" : ""
                                    }`}
                                    key={coupon.id}
                                >
                                    <div className="coupon-card-top">
                                        <div>
                                            <span className="coupon-discount">
                                                {getDiscountText(coupon)}
                                            </span>

                                            <h3>{coupon.coupon_code}</h3>
                                        </div>

                                        <button
                                            type="button"
                                            className="coupon-copy-btn"
                                            onClick={() =>
                                                onCopy(coupon.coupon_code)
                                            }
                                        >
                                            {copiedCode === coupon.coupon_code
                                                ? "Copied"
                                                : "Copy"}
                                        </button>
                                    </div>

                                    {coupon.description && (
                                        <p className="coupon-description">
                                            {coupon.description}
                                        </p>
                                    )}

                                    <div className="coupon-card-footer">
                                        <div>
                                            <span>
                                                Expires: {formatDate(coupon.expiry_date)}
                                            </span>

                                            {coupon.remaining_uses !== null && (
                                                <span>
                                                    Remaining uses: {coupon.remaining_uses}
                                                </span>
                                            )}

                                            {unavailableReason && (
                                                <span className="coupon-unavailable-text">
                                                    {unavailableReason}
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            className="coupon-apply-btn"
                                            disabled={isDisabled || isApplied}
                                            onClick={() =>
                                                onApply(coupon.coupon_code)
                                            }
                                        >
                                            {isApplied
                                                ? "Applied"
                                                : applyingCoupon
                                                    ? "Applying..."
                                                    : unavailableReason
                                                        ? "Unavailable"
                                                        : "Apply"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AvailableCouponsModal;
