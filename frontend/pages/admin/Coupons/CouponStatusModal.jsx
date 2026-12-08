
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CircleMinus, CirclePlus } from "lucide-react";
import {
    updateAdminCouponStatus,
    clearCouponError
} from "../../../features/adminfeatures/couponSlice";

import "./CouponStatusModal.css";

const CouponStatusModal = ({
    coupon,
    onClose,
    onSuccess
}) => {
    const dispatch = useDispatch();

    const { statusLoading } = useSelector(
        (state) => state.adminCoupons
    );

    const [localError, setLocalError] = useState("");

    // CHECK CURRENT STATUS
    const isActive = coupon?.status === "Active";

    // DETERMINE NEW STATUS
    const newStatus = isActive ? "Inactive" : "Active";

    // ERROR MESSAGE HELPER
    const getErrorMessage = (error) => {
        if (!error) {
            return "Something went wrong. Please try again.";
        }

        if (typeof error === "string") {
            return error;
        }

        if (typeof error === "object") {
            return Object.values(error)
                .flat(Infinity)
                .filter(Boolean)
                .join(" ");
        }

        return "Something went wrong. Please try again.";
    };

    // CLOSE MODAL
    const handleClose = () => {
        if (statusLoading) return;

        setLocalError("");
        dispatch(clearCouponError());

        onClose();
    };

    // CONFIRM STATUS CHANGE
    const handleConfirm = async () => {
        if (!coupon?.id || statusLoading) return;

        setLocalError("");
        dispatch(clearCouponError());

        try {
            await dispatch(
                updateAdminCouponStatus({
                    couponId: coupon.id,
                    status: newStatus
                })
            ).unwrap();

            // NOTIFY PARENT AFTER SUCCESS
            if (onSuccess) {
                onSuccess();
            }

            onClose();

        } catch (error) {
            setLocalError(getErrorMessage(error));
        }
    };

    if (!coupon) return null;

    return (
        <div
            className="coupon-status-overlay"
            onClick={handleClose}
        >
            <div
                className="coupon-status-modal"
                onClick={(event) => event.stopPropagation()}
            >

                {/* ICON */}
                {/* ICON */}
                <div
                    className={`coupon-status-icon ${
                        isActive
                            ? "deactivate-icon"
                            : "activate-icon"
                    }`}
                >
                    {isActive ? (
                        <CircleMinus size={36} strokeWidth={1.8} />
                    ) : (
                        <CirclePlus size={36} strokeWidth={1.8} />
                    )}
                </div>

                {/* TITLE AND DESCRIPTION */}
                <div className="coupon-status-info">

                    <h2>
                        {isActive
                            ? "Deactivate Coupon?"
                            : "Activate Coupon?"
                        }
                    </h2>

                    <p>
                        Are you sure you want to{" "}
                        <strong>
                            {isActive ? "deactivate" : "activate"}
                        </strong>{" "}
                        the coupon{" "}
                        <strong className="coupon-status-code">
                            {coupon.coupon_code}
                        </strong>
                        ?
                    </p>

                    <p>
                        {isActive
                            ? "Customers will no longer be able to use this coupon."
                            : "Customers will be able to use this coupon if it is not expired and its usage limit has not been reached."
                        }
                    </p>

                    <div
                        className={
                            isActive
                                ? "status-active-text"
                                : "status-inactive-text"
                        }
                    >
                        Current Status: {coupon.status}
                    </div>

                </div>

                {/* ERROR */}
                {localError && (
                    <div className="coupon-status-error">
                        {localError}
                    </div>
                )}

                {/* ACTION BUTTONS */}
                <div className="coupon-status-actions">

                    <button
                        type="button"
                        className="coupon-status-cancel"
                        onClick={handleClose}
                        disabled={statusLoading}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className={
                            isActive
                                ? "coupon-status-confirm-deactivate"
                                : "coupon-status-confirm-activate"
                        }
                        onClick={handleConfirm}
                        disabled={statusLoading}
                    >
                        {statusLoading
                            ? "Please wait..."
                            : isActive
                                ? "Deactivate Coupon"
                                : "Activate Coupon"
                        }
                    </button>

                </div>

            </div>
        </div>
    );
};

export default CouponStatusModal;
