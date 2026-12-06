
import React, { useState } from "react";
import "./CheckoutAddressModal.css";

const emptyAddress = {
    full_name: "",
    address_nickname: "",
    street_address: "",
    city: "",
    postal_code: "",
    country: "India",
    phone_number: "",
};

function CheckoutAddressModal({
    onClose,
    onSubmit,
    loading,
    errors,
}) {
    const [formData, setFormData] = useState(emptyAddress);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        await onSubmit(formData);
    };

    return (
        <div className="checkout-address-modal-overlay">

            <div className="checkout-address-modal">

                {/* Modal Header */}
                <div className="checkout-address-modal-header">

                    <div>
                        <h2>Add New Address</h2>

                        <p>
                            Enter your delivery address details.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="checkout-address-modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        &times;
                    </button>

                </div>

                {/* Address Form */}
                <form onSubmit={handleSubmit}>

                    {/* Full Name */}
                    <div className="checkout-address-form-group">

                        <label htmlFor="checkout_full_name">
                            Full Name
                        </label>

                        <input
                            type="text"
                            id="checkout_full_name"
                            name="full_name"
                            value={formData.full_name}
                            onChange={handleChange}
                            placeholder="Enter full name"
                            maxLength={150}
                            required
                        />

                        {errors?.full_name && (
                            <p className="checkout-field-error">
                                {errors.full_name[0]}
                            </p>
                        )}

                    </div>

                    {/* Address Nickname */}
                    <div className="checkout-address-form-group">

                        <label htmlFor="checkout_address_nickname">
                            Address Nickname
                        </label>

                        <input
                            type="text"
                            id="checkout_address_nickname"
                            name="address_nickname"
                            value={formData.address_nickname}
                            onChange={handleChange}
                            placeholder="Home, Office, etc."
                            maxLength={100}
                        />

                        {errors?.address_nickname && (
                            <p className="checkout-field-error">
                                {errors.address_nickname[0]}
                            </p>
                        )}

                    </div>

                    {/* Street Address */}
                    <div className="checkout-address-form-group">

                        <label htmlFor="checkout_street_address">
                            Street Address
                        </label>

                        <textarea
                            id="checkout_street_address"
                            name="street_address"
                            value={formData.street_address}
                            onChange={handleChange}
                            placeholder="Enter your street address"
                            maxLength={255}
                            rows={3}
                            required
                        />

                        {errors?.street_address && (
                            <p className="checkout-field-error">
                                {errors.street_address[0]}
                            </p>
                        )}

                    </div>

                    {/* City and Postal Code */}
                    <div className="checkout-address-form-row">

                        <div className="checkout-address-form-group">

                            <label htmlFor="checkout_city">
                                City
                            </label>

                            <input
                                type="text"
                                id="checkout_city"
                                name="city"
                                value={formData.city}
                                onChange={handleChange}
                                placeholder="Enter city"
                                maxLength={100}
                                required
                            />

                            {errors?.city && (
                                <p className="checkout-field-error">
                                    {errors.city[0]}
                                </p>
                            )}

                        </div>

                        <div className="checkout-address-form-group">

                            <label htmlFor="checkout_postal_code">
                                Postal Code
                            </label>

                            <input
                                type="text"
                                id="checkout_postal_code"
                                name="postal_code"
                                value={formData.postal_code}
                                onChange={handleChange}
                                placeholder="Postal code"
                                maxLength={20}
                                required
                            />

                            {errors?.postal_code && (
                                <p className="checkout-field-error">
                                    {errors.postal_code[0]}
                                </p>
                            )}

                        </div>

                    </div>

                    {/* Country */}
                    <div className="checkout-address-form-group">

                        <label htmlFor="checkout_country">
                            Country
                        </label>

                        <input
                            type="text"
                            id="checkout_country"
                            name="country"
                            value={formData.country}
                            onChange={handleChange}
                            placeholder="Enter country"
                            maxLength={100}
                            required
                        />

                        {errors?.country && (
                            <p className="checkout-field-error">
                                {errors.country[0]}
                            </p>
                        )}

                    </div>

                    {/* Phone Number */}
                    <div className="checkout-address-form-group">

                        <label htmlFor="checkout_phone_number">
                            Phone Number
                        </label>

                        <input
                            type="tel"
                            id="checkout_phone_number"
                            name="phone_number"
                            value={formData.phone_number}
                            onChange={handleChange}
                            placeholder="Enter phone number"
                            maxLength={20}
                            required
                        />

                        {errors?.phone_number && (
                            <p className="checkout-field-error">
                                {errors.phone_number[0]}
                            </p>
                        )}

                    </div>

                    {/* Form Actions */}
                    <div className="checkout-address-form-actions">

                        <button
                            type="button"
                            className="checkout-address-cancel-btn"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="checkout-address-submit-btn"
                            disabled={loading}
                        >
                            {loading ? "Please wait..." : "Save Address"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default CheckoutAddressModal;
