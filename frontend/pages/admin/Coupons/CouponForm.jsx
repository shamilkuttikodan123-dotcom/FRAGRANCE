
import { useEffect, useState } from "react";

import "./CouponForm.css";

const initialFormData = {
    coupon_code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    minimum_order_amount: "0",
    max_discount: "",
    expiry_date: "",
    usage_limit: "",
    status: "Active"
};

// Convert API date into datetime-local format
const formatDateTimeLocal = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "";
    }

    const localDate = new Date(
        parsedDate.getTime() -
        parsedDate.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
};

const CouponForm = ({
    isEditing = false,
    coupon = null,
    loading = false,
    error = "",
    onSubmit,
    onClose
}) => {

    const [formData, setFormData] = useState(initialFormData);
    const [formErrors, setFormErrors] = useState({});

    // LOAD EXISTING COUPON DATA FOR EDITING
    useEffect(() => {
        if (isEditing && coupon) {
            setFormData({
                coupon_code: coupon.coupon_code || "",
                description: coupon.description || "",
                discount_type: coupon.discount_type || "percentage",
                discount_value: coupon.discount_value ?? "",
                minimum_order_amount: coupon.minimum_order_amount ?? "0",
                max_discount: coupon.max_discount ?? "",
                expiry_date: formatDateTimeLocal(coupon.expiry_date),
                usage_limit: coupon.usage_limit ?? "",
                status: coupon.status || "Active"
            });
        } else {
            setFormData(initialFormData);
        }

        setFormErrors({});
    }, [isEditing, coupon]);

    // HANDLE INPUT CHANGE
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: name === "coupon_code"
                ? value.toUpperCase()
                : value
        }));

        setFormErrors((prev) => ({
            ...prev,
            [name]: ""
        }));
    };

    // FORM VALIDATION
    const validateForm = () => {
        const errors = {};

        const couponCode = formData.coupon_code.trim();
        const discountValue = Number(formData.discount_value);
        const usageLimit =
            formData.usage_limit === ""
                ? null
                : Number(formData.usage_limit);

        // COUPON CODE
        if (!couponCode) {
            errors.coupon_code = "Coupon code is required.";
        } else if (!/^[A-Z0-9_-]+$/.test(couponCode)) {
            errors.coupon_code =
                "Use only uppercase letters, numbers, hyphens and underscores.";
        }

        // DISCOUNT TYPE
        if (!["percentage", "fixed"].includes(formData.discount_type)) {
            errors.discount_type = "Select a valid discount type.";
        }

        // DISCOUNT VALUE
        if (
            formData.discount_value === "" ||
            !Number.isFinite(discountValue) ||
            discountValue <= 0
        ) {
            errors.discount_value =
                "Discount value must be greater than zero.";
        } else if (
            formData.discount_type === "percentage" &&
            discountValue > 100
        ) {
            errors.discount_value =
                "Percentage discount cannot exceed 100%.";
        }

        // MINIMUM ORDER AMOUNT
        const minimumOrderAmount = Number(formData.minimum_order_amount);

        if (
            formData.minimum_order_amount === "" ||
            !Number.isFinite(minimumOrderAmount) ||
            minimumOrderAmount < 0
        ) {
            errors.minimum_order_amount =
                "Minimum order amount cannot be negative.";
        }

        // MAXIMUM DISCOUNT
        const maxDiscount =
            formData.max_discount === ""
                ? null
                : Number(formData.max_discount);

        if (formData.discount_type === "percentage") {

            if (
                maxDiscount === null ||
                !Number.isFinite(maxDiscount) ||
                maxDiscount <= 0
            ) {
                errors.max_discount =
                    "Maximum discount must be greater than zero.";
            }

        } else if (formData.discount_type === "fixed") {

            if (formData.max_discount !== "") {
                errors.max_discount =
                    "Maximum discount is not applicable for fixed coupons.";
            }
        }

        // EXPIRY DATE
        if (!formData.expiry_date) {
            errors.expiry_date = "Expiry date is required.";
        } else {
            const expiryDate = new Date(formData.expiry_date);

            if (Number.isNaN(expiryDate.getTime())) {
                errors.expiry_date = "Enter a valid expiry date.";
            } else if (expiryDate <= new Date()) {
                errors.expiry_date =
                    "Expiry date must be in the future.";
            }
        }

        // USAGE LIMIT
        if (
            usageLimit !== null &&
            (
                !Number.isInteger(usageLimit) ||
                usageLimit <= 0
            )
        ) {
            errors.usage_limit =
                "Usage limit must be a positive whole number.";
        }

        // STATUS
        if (!["Active", "Inactive"].includes(formData.status)) {
            errors.status = "Select a valid status.";
        }

        setFormErrors(errors);

        return Object.keys(errors).length === 0;
    };

    // SUBMIT FORM
    const handleSubmit = (e) => {
        e.preventDefault();

        if (loading) return;

        if (!validateForm()) return;

        const payload = {
            coupon_code: formData.coupon_code.trim().toUpperCase(),
            description: formData.description.trim(),
            discount_type: formData.discount_type,
            discount_value: Number(formData.discount_value),
            minimum_order_amount: Number(formData.minimum_order_amount),
            max_discount:
                formData.discount_type === "percentage"
                    ? Number(formData.max_discount)
                    : null,
            expiry_date: new Date(
                formData.expiry_date
            ).toISOString(),
            usage_limit:
                formData.usage_limit === ""
                    ? null
                    : Number(formData.usage_limit),
            status: formData.status
        };

        onSubmit(payload);
    };

    return (
        <div className="coupon-form-overlay">

            <div className="coupon-form-modal">

                {/* HEADER */}
                <div className="coupon-form-header">

                    <div>
                        <h2>
                            {isEditing
                                ? "Edit Coupon"
                                : "Create New Coupon"
                            }
                        </h2>

                        <p>
                            {isEditing
                                ? "Update your coupon information."
                                : "Add a new discount coupon to your store."
                            }
                        </p>
                    </div>

                    <button
                        type="button"
                        className="coupon-form-close"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close coupon form"
                    >
                        ×
                    </button>

                </div>

                {/* API ERROR */}
                {error && (
                    <div className="coupon-form-error">
                        {typeof error === "string"
                            ? error
                            : "Unable to save coupon. Please check your details."
                        }
                    </div>
                )}

                {/* FORM */}
                <form
                    className="coupon-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    {/* COUPON CODE */}
                    <div className="coupon-form-group">

                        <label htmlFor="coupon_code">
                            Coupon Code *
                        </label>

                        <input
                            id="coupon_code"
                            type="text"
                            name="coupon_code"
                            value={formData.coupon_code}
                            onChange={handleChange}
                            placeholder="Example: WELCOME20"
                            maxLength={50}
                            disabled={loading}
                        />

                        {formErrors.coupon_code && (
                            <span className="coupon-field-error">
                                {formErrors.coupon_code}
                            </span>
                        )}

                    </div>

                    {/* DESCRIPTION */}
                    <div className="coupon-form-group">

                        <label htmlFor="description">
                            Description
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Enter coupon description..."
                            rows={3}
                            disabled={loading}
                        />

                        {formErrors.description && (
                            <span className="coupon-field-error">
                                {formErrors.description}
                            </span>
                        )}

                    </div>

                    {/* DISCOUNT TYPE */}
                    <div className="coupon-form-row">

                        <div className="coupon-form-group">

                            <label htmlFor="discount_type">
                                Discount Type *
                            </label>

                            <select
                                id="discount_type"
                                name="discount_type"
                                value={formData.discount_type}
                                onChange={handleChange}
                                disabled={loading}
                            >
                                <option value="percentage">
                                    Percentage
                                </option>

                                <option value="fixed">
                                    Fixed Amount
                                </option>
                            </select>

                            {formErrors.discount_type && (
                                <span className="coupon-field-error">
                                    {formErrors.discount_type}
                                </span>
                            )}

                        </div>

                        {/* DISCOUNT VALUE */}
                        <div className="coupon-form-group">

                            <label htmlFor="discount_value">
                                Discount Value *
                                {formData.discount_type === "percentage"
                                    ? " (%)"
                                    : " (₹)"
                                }
                            </label>

                            <input
                                id="discount_value"
                                type="number"
                                name="discount_value"
                                value={formData.discount_value}
                                onChange={handleChange}
                                placeholder={
                                    formData.discount_type === "percentage"
                                        ? "Example: 20"
                                        : "Example: 500"
                                }
                                min="0.01"
                                step="0.01"
                                disabled={loading}
                            />

                            {formErrors.discount_value && (
                                <span className="coupon-field-error">
                                    {formErrors.discount_value}
                                </span>
                            )}

                        </div>

                        {/* MINIMUM ORDER AMOUNT */}
                        <div className="coupon-form-group">

                            <label htmlFor="minimum_order_amount">
                                Minimum Order Amount (₹) *
                            </label>

                            <input
                                id="minimum_order_amount"
                                type="number"
                                name="minimum_order_amount"
                                value={formData.minimum_order_amount}
                                onChange={handleChange}
                                placeholder="Example: 1000"
                                min="0"
                                step="0.01"
                                disabled={loading}
                            />

                            {formErrors.minimum_order_amount && (
                                <span className="coupon-field-error">
                                    {formErrors.minimum_order_amount}
                                </span>
                            )}

                            <small>
                                Minimum cart value required to apply this coupon.
                            </small>

                        </div>

                        {formData.discount_type === "percentage" && (
                                <div className="coupon-form-group">

                                    <label htmlFor="max_discount">
                                        Maximum Discount (₹) *
                                    </label>

                                    <input
                                        id="max_discount"
                                        type="number"
                                        name="max_discount"
                                        value={formData.max_discount}
                                        onChange={handleChange}
                                        placeholder="Example: 500"
                                        min="0.01"
                                        step="0.01"
                                        disabled={loading}
                                    />

                                    {formErrors.max_discount && (
                                        <span className="coupon-field-error">
                                            {formErrors.max_discount}
                                        </span>
                                    )}

                                    <small>
                                        Maximum discount amount allowed for this percentage coupon.
                                    </small>

                                </div>
                            )}

                    </div>

                    {/* EXPIRY DATE */}
                    <div className="coupon-form-group">

                        <label htmlFor="expiry_date">
                            Expiry Date *
                        </label>

                        <input
                            id="expiry_date"
                            type="datetime-local"
                            name="expiry_date"
                            value={formData.expiry_date}
                            onChange={handleChange}
                            min={formatDateTimeLocal(new Date())}
                            disabled={loading}
                        />

                        {formErrors.expiry_date && (
                            <span className="coupon-field-error">
                                {formErrors.expiry_date}
                            </span>
                        )}

                    </div>

                    {/* USAGE LIMIT */}
                    <div className="coupon-form-group">

                        <label htmlFor="usage_limit">
                            Usage Limit
                        </label>

                        <input
                            id="usage_limit"
                            type="number"
                            name="usage_limit"
                            value={formData.usage_limit}
                            onChange={handleChange}
                            placeholder="Leave empty for unlimited usage"
                            min="1"
                            step="1"
                            disabled={loading}
                        />

                        <small>
                            Leave empty to allow unlimited usage.
                        </small>

                        {formErrors.usage_limit && (
                            <span className="coupon-field-error">
                                {formErrors.usage_limit}
                            </span>
                        )}

                    </div>

                    {/* STATUS */}
                    <div className="coupon-form-group">

                        <label htmlFor="status">
                            Coupon Status *
                        </label>

                        <select
                            id="status"
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            disabled={loading}
                        >
                            <option value="Active">
                                Active
                            </option>

                            <option value="Inactive">
                                Inactive
                            </option>
                        </select>

                        {formErrors.status && (
                            <span className="coupon-field-error">
                                {formErrors.status}
                            </span>
                        )}

                    </div>

                    {/* ACTION BUTTONS */}
                    <div className="coupon-form-actions">

                        <button
                            type="button"
                            className="coupon-form-cancel"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="coupon-form-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Saving..."
                                : isEditing
                                    ? "Update Coupon"
                                    : "Create Coupon"
                            }
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
};

export default CouponForm;
