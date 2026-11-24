
import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import "./ChangePassword.css";

import {
    changePassword,
    clearPasswordError
} from "../../../features/user/profileSlice";

import { Eye, EyeOff, ArrowLeft } from "lucide-react";

function ChangePassword() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { passwordLoading, passwordError } = useSelector(
        (state) => state.profile
    );

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [success, setSuccess] = useState("");

    // Clear previous errors when page opens
    useEffect(() => {
        dispatch(clearPasswordError());
    }, [dispatch]);

    // Navigate back
    const handleBack = () => {
        dispatch(clearPasswordError());
        navigate("/profile");
    };

    // Handle password submission
    const handleSubmit = async (e) => {

        e.preventDefault();

        const passwordData = {
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword
        };

        try {

            const result = await dispatch(
                changePassword(passwordData)
            ).unwrap();

            setSuccess(
                result.message || "Password changed successfully."
            );

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            // Navigate after success
            setTimeout(() => {
                navigate("/profile");
            }, 1000);

        } catch (error) {

            console.log(error);
        }
    };

    return (

        <div className="change-password-page">

            <div className="change-password-card">

                {/* Back Button */}
                <button
                    type="button"
                    className="change-password-back"
                    onClick={handleBack}
                >
                    <ArrowLeft size={18} />
                    Back to Profile
                </button>

                <div className="change-password-container">

                    <h2>Change Password</h2>

                    <p className="change-password-description">
                        Update your password to keep your account secure.
                    </p>

                    <form onSubmit={handleSubmit}>

                        {/* Current Password */}
                        <div>
                            <label>Current Password</label>

                            <div className="password-input-wrapper">

                                <input
                                    type={showCurrentPassword ? "text" : "password"}
                                    value={currentPassword}
                                    onChange={(e) => {
                                        setCurrentPassword(e.target.value);
                                        dispatch(clearPasswordError());
                                    }}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-eye-button"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                >
                                    {showCurrentPassword
                                        ? <Eye size={20} />
                                        : <EyeOff size={20} />
                                    }
                                </button>

                            </div>
                        </div>

                        {passwordError?.current_password && (
                            <p className="error-message">
                                {passwordError.current_password[0]}
                            </p>
                        )}

                        {/* Forgot Password */}
                        <div className="forgot-password-link">

                            <button
                                type="button"
                                onClick={() => navigate("/profile/forgot-password")}
                            >
                                Forgot Password?
                            </button>

                        </div>

                        {/* New Password */}
                        <div>
                            <label>New Password</label>

                            <div className="password-input-wrapper">

                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    value={newPassword}
                                    onChange={(e) => {
                                        setNewPassword(e.target.value);
                                        dispatch(clearPasswordError());
                                    }}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-eye-button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                >
                                    {showNewPassword
                                        ? <Eye size={20} />
                                        : <EyeOff size={20} />
                                    }
                                </button>

                            </div>
                        </div>

                        {passwordError?.new_password && (
                            <p className="error-message">
                                {passwordError.new_password[0]}
                            </p>
                        )}

                        {/* Confirm Password */}
                        <div>
                            <label>Confirm New Password</label>

                            <div className="password-input-wrapper">

                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        dispatch(clearPasswordError());
                                    }}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-eye-button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    {showConfirmPassword
                                        ? <Eye size={20} />
                                        : <EyeOff size={20} />
                                    }
                                </button>

                            </div>
                        </div>

                        {passwordError?.confirm_password && (
                            <p className="error-message">
                                {passwordError.confirm_password[0]}
                            </p>
                        )}

                        {/* Success */}
                        {success && (
                            <p className="success-message">
                                {success}
                            </p>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={passwordLoading}
                        >
                            {passwordLoading
                                ? "Updating..."
                                : "Update Password"}
                        </button>

                    </form>

                </div>

            </div>

        </div>
    );
}

export default ChangePassword;
