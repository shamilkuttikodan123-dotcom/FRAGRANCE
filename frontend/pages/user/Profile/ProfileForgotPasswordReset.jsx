
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Eye,EyeOff } from "lucide-react";
import {
    resetProfilePassword,
    clearPasswordError
} from "../../../features/user/profileSlice";

import "./ProfileForgotPasswordReset.css";

function ProfileForgotPasswordReset() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        profileResetLoading,
        profileResetError
    } = useSelector((state) => state.profile);


    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [successMessage, setSuccessMessage] = useState("");
    const [validationError, setValidationError] = useState("");


    // Clear previous errors
    useEffect(() => {

        dispatch(clearPasswordError());

    }, [dispatch]);


    // Error message handling
    const getErrorMessage = (error) => {

        if (typeof error === "string") {
            return error;
        }

        return (
            error?.detail ||
            error?.message ||
            error?.new_password?.[0] ||
            error?.confirm_password?.[0] ||
            error?.errors?.new_password?.[0] ||
            error?.errors?.confirm_password?.[0] ||
            error?.non_field_errors?.[0] ||
            "Something went wrong. Please try again."
        );
    };


    // Reset Password
    const handleResetPassword = async (e) => {

        e.preventDefault();

        setValidationError("");
        setSuccessMessage("");

        if (!newPassword || !confirmPassword) {
            setValidationError("Please fill in all fields.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setValidationError("Passwords do not match.");
            return;
        }

        try {

            await dispatch(
                resetProfilePassword({
                    new_password: newPassword,
                    confirm_password: confirmPassword
                })
            ).unwrap();

            setNewPassword("");
            setConfirmPassword("");

            setSuccessMessage("Password reset successfully!");

            setTimeout(() => {
                navigate("/profile", { replace: true });
            }, 1500);

        } catch (error) {

            console.log(error);
        }
    };


    return (

        <div className="pfr-overlay">

            <div className="pfr-card">

                <div className="pfr-container">

                    <h2>Reset Password</h2>

                    <p>
                        Create a new password for your account.
                    </p>


                    <form onSubmit={handleResetPassword}>

                        {/* New Password */}

                        <label>New Password</label>

                        <div className="pfr-input-wrapper">

                            <input
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                placeholder="Enter new password"
                                onChange={(e) => setNewPassword(e.target.value)}
                            />

                          <button
                            type="button"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            className="pfr-toggle-btn"
                            aria-label={showNewPassword ? "Hide password" : "Show password"}
                        >
                            {showNewPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                        </button>
                        </div>


                        {/* Confirm Password */}

                        <label>Confirm Password</label>

                        <div className="pfr-input-wrapper">

                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                placeholder="Confirm new password"
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />

                                            <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="pfr-toggle-btn"
                                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                    >
                                        {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                    </button>

                        </div>


                        {/* Validation Error */}

                        {validationError && (
                            <p className="pfr-error-message">
                                {validationError}
                            </p>
                        )}


                        {/* Backend Error */}

                        {profileResetError && (
                            <p className="pfr-error-message">
                                {getErrorMessage(profileResetError)}
                            </p>
                        )}


                        {/* Success Message */}

                        {successMessage && (
                            <p className="pfr-success-message">
                                {successMessage}
                            </p>
                        )}


                        <button
                            type="submit"
                            disabled={profileResetLoading}
                        >
                            {profileResetLoading
                                ? "Resetting..."
                                : "Reset Password"
                            }
                        </button>

                    </form>


                    <button
                        type="button"
                        className="pfr-forgot-password-back"
                        onClick={() => navigate("/profile")}
                    >
                        Back to Profile
                    </button>

                </div>

            </div>

        </div>

    );

}

export default ProfileForgotPasswordReset;
