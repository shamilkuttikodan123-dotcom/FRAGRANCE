
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    fetchAdminReferralSettings,
    updateAdminReferralSettings,
    clearReferralErrors,
    clearReferralUpdateSuccess,
} from "../../../features/adminfeatures/referralSlice";

import "./ReferralSetting.css";


const ReferralSetting = ({ onBack }) => {

    const dispatch = useDispatch();


    // REDUX STATE

    const {
        referralSettings,
        settingsLoading,
        settingsError,
        updateLoading,
        updateError,
        updateSuccess,
    } = useSelector((state) => state.adminReferrals);


    // FORM STATE

   const [formData, setFormData] = useState({
        is_enabled: true,
        referrer_reward: "",
        max_referrals_per_user: "",
    });

    // VALIDATION ERRORS

    const [validationErrors, setValidationErrors] = useState({});


    // FETCH SETTINGS

    useEffect(() => {

        dispatch(fetchAdminReferralSettings());

        return () => {

            dispatch(clearReferralErrors());
            dispatch(clearReferralUpdateSuccess());

        };

    }, [dispatch]);


    // POPULATE FORM WHEN SETTINGS LOAD

    useEffect(() => {

        if (referralSettings) {

            setFormData({
                is_enabled: referralSettings.is_enabled,
                referrer_reward: referralSettings.referrer_reward,
                max_referrals_per_user: referralSettings.max_referrals_per_user,
            });

        }

    }, [referralSettings]);


    // HANDLE INPUT CHANGE

    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setValidationErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        dispatch(clearReferralUpdateSuccess());

    };


    // ENABLE / DISABLE REFERRAL PROGRAM

    const handleToggle = () => {

        setFormData((prev) => ({
            ...prev,
            is_enabled: !prev.is_enabled,
        }));

        dispatch(clearReferralUpdateSuccess());

    };


    // FORM VALIDATION

    const validateForm = () => {

        const errors = {};


        // REFERRER REWARD

        if (
            formData.referrer_reward === "" ||
            !Number.isFinite(Number(formData.referrer_reward)) ||
            Number(formData.referrer_reward) < 0
        ) {

            errors.referrer_reward =
                "Enter a valid referrer reward amount.";

        }





        // MAXIMUM REFERRALS

        if (
            formData.max_referrals_per_user === "" ||
            !Number.isInteger(Number(formData.max_referrals_per_user)) ||
            Number(formData.max_referrals_per_user) < 1
        ) {

            errors.max_referrals_per_user =
                "Maximum referrals must be at least 1.";

        }


        setValidationErrors(errors);

        return Object.keys(errors).length === 0;

    };


    // SUBMIT SETTINGS

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (updateLoading) return;

        dispatch(clearReferralUpdateSuccess());

        if (!validateForm()) {
            return;
        }


        const settingsData = {

            is_enabled: formData.is_enabled,

            referrer_reward: Number(
                formData.referrer_reward
            ).toFixed(2),

          

            max_referrals_per_user: Number(
                formData.max_referrals_per_user
            ),

        };


        try {

            await dispatch(
                updateAdminReferralSettings(settingsData)
            ).unwrap();
            onBack()

        } catch (error) {

            // API error is handled by Redux.

        }

    };


    // FORMAT API ERROR

    const getErrorMessage = (error) => {

        if (!error) return "";

        if (typeof error === "string") {
            return error;
        }

        if (typeof error === "object") {

            return Object.entries(error)
                .map(([field, messages]) => {

                    const message = Array.isArray(messages)
                        ? messages.join(", ")
                        : String(messages);

                    return `${field}: ${message}`;

                })
                .join(" | ");

        }

        return "Unable to update referral settings.";

    };


    // LOADING STATE

    if (settingsLoading && !referralSettings) {

        return (

            <div className="referral-setting-page">

                <div className="referral-setting-loading">
                    Loading referral settings...
                </div>

            </div>

        );

    }


    // FETCH ERROR

    if (settingsError && !referralSettings) {

        return (

            <div className="referral-setting-page">

                <div className="referral-setting-error">

                    <p>Failed to load referral settings.</p>

                    <button
                        type="button"
                        onClick={() => {

                            dispatch(clearReferralErrors());

                            dispatch(fetchAdminReferralSettings());

                        }}
                    >
                        Try Again
                    </button>

                    <button
                        type="button"
                        onClick={onBack}
                    >
                        Back to Referrals
                    </button>

                </div>

            </div>

        );

    }


    return (

        <div className="referral-setting-page">


            {/* HEADER */}

            <div className="referral-setting-header">

                <div>

                    <button
                        type="button"
                        className="referral-back-btn"
                        onClick={onBack}
                    >
                        ← Back to Referrals
                    </button>

                    <h2>Referral Settings</h2>

                    <p>
                        Configure referral rewards and program availability.
                    </p>

                </div>

            </div>


            {/* SETTINGS FORM */}

            <form
                className="referral-setting-form"
                onSubmit={handleSubmit}
            >


                {/* REFERRAL PROGRAM STATUS */}

                <div className="referral-setting-card">

                    <div className="referral-setting-card-header">

                        <div>

                            <h3>Referral Program</h3>

                            <p>
                                Enable or disable the referral program for customers.
                            </p>

                        </div>


                        <button
                            type="button"
                            className={`referral-toggle ${
                                formData.is_enabled ? "active" : ""
                            }`}
                            onClick={handleToggle}
                            aria-label="Toggle referral program"
                            aria-pressed={formData.is_enabled}
                        >

                            <span></span>

                        </button>

                    </div>


                    <div className="referral-program-status">

                        <span
                            className={`referral-status-badge ${
                                formData.is_enabled
                                    ? "enabled"
                                    : "disabled"
                            }`}
                        >

                            {formData.is_enabled
                                ? "Enabled"
                                : "Disabled"}

                        </span>


                        <p>
                            {formData.is_enabled
                                ? "Customers can refer new users."
                                : "New referrals are currently disabled."}
                        </p>

                    </div>

                </div>


                {/* REWARD CONFIGURATION */}

                <div className="referral-setting-card">

                    <h3>Reward Configuration</h3>

                    <p className="referral-setting-description">
                        Set the wallet reward amount for the user who refers a new customer. 
                                           </p>


                    <div className="referral-setting-fields">


                        {/* REFERRER REWARD */}

                        <div className="referral-form-group">

                            <label htmlFor="referrer_reward">
                                Referrer Reward Amount (₹)
                            </label>

                            <input
                                type="number"
                                id="referrer_reward"
                                name="referrer_reward"
                                min="0"
                                step="0.01"
                                value={formData.referrer_reward}
                                onChange={handleChange}
                                placeholder="Enter referrer reward"
                                disabled={updateLoading}
                            />

                            {validationErrors.referrer_reward && (

                                <span className="referral-field-error">
                                    {validationErrors.referrer_reward}
                                </span>

                            )}

                            <small>
                                Reward credited to the existing user who refers someone.
                            </small>

                        </div>



                    </div>

                </div>


                {/* REFERRAL LIMIT */}

                <div className="referral-setting-card">

                    <h3>Referral Limit</h3>

                    <p className="referral-setting-description">
                        Set the maximum number of users one customer can refer.
                    </p>


                    <div className="referral-form-group referral-limit-group">

                        <label htmlFor="max_referrals_per_user">
                            Maximum Referrals Per User
                        </label>

                        <input
                            type="number"
                            id="max_referrals_per_user"
                            name="max_referrals_per_user"
                            min="1"
                            step="1"
                            value={formData.max_referrals_per_user}
                            onChange={handleChange}
                            placeholder="Enter maximum referrals"
                            disabled={updateLoading}
                        />

                        {validationErrors.max_referrals_per_user && (

                            <span className="referral-field-error">
                                {validationErrors.max_referrals_per_user}
                            </span>

                        )}

                        <small>
                            Maximum number of successful referrals allowed for one user.
                        </small>

                    </div>

                </div>


                {/* API ERROR */}

                {updateError && (

                    <div className="referral-setting-api-error">

                        {getErrorMessage(updateError)}

                    </div>

                )}


                {/* SUCCESS MESSAGE */}

                {updateSuccess && (

                    <div className="referral-setting-success">

                        Referral settings updated successfully.

                    </div>

                )}


                {/* ACTION BUTTONS */}

                <div className="referral-setting-actions">

                    <button
                        type="button"
                        className="referral-cancel-btn"
                        onClick={onBack}
                        disabled={updateLoading}
                    >
                        Cancel
                    </button>


                    <button
                        type="submit"
                        className="referral-save-btn"
                        disabled={updateLoading || settingsLoading}
                    >

                        {updateLoading
                            ? "Saving..."
                            : "Save Settings"}

                    </button>

                </div>

            </form>

        </div>

    );

};


export default ReferralSetting;
