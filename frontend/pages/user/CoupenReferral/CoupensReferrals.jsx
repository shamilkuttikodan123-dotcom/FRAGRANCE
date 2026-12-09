
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
    Ticket,
    Copy,
    Check,
    CalendarDays,
    Percent,
    IndianRupee,
    Users,
    Gift,
    UserPlus,
    Wallet,
    Search,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    
} from "lucide-react";

import { fetchUserCoupons } from "../../../features/user/couponSlice";
import { fetchUserReferrals } from "../../../features/user/referralSlice";

import "./CoupensReferrals.css";


function CoupensReferrals() {

    const dispatch = useDispatch();


    // ==========================================
    // REDUX - COUPONS
    // ==========================================

    const {
        coupons,
        loading: couponLoading,
        error: couponError
    } = useSelector((state) => state.userCoupons);


    // ==========================================
    // REDUX - REFERRALS
    // ==========================================

    const {
        referrals,
        isEnabled,
        referralCode,
        referrerReward,
        totalReferrals,
        remainingReferrals,
        totalRewardsEarned,
        maxReferralsPerUser,
        totalCount,
        currentPage,
        nextPage,
        previousPage,
        loading: referralLoading,
        error: referralError
    } = useSelector((state) => state.userReferral);


    // ==========================================
    // LOCAL STATES
    // ==========================================

    const [activeTab, setActiveTab] = useState("coupons");

    const [copiedCoupon, setCopiedCoupon] = useState(null);

    const [copiedReferral, setCopiedReferral] = useState("");

    const [copyError, setCopyError] = useState("");

    const [referralSearch, setReferralSearch] = useState("");


    // ==========================================
    // INITIAL FETCH
    // ==========================================

    useEffect(() => {

        dispatch(fetchUserCoupons());

        dispatch(fetchUserReferrals({
            page: 1,
            search: ""
        }));

    }, [dispatch]);


    // ==========================================
    // REFERRAL SEARCH
    // ==========================================

    useEffect(() => {

        if (activeTab !== "referrals") {
            return;
        }

        const timer = setTimeout(() => {

            dispatch(fetchUserReferrals({
                page: 1,
                search: referralSearch
            }));

        }, 400);

        return () => clearTimeout(timer);

    }, [referralSearch, activeTab, dispatch]);


    // ==========================================
    // COUPON STATUS
    // ==========================================

    const getCouponStatus = (coupon) => {

        if (coupon.is_expired) {
            return {
                label: "Expired",
                className: "expired"
            };
        }

        if (coupon.is_used) {
            return {
                label: "Used",
                className: "used"
            };
        }

        if (coupon.remaining_uses === 0) {
            return {
                label: "Fully Used",
                className: "fully-used"
            };
        }

        return {
            label: "Available",
            className: "available"
        };

    };


    // ==========================================
    // COPY COUPON CODE
    // ==========================================

    const handleCopyCouponCode = async (coupon) => {

        try {

            await navigator.clipboard.writeText(
                coupon.coupon_code
            );

            setCopiedCoupon(coupon.id);
            setCopyError("");

            setTimeout(() => {
                setCopiedCoupon(null);
            }, 2000);

        } catch (error) {

            setCopyError(
                "Unable to copy coupon code. Please copy it manually."
            );

        }

    };


    // ==========================================
    // COPY REFERRAL CODE
    // ==========================================

    const handleCopyReferralCode = async () => {

        try {

            await navigator.clipboard.writeText(referralCode);

            setCopiedReferral("code");
            setCopyError("");

            setTimeout(() => {
                setCopiedReferral("");
            }, 2000);

        } catch (error) {

            setCopyError(
                "Unable to copy referral code. Please copy it manually."
            );

        }

    };



    // ==========================================
    // FORMAT DATE
    // ==========================================

    const formatDate = (date) => {

        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    };


    // ==========================================
    // REFERRAL PAGINATION
    // ==========================================

    const handleReferralPageChange = (page) => {

        dispatch(fetchUserReferrals({
            page,
            search: referralSearch
        }));

    };


    // ==========================================
    // COUPON RETRY
    // ==========================================

    const handleCouponRetry = () => {

        dispatch(fetchUserCoupons());

    };


    // ==========================================
    // REFERRAL RETRY
    // ==========================================

    const handleReferralRetry = () => {

        dispatch(fetchUserReferrals({
            page: currentPage,
            search: referralSearch
        }));

    };


    // ==========================================
    // COUPONS SECTION
    // ==========================================

    const renderCoupons = () => {

        if (couponLoading) {

            return (
                <div className="user-coupons-loading">
                    <div className="coupon-loader"></div>
                    <p>Loading available coupons...</p>
                </div>
            );

        }


        if (couponError) {

            return (
                <div className="user-coupons-message">

                    <p>{couponError}</p>

                    <button
                        type="button"
                        onClick={handleCouponRetry}
                    >
                        Try Again
                    </button>

                </div>
            );

        }


        return (

            <>

                {/* COUPON COUNT */}

                <div className="user-coupons-count">

                    <Ticket size={17} />

                    <span>
                        {coupons.length} Coupons Available
                    </span>

                </div>


                {/* EMPTY STATE */}

                {coupons.length === 0 ? (

                    <div className="user-coupons-empty">

                        <div className="user-coupons-empty-icon">
                            <Ticket size={38} />
                        </div>

                        <h3>No Coupons Available</h3>

                        <p>
                            There are no coupons available at the moment.
                            Please check again later.
                        </p>

                    </div>

                ) : (

                    /* COUPON GRID */

                    <div className="user-coupons-grid">

                        {coupons.map((coupon) => {

                            const couponStatus = getCouponStatus(coupon);

                            const isAvailable =
                                couponStatus.className === "available";

                            const isCopied =
                                copiedCoupon === coupon.id;

                            return (

                                <div
                                    className={`user-coupon-card ${couponStatus.className}`}
                                    key={coupon.id}
                                >

                                    {/* CARD TOP */}

                                    <div className="user-coupon-card-top">

                                        <div className="user-coupon-discount-icon">

                                            {coupon.discount_type === "percentage" ? (
                                                <Percent size={23} />
                                            ) : (
                                                <IndianRupee size={23} />
                                            )}

                                        </div>

                                        <span
                                            className={`user-coupon-status ${couponStatus.className}`}
                                        >
                                            {couponStatus.label}
                                        </span>

                                    </div>


                                    {/* DISCOUNT */}

                                    <div className="user-coupon-discount">

                                        <h3>

                                            {coupon.discount_type === "percentage"
                                                ? `${coupon.discount_value}% OFF`
                                                : `₹${coupon.discount_value} OFF`
                                            }

                                        </h3>

                                        <p>
                                            {coupon.description ||
                                                "Special discount on your purchase."}
                                        </p>

                                    </div>


                                    {/* COUPON CODE */}

                                    <div className="user-coupon-code-section">

                                        <div className="user-coupon-code">

                                            <span>COUPON CODE</span>

                                            <strong>
                                                {coupon.coupon_code}
                                            </strong>

                                        </div>

                                        <button
                                            type="button"
                                            className="user-coupon-copy-btn"
                                            onClick={() => handleCopyCouponCode(coupon)}
                                            disabled={!isAvailable}
                                            title={
                                                isAvailable
                                                    ? "Copy coupon code"
                                                    : "This coupon is not available"
                                            }
                                        >

                                            {isCopied ? (
                                                <>
                                                    <Check size={16} />
                                                    
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={16} />
                                                  
                                                </>
                                            )}

                                        </button>

                                    </div>


                                    {/* CARD FOOTER */}

                                    <div className="user-coupon-footer">

                                        <div className="user-coupon-expiry">

                                            <CalendarDays size={15} />

                                            <span>
                                                Expires: {formatDate(coupon.expiry_date)}
                                            </span>

                                        </div>

                                        {coupon.remaining_uses !== null && (
                                            <span className="user-coupon-remaining">
                                                {coupon.remaining_uses} uses left
                                            </span>
                                        )}

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                )}

            </>

        );

    };


    // ==========================================
    // REFERRAL SECTION
    // ==========================================

    const renderReferrals = () => {

        if (referralLoading) {

            return (
                <div className="user-referral-loading">
                    <div className="coupon-loader"></div>
                    <p>Loading referral details...</p>
                </div>
            );

        }


        if (referralError) {

            return (
                <div className="user-referral-message">

                    <p>{referralError}</p>

                    <button
                        type="button"
                        onClick={handleReferralRetry}
                    >
                        Try Again
                    </button>

                </div>
            );

        }


        if (!isEnabled) {

            return (

                <div className="user-referral-disabled">

                    <div className="user-referral-disabled-icon">
                        <Gift size={38} />
                    </div>

                    <h3>Referral Program Unavailable</h3>

                    <p>
                        Our referral program is currently unavailable.
                        Please check again later.
                    </p>

                </div>

            );

        }


        return (

            <div className="user-referral-content">


                {/* REFERRAL CODE CARD */}

                <div className="user-referral-code-card">

                    <div className="user-referral-code-info">

                        <div className="user-referral-icon">
                            <Gift size={25} />
                        </div>

                        <div>

                            <span>Your Referral Code</span>

                            <h3>{referralCode || "Not Available"}</h3>

                        </div>

                    </div>


                    <div className="user-referral-code-actions">

                        <button
                            type="button"
                            onClick={handleCopyReferralCode}
                            disabled={!referralCode}
                        >

                            {copiedReferral === "code" ? (
                                <>
                                    <Check size={16} />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy size={16} />
                                    Copy Code
                                </>
                            )}

                        </button>


                      

                    </div>

                    <p className="user-referral-code-description">
                        Share your referral code with friends.
                        They can enter it after creating their account.
                    </p>

                </div>


                {/* REFERRAL REWARD INFO */}

               <div className="user-referral-bottom-info">
                <Gift size={17}/>

                <div className="user-referral-code-description">
                    Share your referral code with friends and earn rewards of{" "}
                    <strong>₹{referrerReward}</strong>
                </div>

                <div className="user-referal-reward-policy">
                    <ShieldCheck size={17} />
                    <span>
                        <strong>Reward Policy:</strong> When someone creates an
                        account using your referral code, ₹{referrerReward}
                        will be credited to your wallet immediately after
                        successful registration.
                    </span>
                </div>

            </div>


                {/* REFERRAL STATISTICS */}

                <div className="user-referral-stats">

                    <div className="user-referral-stat-card">

                        <div className="user-referral-stat-icon">
                            <Users size={22} />
                        </div>

                        <div>

                            <span>Total Referrals</span>

                            <h3>{totalReferrals}</h3>

                        </div>

                    </div>


                    <div className="user-referral-stat-card">

                        <div className="user-referral-stat-icon">
                            <UserPlus size={22} />
                        </div>

                        <div>

                            <span>Remaining Referrals</span>

                            <h3>{remainingReferrals}</h3>

                        </div>

                    </div>


                    <div className="user-referral-stat-card">

                        <div className="user-referral-stat-icon">
                            <Wallet size={22} />
                        </div>

                        <div>

                            <span>Rewards Earned</span>

                            <h3>₹{totalRewardsEarned}</h3>

                        </div>

                    </div>

                </div>


                {/* REFERRAL HISTORY */}

                <div className="user-referral-history">

                    <div className="user-referral-history-header">

                        <div>

                            <h3>Referral History</h3>

                            <p>
                                Track the friends who joined using your referral code.
                            </p>

                        </div>

                        <span className="user-referral-total-count">
                            {totalCount} Referrals
                        </span>

                    </div>


                    {/* SEARCH */}

                    <div className="user-referral-search">

                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search by referred user's email..."
                            value={referralSearch}
                            onChange={(e) => setReferralSearch(e.target.value)}
                        />

                    </div>


                    {/* EMPTY HISTORY */}

                    {referrals.length === 0 ? (

                        <div className="user-referral-empty">

                            <div className="user-referral-empty-icon">
                                <Users size={34} />
                            </div>

                            <h3>
                                {referralSearch
                                    ? "No Matching Referrals"
                                    : "No Referrals Yet"
                                }
                            </h3>

                            <p>
                                {referralSearch
                                    ? "No referral history matches this email."
                                    : "Share your referral code with friends to start earning rewards."
                                }
                            </p>

                        </div>

                    ) : (

                        /* HISTORY TABLE */

                        <div className="user-referral-table-wrapper">

                            <table className="user-referral-table">

                                <thead>

                                    <tr>
                                        <th>Referred User</th>
                                        <th>Joined Date</th>
                                        <th>Reward</th>
                                        <th>Reward Status</th>
                                    </tr>

                                </thead>


                                <tbody>

                                    {referrals.map((referral) => (

                                        <tr key={referral.id}>

                                            <td>
                                                <span className="user-referral-email">
                                                    {referral.referred_user_email}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(referral.joined_at)}
                                            </td>

                                            <td>
                                                <strong className="user-referral-reward-amount">
                                                    ₹{referral.reward_amount}
                                                </strong>
                                            </td>

                                            <td>

                                                <span
                                                    className={`user-referral-status ${
                                                        referral.reward_status === "Credited"
                                                            ? "credited"
                                                            : "pending"
                                                    }`}
                                                >

                                                    {referral.reward_status}

                                                </span>

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}


                    {/* PAGINATION */}


                        <div className="user-referral-pagination">

                            <button
                                type="button"
                                disabled={!previousPage}
                                onClick={() => handleReferralPageChange(currentPage - 1)}
                            >
                                <ChevronLeft size={17} />
                                Previous
                            </button>


                            <span>
                                Page {currentPage} of {Math.ceil(totalCount / 5)}
                            </span>


                            <button
                                type="button"
                                disabled={!nextPage}
                                onClick={() => handleReferralPageChange(currentPage + 1)}
                            >
                                Next
                                <ChevronRight size={17} />
                            </button>

                        </div>

                    

                </div>

            </div>

        );

    };


    // ==========================================
    // MAIN UI
    // ==========================================

    return (

        <div className="user-coupons-page">
            

        {/* BREADCRUMB */}
        <div className="user-coupons-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span className="current">Coupons & Referrals</span>
        </div>

            {/* PAGE HEADER */}

            <div className="user-coupons-header">

                <div className="user-coupons-heading-icon">
                    <Ticket size={25} />
                </div>

                <div>

                    <h2>Coupons & Referrals</h2>

                    <p>
                        Manage your offers and earn rewards by inviting friends.
                    </p>

                </div>

            </div>


            {/* TABS */}

            <div className="user-coupons-tabs">

                <button
                    type="button"
                    className={activeTab === "coupons" ? "active" : ""}
                    onClick={() => setActiveTab("coupons")}
                >
                    <Ticket size={18} />
                    My Coupons
                </button>


                <button
                    type="button"
                    className={activeTab === "referrals" ? "active" : ""}
                    onClick={() => setActiveTab("referrals")}
                >
                    <Users size={18} />
                    My Referrals
                </button>

            </div>


            {/* COPY ERROR */}

            {copyError && (

                <div className="coupon-copy-error">
                    {copyError}
                </div>

            )}


            {/* ACTIVE SECTION */}

            {activeTab === "coupons" && renderCoupons()}

            {activeTab === "referrals" && renderReferrals()}


        </div>

    );

}

export default CoupensReferrals;
