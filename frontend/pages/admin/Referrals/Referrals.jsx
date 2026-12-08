
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    fetchAdminReferrals,
    clearReferralErrors,
    clearReferralDetail,
    clearReferralUpdateSuccess,
    setReferralSearchQuery,
    setReferralCurrentPage,
} from "../../../features/adminfeatures/referralSlice";

import ReferralDetail from "./ReferralDetail";
import ReferralSetting from "./ReferralSetting";

import "./Referrals.css";


const PAGE_SIZE = 5;


const Referrals = () => {

    const dispatch = useDispatch();


    // REDUX STATE

    const {
        referrals,
        referralStats,

        totalCount,
        nextPage,
        previousPage,
        currentPage,
        searchQuery,

        listLoading,
        listError,
    } = useSelector((state) => state.adminReferrals);


    // MODAL STATE

    const [activeModal, setActiveModal] = useState(null);

    const [selectedReferralId, setSelectedReferralId] = useState(null);


    // FETCH REFERRALS

    useEffect(() => {

        dispatch(
            fetchAdminReferrals({
                page: currentPage,
                search: searchQuery,
            })
        );

    }, [dispatch, currentPage, searchQuery]);


    // CLEAR ERRORS WHEN COMPONENT UNMOUNTS

    useEffect(() => {

        return () => {

            dispatch(clearReferralErrors());
            dispatch(clearReferralDetail());
            dispatch(clearReferralUpdateSuccess());

        };

    }, [dispatch]);


    // CLOSE MODAL

    const handleCloseModal = () => {

        setActiveModal(null);

        setSelectedReferralId(null);

        dispatch(clearReferralDetail());
        dispatch(clearReferralErrors());
        dispatch(clearReferralUpdateSuccess());

    };


    // OPEN REFERRAL DETAILS

    const handleViewDetails = (id) => {

        setSelectedReferralId(id);

        setActiveModal("detail");

    };


    // OPEN REFERRAL SETTINGS

    const handleOpenSettings = () => {

        setActiveModal("settings");

    };


    // CLOSE MODAL USING ESCAPE KEY

    useEffect(() => {

        if (!activeModal) return;

        const handleEscape = (event) => {

            if (event.key === "Escape") {
                handleCloseModal();
            }

        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };

    }, [activeModal]);


    // SEARCH HANDLER

    const handleSearch = (event) => {

        dispatch(setReferralSearchQuery(event.target.value));

    };


    // PAGINATION HANDLERS

    const handlePrevious = () => {

        if (previousPage && currentPage > 1) {

            dispatch(setReferralCurrentPage(currentPage - 1));

        }

    };


    const handleNext = () => {

        if (nextPage) {

            dispatch(setReferralCurrentPage(currentPage + 1));

        }

    };


    // RETRY HANDLER

    const handleRetry = () => {

        dispatch(
            fetchAdminReferrals({
                page: currentPage,
                search: searchQuery,
            })
        );

    };


    // TOTAL PAGES

    const totalPages = Math.ceil(totalCount / PAGE_SIZE);


    // CURRENT PAGE RECORD RANGE

    const startIndex = totalCount === 0
        ? 0
        : (currentPage - 1) * PAGE_SIZE + 1;

    const endIndex = Math.min(
        currentPage * PAGE_SIZE,
        totalCount
    );


    // FORMAT DATE

    const formatDate = (date) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });

    };


    // FORMAT AMOUNT

    const formatAmount = (amount) => {

        return `₹${Number(amount || 0).toFixed(2)}`;

    };


    return (

        <>

            <div className="referral-page">


                {/* PAGE HEADER */}

                <div className="referral-header">

                    <div>

                        <h2>Referral Management</h2>

                        <p>
                            View and manage customer referral records.
                        </p>

                    </div>


                    <div className="referral-header-actions">

                        <button
                            className="referral-settings-btn"
                            onClick={handleOpenSettings}
                        >
                            Referral Settings
                        </button>

                    </div>

                </div>


                {/* REFERRAL STATISTICS */}

                <div className="referral-stats-container">

                    <div className="referral-stat-card">

                        <span>Total Referrals</span>

                        <strong>
                            {referralStats?.total_referrals || 0}
                        </strong>

                    </div>


                    <div className="referral-stat-card">

                        <span>Total Rewards Paid</span>

                        <strong>
                            {formatAmount(
                                referralStats?.total_rewards_paid
                            )}
                        </strong>

                    </div>


                    <div className="referral-stat-card">

                        <span>Total Referrers</span>

                        <strong>
                            {referralStats?.total_referrers || 0}
                        </strong>

                    </div>

                </div>


                {/* SEARCH */}

                <div className="referral-search-container">

                    <input
                        type="text"
                        className="referral-search-input"
                        placeholder="Search by name or email..."
                        value={searchQuery}
                        onChange={handleSearch}
                    />

                </div>


                {/* LOADING STATE */}

                {listLoading && (

                    <div className="referral-loading">
                        Loading referrals...
                    </div>

                )}


                {/* ERROR STATE */}

                {!listLoading && listError && (

                    <div className="referral-error">

                        <p>Failed to load referrals.</p>

                        <button onClick={handleRetry}>
                            Try Again
                        </button>

                    </div>

                )}


                {/* REFERRAL TABLE */}

                {!listLoading && !listError && (

                    <>

                        <div className="referral-table-container">

                            <table className="referral-table">

                                <thead>

                                    <tr>

                                        <th>Sl. No.</th>

                                        <th>Referral Code</th>

                                        <th>Referrer ID</th>

                                        <th>Referred User ID</th>

                                        <th>Referrer Reward</th>

                                        <th>Created Date</th>

                                        <th>Action</th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {referrals.length > 0 ? (

                                        referrals.map((referral, index) => (

                                            <tr key={referral.id}>

                                                <td>
                                                    {startIndex + index}
                                                </td>

                                                <td>

                                                    <span className="referral-code">
                                                        {referral.referral_code}
                                                    </span>

                                                </td>

                                                <td>
                                                    #{referral.referrer_user_id}
                                                </td>

                                                <td>
                                                    #{referral.referred_user_id}
                                                </td>

                                                <td>
                                                    {formatAmount(
                                                        referral.referrer_reward_amount
                                                    )}
                                                </td>

                                                <td>
                                                    {formatDate(referral.created_at)}
                                                </td>

                                                <td>

                                                    <button
                                                        className="referral-view-btn"
                                                        onClick={() =>
                                                            handleViewDetails(referral.id)
                                                        }
                                                    >
                                                        View Details
                                                    </button>

                                                </td>

                                            </tr>

                                        ))

                                    ) : (

                                        <tr>

                                            <td
                                                colSpan="7"
                                                className="referral-empty"
                                            >
                                                {searchQuery
                                                    ? "No matching referral records found."
                                                    : "No referral records found."
                                                }
                                            </td>

                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>


                        {/* PAGINATION */}

                        {totalCount > 0 && (

                            <div className="referral-pagination">

                                <span>

                                    Showing {startIndex} - {endIndex} of {totalCount}

                                </span>


                                <div className="referral-pagination-actions">

                                    <button
                                        onClick={handlePrevious}
                                        disabled={!previousPage || listLoading}
                                    >
                                        Previous
                                    </button>


                                    <span>
                                        Page {currentPage} of {totalPages}
                                    </span>


                                    <button
                                        onClick={handleNext}
                                        disabled={!nextPage || listLoading}
                                    >
                                        Next
                                    </button>

                                </div>

                            </div>

                        )}

                    </>

                )}

            </div>


            {/* MODAL USING CREATE PORTAL */}

            {activeModal && createPortal(

                <div
                    className="referral-modal-overlay"
                    onClick={handleCloseModal}
                >

                    <div
                        className={`referral-modal-content ${
                            activeModal === "detail"
                                ? "referral-detail-modal"
                                : "referral-settings-modal"
                        }`}
                        onClick={(event) => event.stopPropagation()}
                    >

                        {/* CLOSE BUTTON */}

                        <button
                            type="button"
                            className="referral-modal-close"
                            onClick={handleCloseModal}
                            aria-label="Close modal"
                        >
                            ×
                        </button>


                        {/* REFERRAL DETAIL MODAL */}

                        {activeModal === "detail" && (

                            <ReferralDetail
                                id={selectedReferralId}
                                onBack={handleCloseModal}
                            />

                        )}


                        {/* REFERRAL SETTINGS MODAL */}

                        {activeModal === "settings" && (

                            <ReferralSetting
                                onBack={handleCloseModal}
                            />

                        )}

                    </div>

                </div>,

                document.body

            )}

        </>

    );

};


export default Referrals;
