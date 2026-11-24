
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import {
    verifyProfileForgotPasswordOTP,
    resendProfileForgotPasswordOTP,
    clearPasswordError
} from "../../../features/user/profileSlice";

import "./VerifyForgotPasswordProfile.css";

const VerifyForgotPasswordProfile = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        profile,
        profileVerifyResetLoading,
        profileVerifyResetError,
        profileResendOTPLoading,
        profileResendOTPError
    } = useSelector((state) => state.profile);

    const email = location.state?.email || profile?.email || "";

    const [otp, setOtp] = useState("");

    const otpRefs = useRef([]);

    // Unique localStorage key for forgot password
    const timerKey = `otp_resend_expiry_${email}_profile_forgot_password`;

    // Initialize countdown from localStorage
    const [countdown, setCountdown] = useState(() => {

        if (!email) return 0;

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

        dispatch(clearPasswordError());

    }, [dispatch]);

    // Update countdown using localStorage
    useEffect(() => {

        if (!email) return;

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

    }, [email, timerKey]);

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
            (_, i) => otp[i] || ""
        );

        updatedOTP[index] = digit;

        setOtp(updatedOTP.join(""));

        if (digit && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    // Handle backspace
    const handleOtpKeyDown = (e, index) => {

        if (e.key === "Backspace") {

            if (otp[index]) {

                const updatedOTP = Array.from(
                    { length: 6 },
                    (_, i) => otp[i] || ""
                );

                updatedOTP[index] = "";

                setOtp(updatedOTP.join(""));

            } else if (index > 0) {

                otpRefs.current[index - 1]?.focus();
            }
        }
    };

    // Verify forgot password OTP
    const handleVerifyOTP = async (e) => {

        e.preventDefault();

        try {

            await dispatch(
                verifyProfileForgotPasswordOTP(otp)
            ).unwrap();

            navigate("/profile/forgot-password/reset", {
                state: {
                    email: email
                },
                replace: true
            });

        } catch (error) {

            console.error("Forgot password OTP verification failed:", error);
        }
    };

    // Resend forgot password OTP
    const handleResendOTP = async () => {

        try {

            await dispatch(
                resendProfileForgotPasswordOTP()
            ).unwrap();

            setOtp("");

            // Start new 25-second countdown
            const expiryTime = Date.now() + 25 * 1000;

            localStorage.setItem(timerKey, expiryTime);

            setCountdown(25);

        } catch (error) {

            console.error("Failed to resend forgot password OTP:", error);
        }
    };

    // Handle missing email
    if (!email) {

        return (
            <div className="password-popup-overlay">

                <div className="password-popup-card">

                    <div className="forgot-profile-container">

                        <h2>Email Information Missing</h2>

                        <p>Please enter your email address again.</p>

                        <button
                            type="button"
                            onClick={() => navigate("/profile/forgot-password")}
                        >
                            Back
                        </button>

                    </div>

                </div>

            </div>
        );
    }

    return (

        <div className="password-popup-overlay">

            <div className="password-popup-card">

                <div className="forgot-profile-container">

                    <h2>Verify OTP</h2>

                    <p>
                        Enter the 6-digit OTP sent to
                        {" "}
                        <strong>{email}</strong>
                    </p>

                    <form onSubmit={handleVerifyOTP}>

                        <label>Verification Code</label>

                        <div className="change-email-otp-inputs">

                            {Array.from({ length: 6 }).map((_, index) => (

                                <input
                                    key={index}
                                    ref={(element) => {
                                        otpRefs.current[index] = element;
                                    }}
                                    type="text"
                                    value={otp[index] || ""}
                                    maxLength={1}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    onChange={(e) => handleOtpChange(e, index)}
                                    onKeyDown={(e) => handleOtpKeyDown(e, index)}
                                    className="change-email-otp-box"
                                />

                            ))}

                        </div>

                        {profileVerifyResetError && (
                            <p className="error-message">
                                {getErrorMessage(profileVerifyResetError)}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={
                                profileVerifyResetLoading ||
                                otp.length !== 6
                            }
                        >
                            {profileVerifyResetLoading
                                ? "Verifying..."
                                : "Verify OTP"
                            }
                        </button>

                    </form>

                    {/* Resend OTP */}

                    <button
                        type="button"
                        onClick={handleResendOTP}
                        disabled={
                            profileResendOTPLoading ||
                            countdown > 0
                        }
                        className="forgot-password-back"
                    >
                        {profileResendOTPLoading
                            ? "Sending..."
                            : countdown > 0
                                ? `Resend OTP (${formattedTimer})`
                                : "Resend OTP"
                        }
                    </button>

                    {profileResendOTPError && (
                        <p className="error-message">
                            {getErrorMessage(profileResendOTPError)}
                        </p>
                    )}


                </div>

            </div>

        </div>

    );

};

export default VerifyForgotPasswordProfile;
