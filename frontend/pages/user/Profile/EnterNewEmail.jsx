
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import {
    sendEmailChangeOTP,
    clearEmailOtpError
} from "../../../features/user/profileSlice";

import "./EnterNewEmail.css";

const EnterNewEmail = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        profile,
        emailOtpLoading,
        emailOtpError
    } = useSelector((state) => state.profile);

    const currentEmail =
        location.state?.email || profile?.email || "";

    const [newEmail, setNewEmail] = useState("");
    const [validationError, setValidationError] = useState("");

    // Clear previous Redux error when page opens
    useEffect(() => {
        dispatch(clearEmailOtpError());
    }, [dispatch]);

    // Get readable backend error
    const getErrorMessage = (error) => {

        if (typeof error === "string") {
            return error;
        }

        return (
            error?.detail ||
            error?.message ||
            error?.email?.[0] ||
            error?.non_field_errors?.[0] ||
            "Something went wrong. Please try again."
        );
    };

    // Send OTP to new email
    const handleSendOTP = async (e) => {

        e.preventDefault();

        setValidationError("");

        const normalizedEmail = newEmail.trim().toLowerCase();

        // Empty email validation
        if (!normalizedEmail) {
            setValidationError("Please enter your new email address.");
            return;
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            setValidationError("Please enter a valid email address.");
            return;
        }

        // Prevent using the current email again
        if (normalizedEmail === currentEmail.trim().toLowerCase()) {
            setValidationError(
                "New email must be different from your current email."
            );
            return;
        }

        try {

            await dispatch(
                sendEmailChangeOTP({
                    purpose: "new_email",
                    email: normalizedEmail
                })
            ).unwrap();

            // Navigate after successful OTP sending
            navigate("/profile/change-email/verify-new", {
                state: {
                    email: normalizedEmail
                },
                replace:true
            });

        } catch (error) {

            console.error("Failed to send new email OTP:", error);
        }
    };

    return (

        <div className="change-email-overlay">

            <div className="change-email-card">

                <h2 className="change-email-heading">
                    Enter New Email
                </h2>

                <p className="change-email-description">
                    Your current email has been verified.
                    Enter your new email address.
                </p>

                <form onSubmit={handleSendOTP}>

                    <label className="change-email-label">
                        New Email Address
                    </label>

                    <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => {
                            setNewEmail(e.target.value);
                            setValidationError("");
                        }}
                        placeholder="Enter your new email"
                        className="change-email-input"
                        autoComplete="email"
                        required
                    />

                    {/* Frontend Validation Error */}
                    {validationError && (
                        <p className="change-email-error">
                            {validationError}
                        </p>
                    )}

                    {/* Backend Error */}
                    {emailOtpError && (
                        <p className="change-email-error">
                            {getErrorMessage(emailOtpError)}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="change-email-button"
                        disabled={emailOtpLoading}
                    >
                        {emailOtpLoading
                            ? "Sending OTP..."
                            : "Send OTP"
                        }
                    </button>

                </form>

            </div>

        </div>

    );
};

export default EnterNewEmail;
