
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    fetchAdminReferralDetail,
    clearReferralDetail,
} from "../../../features/adminfeatures/referralSlice";

import "./ReferralDetail.css";


const ReferralDetail = ({ id, onBack }) => {

    const dispatch = useDispatch();


    // REDUX STATE

    const {
        referralDetail,
        detailLoading,
        detailError,
    } = useSelector((state) => state.adminReferrals);


    // FETCH REFERRAL DETAILS

    useEffect(() => {

        if (id) {
            dispatch(fetchAdminReferralDetail(id));
        }

        return () => {
            dispatch(clearReferralDetail());
        };

    }, [dispatch, id]);


    // FORMAT DATE

    const formatDate = (date) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });

    };


    // FORMAT AMOUNT

    const formatAmount = (amount) => {

        return `₹${Number(amount || 0).toFixed(2)}`;

    };


    // LOADING STATE

    if (detailLoading) {

        return (

            <div className="referral-detail-page">

                <div className="referral-detail-loading">
                    Loading referral details...
                </div>

            </div>

        );

    }


    // ERROR STATE

    if (detailError) {

        return (

            <div className="referral-detail-page">

                <div className="referral-detail-error">

                    <p>Failed to load referral details.</p>

                    <button
                        onClick={() =>
                            dispatch(fetchAdminReferralDetail(id))
                        }
                    >
                        Try Again
                    </button>

                    <button onClick={onBack}>
                        Back to Referrals
                    </button>

                </div>

            </div>

        );

    }


    // EMPTY STATE

    if (!referralDetail) {
        return null;
    }


    const referral = referralDetail;


    return (

        <div className="referral-detail-page">


            {/* HEADER */}

            <div className="referral-detail-header">

                <div>

                    <button
                        className="referral-back-btn"
                        onClick={onBack}
                    >
                        ← Back to Referrals
                    </button>

                    <h2>Referral Details</h2>

                    <p>
                        View complete referral and reward information.
                    </p>

                </div>


                <div className="referral-detail-code">

                    <span>Referral Code</span>

                    <strong>
                        {referral.referral_code || "N/A"}
                    </strong>

                </div>

            </div>


            {/* USER DETAILS */}

            <div className="referral-users-grid">


                {/* REFERRER DETAILS */}

                <div className="referral-user-card">

                    <h3>Referrer Details</h3>


                    <div className="referral-info-row">

                        <span>User ID</span>

                        <strong>
                            #{referral.referrer_user_id ?? "N/A"}
                        </strong>

                    </div>


                    <div className="referral-info-row">

                        <span>Full Name</span>

                        <strong>
                            {referral.referrer_full_name || "N/A"}
                        </strong>

                    </div>


                    <div className="referral-info-row">

                        <span>Email</span>

                        <strong>
                            {referral.referrer_email || "N/A"}
                        </strong>

                    </div>

                </div>


                {/* REFERRED USER DETAILS */}

                <div className="referral-user-card">

                    <h3>Referred User Details</h3>


                    <div className="referral-info-row">

                        <span>User ID</span>

                        <strong>
                            #{referral.referred_user_id ?? "N/A"}
                        </strong>

                    </div>


                    <div className="referral-info-row">

                        <span>Full Name</span>

                        <strong>
                            {referral.referred_user_full_name || "N/A"}
                        </strong>

                    </div>


                    <div className="referral-info-row">

                        <span>Email</span>

                        <strong>
                            {referral.referred_user_email || "N/A"}
                        </strong>

                    </div>

                </div>

            </div>


            {/* REWARD DETAILS */}

            <div className="referral-rewards-section">

                <h3>Reward Details</h3>


                <div className="referral-rewards-grid">


                    {/* REFERRER REWARD */}

                    <div className="referral-reward-card">

                        <h4>Referrer Reward</h4>

                        <strong className="referral-reward-amount">
                            {formatAmount(
                                referral.referrer_reward_amount
                            )}
                        </strong>


                        <div className="referral-info-row">

                            <span>Reward Status</span>

                            <span
                                className={`referral-status ${
                                    referral.referrer_rewarded
                                        ? "success"
                                        : "pending"
                                }`}
                            >
                                {referral.referrer_rewarded
                                    ? "Credited"
                                    : "Not Credited"}
                            </span>

                        </div>

                    </div>




                </div>

            </div>


            {/* REFERRAL INFORMATION */}

            <div className="referral-general-card">

                <h3>Referral Information</h3>


                <div className="referral-info-row">

                    <span>Referral ID</span>

                    <strong>
                        #{referral.id}
                    </strong>

                </div>


                <div className="referral-info-row">

                    <span>Created Date</span>

                    <strong>
                        {formatDate(referral.created_at)}
                    </strong>

                </div>

            </div>

        </div>

    );

};


export default ReferralDetail;
