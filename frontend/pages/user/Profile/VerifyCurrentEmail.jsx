
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
    verifyEmailChangeOTP,
    resendProfileOTP,
    clearEmailOtpError
} from "../../../features/user/profileSlice";
import "./VerifyCurrentEmail.css";

const VerifyCurrentEmail = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        profile,
        emailOtpLoading,
        emailOtpError,
        resendProfileOTPLoading,
        resendProfileOTPError
    } = useSelector((state) => state.profile);

    const currentEmail = location.state?.email || profile?.email || "";

    const [currentOtp, setCurrentOtp] = useState("");
    const currentOtpRefs = useRef([]);

    // Unique localStorage key for current email
    const timerKey = `otp_resend_expiry_${currentEmail}_current_email`;

    // Initialize countdown from localStorage
    const [countdown, setCountdown] = useState(() => {

        if (!currentEmail) return 0;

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

    // Update countdown using localStorage expiry time
    useEffect(() => {

        if (!currentEmail) return;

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

    }, [currentEmail, timerKey]);

    const formattedTimer = `00:${String(countdown).padStart(2, "0")}`;

    // Get readable error message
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
            (_, i) => currentOtp[i] || ""
        );

        updatedOTP[index] = digit;

        setCurrentOtp(updatedOTP.join(""));

        if (digit && index < 5) {
            currentOtpRefs.current[index + 1]?.focus();
        }
    };

    // Handle backspace
    const handleOtpKeyDown = (e, index) => {

        if (e.key === "Backspace") {

            if (currentOtp[index]) {

                const updatedOTP = Array.from(
                    { length: 6 },
                    (_, i) => currentOtp[i] || ""
                );

                updatedOTP[index] = "";
                setCurrentOtp(updatedOTP.join(""));

            } else if (index > 0) {

                currentOtpRefs.current[index - 1]?.focus();
            }
        }
    };

    // Verify current email OTP
    const handleVerifyOTP = async (e) => {

        e.preventDefault();

        if (currentOtp.length !== 6) {
            return;
        }

        try {

            await dispatch(
                verifyEmailChangeOTP({
                    purpose: "current_email",
                    otp: currentOtp
                })
            ).unwrap();

            navigate("/profile/change-email/new", {
                replace: true,
                state: {
                    email: currentEmail
                }
            });

        } catch (error) {

            console.error("Current email OTP verification failed:", error);
        }
    };

    // Resend current email OTP
    const handleResendOTP = async () => {

        try {

            await dispatch(
                resendProfileOTP({
                    email: currentEmail,
                    purpose: "current_email"
                })
            ).unwrap();

            setCurrentOtp("");

            // Start new 25-second countdown
            const expiryTime = Date.now() + 25 * 1000;

            localStorage.setItem(timerKey, expiryTime);

            setCountdown(25);

        } catch (error) {

            console.error("Failed to resend current email OTP:", error);
        }
    };

    return (

        <div className="change-email-overlay">

            <div className="change-email-card">

                <h2 className="change-email-heading">
                    Verify Current Email
                </h2>

                <p className="change-email-description">
                    Enter the 6-digit OTP sent to
                    {" "}
                    <strong>{currentEmail}</strong>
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
                                    currentOtpRefs.current[index] = element;
                                }}
                                type="text"
                                value={currentOtp[index] || ""}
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
                            currentOtp.length !== 6
                        }
                    >
                        {emailOtpLoading ? "Verifying..." : "Verify OTP"}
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

export default VerifyCurrentEmail;
