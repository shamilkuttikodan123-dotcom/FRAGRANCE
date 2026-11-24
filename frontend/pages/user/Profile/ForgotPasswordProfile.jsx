
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchProfile,
    sendProfileForgotPasswordOTP,
    clearPasswordError
} from "../../../features/user/profileSlice";

import "./ForgotPasswordProfile.css";

function ForgotPasswordProfile() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        profile,
        profileLoading,
        profileError,
        profileForgotLoading,
        profileForgotError
    } = useSelector((state) => state.profile);


    // Fetch logged-in user's profile
    useEffect(() => {

        dispatch(clearPasswordError());
        dispatch(fetchProfile());

    }, [dispatch]);


    // Get registered email
    const email = profile?.email || "";


    // Send OTP
    const handleSendOTP = async (e) => {

        e.preventDefault();

        if (!email || profileForgotLoading) {
            return;
        }

        try {

            const result = await dispatch(
                sendProfileForgotPasswordOTP()
            ).unwrap();
            const timerKey = `otp_resend_expiry_${email}_profile_forgot_password`;

                const expiryTime = Date.now() + 25 * 1000;

                localStorage.setItem(timerKey, expiryTime);

            // Navigate after successful OTP sending
            navigate("/profile/forgot-password/verify", {
                state: {
                    email: email
                }
            });

        } catch (error) {

            console.log(error);
        }
    };


    // Error message handling
    const getErrorMessage = (error) => {

        if (typeof error === "string") {
            return error;
        }

        return (
            error?.detail ||
            error?.message ||
            error?.email?.[0] ||
            error?.errors?.email?.[0] ||
            error?.non_field_errors?.[0] ||
            "Something went wrong. Please try again."
        );
    };


    return (

        <div className="password-popup-overlay">

            <div className="password-popup-card">

                <div className="forgot-profile-container">

                    <h2>Forgot Password</h2>

                    <p>
                        Enter your registered email address.
                        We will send you a verification code.
                    </p>


                    <form onSubmit={handleSendOTP}>

                        {/* Registered Email */}

                        <label>Email Address</label>

                        <input
                            type="email"
                            value={email}
                            readOnly
                            placeholder={
                                profileLoading
                                    ? "Loading email..."
                                    : "Email address not found"
                            }
                        />


                        {/* Profile Fetch Error */}

                        {profileError && (
                            <p className="error-message">
                                {typeof profileError === "string"
                                    ? profileError
                                    : profileError?.detail ||
                                      profileError?.message ||
                                      "Failed to fetch profile."
                                }
                            </p>
                        )}


                        {/* Send OTP Error */}

                        {profileForgotError && (
                            <p className="error-message">
                                {getErrorMessage(profileForgotError)}
                            </p>
                        )}


                        {/* Send OTP Button */}

                        <button
                            type="submit"
                            disabled={
                                profileLoading ||
                                profileForgotLoading ||
                                !email
                            }
                        >
                            {profileForgotLoading
                                ? "Sending..."
                                : "Send OTP"
                            }
                        </button>

                    </form>


                    {/* Back to Change Password */}

                    <button
                        type="button"
                        className="forgot-password-back"
                        onClick={() => navigate("/profile/change-password")}
                    >
                        Back to Change Password
                    </button>

                </div>

            </div>

        </div>

    );
}

export default ForgotPasswordProfile;
