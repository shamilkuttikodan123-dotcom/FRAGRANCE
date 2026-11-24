
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { replace, useLocation, useNavigate } from "react-router-dom";

import {
    verifyEmailChangeOTP,
    resendProfileOTP,
    clearEmailOtpError
} from "../../../features/user/profileSlice";

import "./VerifyNewEmail.css";

const VerifyNewEmail = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        emailOtpLoading,
        emailOtpError,
        resendProfileOTPLoading,
        resendProfileOTPError
    } = useSelector((state) => state.profile);

    const newEmail = location.state?.email || "";

    const [newEmailOtp, setNewEmailOtp] = useState("");

    const newEmailOtpRefs = useRef([]);

    // Unique localStorage key for new email
    const timerKey = `otp_resend_expiry_${newEmail}_new_email`;

    // Initialize countdown from localStorage
    const [countdown, setCountdown] = useState(() => {

        if (!newEmail) return 0;

        const savedExpiry = localStorage.getItem(timerKey);

        if (savedExpiry) {

            const remaining = Math.ceil(
                (Number(savedExpiry) - Date.now()) / 1000
            );

            return Math.max(0, remaining);
        }

        const expiryTime = Date.now() + 25 * 1000;

        localStorage.setItem(timerKey, expiryTime);

        return 25;
    });

    // Clear previous errors
    useEffect(() => {
        dispatch(clearEmailOtpError());
    }, [dispatch]);

    // Update countdown using localStorage
    useEffect(() => {

        if (!newEmail) return;

        const updateCountdown = () => {

            const savedExpiry = localStorage.getItem(timerKey);

            if (!savedExpiry) {
                setCountdown(0);
                return;
            }

            const remaining = Math.ceil(
                (Number(savedExpiry) - Date.now()) / 1000
            );

            setCountdown(Math.max(0, remaining));
        };

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);

    }, [newEmail, timerKey]);

    const formattedTimer = `00:${String(countdown).padStart(2, "0")}`;

    // Readable error message
    const getErrorMessage = (error) => {

        if (typeof error === "string") {
            return error;
        }

        return (
            error?.detail ||
            error?.message ||
            error?.email?.[0] ||
            error?.otp?.[0] ||
            error?.non_field_errors?.[0] ||
            "Something went wrong. Please try again."
        );
    };

    // Handle OTP input
    const handleOtpChange = (e, index) => {

        const digit = e.target.value.replace(/\D/g, "").slice(-1);

        const updatedOTP = Array.from(
            { length: 6 },
            (_, i) => newEmailOtp[i] || ""
        );

        updatedOTP[index] = digit;

        setNewEmailOtp(updatedOTP.join(""));

        if (digit && index < 5) {
            newEmailOtpRefs.current[index + 1]?.focus();
        }
    };

    // Handle backspace
    const handleOtpKeyDown = (e, index) => {

        if (e.key === "Backspace") {

            if (newEmailOtp[index]) {

                const updatedOTP = Array.from(
                    { length: 6 },
                    (_, i) => newEmailOtp[i] || ""
                );

                updatedOTP[index] = "";
                setNewEmailOtp(updatedOTP.join(""));

            } else if (index > 0) {

                newEmailOtpRefs.current[index - 1]?.focus();
            }
        }
    };

    // Verify new email OTP
    const handleVerifyOTP = async (e) => {

        e.preventDefault();

        if (newEmailOtp.length !== 6 || !newEmail) {
            return;
        }

        try {

            await dispatch(
                verifyEmailChangeOTP({
                    purpose: "new_email",
                    email: newEmail.trim().toLowerCase(),
                    otp: newEmailOtp
                }
            )
            ).unwrap();

            navigate("/profile/change-email/success", {
                state: {
                    email: newEmail
                },
                replace: true
            });

        } catch (error) {

            console.error("New email OTP verification failed:", error);
        }
    };

    // Resend new email OTP
    const handleResendOTP = async () => {

        if (!newEmail) {
            return;
        }

        try {

            await dispatch(
                resendProfileOTP({
                    email: newEmail.trim().toLowerCase(),
                    purpose: "new_email"
                })
            ).unwrap();

            setNewEmailOtp("");

            // Start new 25-second countdown
            const expiryTime = Date.now() + 25 * 1000;

            localStorage.setItem(timerKey, expiryTime);

            setCountdown(25);

        } catch (error) {

            console.error("Failed to resend new email OTP:", error);
        }
    };

    // Handle missing navigation state
    if (!newEmail) {

        return (
            <div className="change-email-overlay">
                <div className="change-email-card">

                    <h2 className="change-email-heading">
                        Email Information Missing
                    </h2>

                    <p className="change-email-description">
                        Please enter your new email address again.
                    </p>

                    <button
                        type="button"
                        className="change-email-button"
                        onClick={() => navigate("/profile/change-email/new", {
                            replace: true
                        })}
                    >
                        Enter New Email
                    </button>

                </div>
            </div>
        );
    }

    return (

        <div className="change-email-overlay">

            <div className="change-email-card">

                <h2 className="change-email-heading">
                    Verify New Email
                </h2>

                <p className="change-email-description">
                    Enter the 6-digit OTP sent to
                    {" "}
                    <strong>{newEmail}</strong>
                </p>

                <form onSubmit={handleVerifyOTP}>

                    <label className="change-email-label">
                        Enter OTP
                    </label>

                    <div className="change-email-otp-inputs">

                        {Array.from({ length: 6 }).map((_, index) => (

                            <input
                                key={index}
                                ref={(element) => {
                                    newEmailOtpRefs.current[index] = element;
                                }}
                                type="text"
                                value={newEmailOtp[index] || ""}
                                maxLength={1}
                                inputMode="numeric"
                                autoComplete="one-time-code"

                                onChange={(e) => handleOtpChange(e, index)}

                                onKeyDown={(e) => handleOtpKeyDown(e, index)}

                                className="change-email-otp-box"
                            />

                        ))}

                    </div>

                    {emailOtpError && (
                        <p className="change-email-error">
                            {getErrorMessage(emailOtpError)}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="change-email-button"
                        disabled={
                            emailOtpLoading ||
                            newEmailOtp.length !== 6
                        }
                    >
                        {emailOtpLoading
                            ? "Verifying..."
                            : "Verify & Update Email"
                        }
                    </button>

                </form>

                {/* Resend OTP */}
                <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={
                        resendProfileOTPLoading ||
                        countdown > 0
                    }
                    className="change-email-secondary-button"
                >
                    {resendProfileOTPLoading
                        ? "Sending..."
                        : countdown > 0
                            ? `Resend OTP (${formattedTimer})`
                            : "Resend OTP"
                    }
                </button>

                {resendProfileOTPError && (
                    <p className="change-email-error">
                        {getErrorMessage(resendProfileOTPError)}
                    </p>
                )}

            </div>

        </div>

    );
};

export default VerifyNewEmail;
