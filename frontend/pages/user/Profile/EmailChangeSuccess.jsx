
import React from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import "./EnterChangeSuccess.css";

const EmailChangeSuccess = () => {

    const navigate = useNavigate();
    const location = useLocation();

    const { profile } = useSelector((state) => state.profile);

    // Get updated email
    const updatedEmail =
        profile?.email ||
        location.state?.email ||
        "";

    // Navigate back to profile
    const handleBackToProfile = () => {

        navigate("/profile", {
            replace: true
        });
    };

    return (

        <div className="change-email-overlay">

            <div className="change-email-card">

                <div className="change-email-success-icon">
                    ✓
                </div>

                <h2 className="change-email-heading">
                    Email Updated Successfully!
                </h2>

                <p className="change-email-description">
                    Your email address has been changed successfully.
                </p>

                <p className="change-email-text">
                    {updatedEmail}
                </p>

                <button
                    type="button"
                    onClick={handleBackToProfile}
                    className="change-email-button"
                >
                    Back to Profile
                </button>

            </div>

        </div>

    );
};

export default EmailChangeSuccess;
