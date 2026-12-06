
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { replace, useNavigate } from "react-router-dom";
import { sendEmailChangeOTP,clearEmailOtpError } from "../../../features/user/profileSlice";
import "./ChangeEmail.css";
import { X } from "lucide-react";
const ChangeEmail = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        profile,
        profileLoading,
        emailOtpLoading,
        emailOtpError
    } = useSelector((state) => state.profile);

    const currentEmail = profile?.email || "";

    // Clear previous errors when page opens
    useEffect(() => {
        dispatch(clearEmailOtpError());
    }, [dispatch]);

    // Send OTP to current email
    const handleSendOTP = async () => {

        if (!currentEmail) {
            return;
        }

        try {

            await dispatch(
                sendEmailChangeOTP({
                    purpose: "current_email"
                })
            ).unwrap();

            // Navigate only when OTP is successfully sent
            navigate("/profile/change-email/verify-current", {
                state: {
                    email: currentEmail,
                },
            replace:true

            });

        } catch (error) {
            // Redux stores and displays the backend error
            console.error("Failed to send current email OTP:", error);
        }
    };

    // Get readable error message
    const getErrorMessage = (error) => {

        if (typeof error === "string") {
            return error;
        }

        if (error?.detail) {
            return error.detail;
        }

        if (error?.message) {
            return error.message;
        }

        if (error?.email?.[0]) {
            return error.email[0];
        }

        return "Something went wrong. Please try again.";
    };

    return (
        <div className="change-email-overlay">

            <div className="change-email-card">

                <button
                    type="button"
                    className="change-email-close"
                    onClick={() => navigate(-1)}
                    aria-label="Go back"
                >
                    <X size={20} />
                </button>

                <h2 className="change-email-heading">
                    Change Email Address
                </h2>

                <p className="change-email-description">
                    First, verify your current email address.
                </p>

                <div className="change-email-form">

                    <label className="change-email-label">
                        Current Email Address
                    </label>

                    <input
                        type="email"
                        className="change-email-input"
                        value={currentEmail}
                        readOnly
                    />

                    {emailOtpError && (
                        <p className="change-email-error">
                            {getErrorMessage(emailOtpError)}
                        </p>
                    )}

                    {!currentEmail && !profileLoading && (
                        <p className="change-email-error">
                            Unable to load your current email. Please refresh the page.
                        </p>
                    )}

                    <button
                        type="button"
                        className="change-email-button"
                        onClick={handleSendOTP}
                        disabled={
                            emailOtpLoading ||
                            profileLoading ||
                            !currentEmail
                        }
                    >
                        {emailOtpLoading ? "Sending OTP..." : "Send OTP"}
                    </button>

                </div>

            </div>

        </div>
    );
};

export default ChangeEmail;
