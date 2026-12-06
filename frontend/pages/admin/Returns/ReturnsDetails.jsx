
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    fetchAdminReturnDetail,
    updateAdminReturnStatus,
    clearSelectedReturn,
    clearReturnError,
    clearReturnMessage,
} from "../../../features/adminfeatures/adminReturnSlice";
import "./ReturnsDetails.css";
import { useToast } from "../../../components/Home page/common/ToastContext";
import Loading from "../../../components/Home page/Loading";
const ReturnsDetails = () => {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { Id } = useParams();

    const { showToast } = useToast();



    // =========================================
    // REDUX STATE
    // =========================================

    const {
        selectedReturn,
        detailLoading,
        statusUpdateLoading,
        error,
        message,
    } = useSelector(
        (state) => state.adminReturns
    );


    // =========================================
    // FETCH RETURN DETAILS
    // =========================================

    useEffect(() => {

        dispatch(clearReturnError());

        dispatch(clearReturnMessage());

        dispatch(fetchAdminReturnDetail(Id));

        return () => {

            dispatch(clearSelectedReturn());

            dispatch(clearReturnError());

            dispatch(clearReturnMessage());

        };

    }, [dispatch, Id]);


    // =========================================
    // DATE FORMAT
    // =========================================

    const formatDate = (date) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            }
        );

    };


    // =========================================
    // STATUS CLASS
    // =========================================

    const getStatusClass = (status) => {

        switch (status) {

            case "Requested":
                return "return-detail-requested";

            case "Approved":
                return "return-detail-approved";

            case "Rejected":
                return "return-detail-rejected";

           
            default:
                return "";

        }

    };


// =========================================
// UPDATE RETURN STATUS
// =========================================

const handleStatusUpdate = async (newStatus) => {

    try {

        await dispatch(
            updateAdminReturnStatus({
                returnId: Id,
                return_status: newStatus,
            })
        ).unwrap();

        // SUCCESS MESSAGE

        const successMessages = {
            Approved: "Return request approved successfully.",
            Rejected: "Return request rejected successfully.",
        };

        showToast(
            successMessages[newStatus],
            "success"
        );

        // REFRESH RETURN DETAILS

        await dispatch(
            fetchAdminReturnDetail(Id)
        ).unwrap();

    } catch (error) {

        showToast(
            typeof error === "string"
                ? error
                : "Failed to update return status.",
            "error"
        );

    }

};

    // =========================================
    // BACK TO RETURNS
    // =========================================

    const handleBack = () => {

        navigate("/admin/returns");

    };


    // =========================================
    // LOADING STATE
    // =========================================

    if (detailLoading && !selectedReturn) {

        return (

            <Loading/>

        );

    }


    // =========================================
    // RETURN NOT FOUND
    // =========================================

    if (!selectedReturn && error) {

        return (

            <div className="return-detail-page">

                <div className="return-detail-error">

                    {error}

                </div>

                <button
                    type="button"
                    className="return-detail-back-btn"
                    onClick={handleBack}
                >

                    Back to Returns

                </button>

            </div>

        );

    }


    if (!selectedReturn) {

        return (

            <div className="return-detail-loading">

                No return details available.

            </div>

        );

    }


    // =========================================
    // RETURN DATA
    // =========================================

    const returnData = selectedReturn;

    const customer = returnData.user || {};

    const orderItem = returnData.order_item || {};

    const shippingAddress = returnData.shipping_address || {};

    const currentStatus = returnData.return_status;

   


    // =========================================
    // ALLOWED ACTIONS
    // =========================================

    const canApproveOrReject =
        currentStatus === "Requested";

   

    // =========================================
    // RENDER
    // =========================================

    return (

        <div className="return-detail-page">


            {/* =================================
                PAGE HEADER
            ================================= */}

            <div className="return-detail-header">

                <div>

                    <button
                        type="button"
                        className="return-detail-back-btn"
                        onClick={handleBack}
                    >

                        ← Back to Returns

                    </button>

                    <h2>Return Details</h2>

                    <p>
                        View and manage customer return request.
                    </p>

                </div>


                <div className="return-detail-header-status">

                    <span
                        className={`return-detail-status ${getStatusClass(currentStatus)}`}
                    >

                        {currentStatus}

                    </span>

                </div>

            </div>


            {/* =================================
                ERROR MESSAGE
            ================================= */}

            {error && (

                <div className="return-detail-error">

                    {error}

                </div>

            )}


            {/* =================================
                SUCCESS MESSAGE
            ================================= */}

            {message && (

                <div className="return-detail-success">

                    {message}

                </div>

            )}


            {/* =================================
                RETURN SUMMARY
            ================================= */}

            <div className="return-detail-summary">

                <div className="return-detail-card">

                    <span>Return ID</span>

                    <strong>
                        #{returnData.id}
                    </strong>

                </div>


                <div className="return-detail-card">

                    <span>Order Number</span>

                    <strong>
                        {returnData.order_number || "N/A"}
                    </strong>

                </div>


                <div className="return-detail-card">

                    <span>Return Quantity</span>

                    <strong>
                        {returnData.quantity}
                    </strong>

                </div>


                <div className="return-detail-card">

                    <span>Requested Date</span>

                    <strong>
                        {formatDate(returnData.requested_at)}
                    </strong>

                </div>

            </div>


            {/* =================================
                CUSTOMER DETAILS
            ================================= */}

            <div className="return-detail-section">

                <div className="return-detail-section-header">

                    <h3>Customer Details</h3>

                </div>


                <div className="return-detail-info-grid">

                    <div className="return-detail-info">

                        <span>Customer Name</span>

                        <strong>
                            {customer.full_name || "N/A"}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Email Address</span>

                        <strong>
                            {customer.email || "N/A"}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Phone Number</span>

                        <strong>
                            {customer.phone_number || "N/A"}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Order Number</span>

                        <strong>
                            {returnData.order_number || "N/A"}
                        </strong>

                    </div>

                </div>

            </div>





            {/* =================================
                SHIPPING ADDRESS
            ================================= */}

            <div className="return-detail-section return-detail-shipping-address">

                <div className="return-detail-section-header">

                    <h3>Shipping Address</h3>

                </div>

                <div className="return-detail-info-grid">

                    <div className="return-detail-info">

                        <span>full_name </span>

                        <strong>
                            {shippingAddress.full_name || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>Address Nickname</span>

                        <strong>
                            {shippingAddress.address_nickname || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>Phone Number</span>

                        <strong>
                            {shippingAddress.phone || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>Street Address</span>

                        <strong>
                            {shippingAddress.street_address || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>City</span>

                        <strong>
                            {shippingAddress.city || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>Postal Code</span>

                        <strong>
                            {shippingAddress.postal_code || "N/A"}
                        </strong>

                    </div>

                    <div className="return-detail-info">

                        <span>Country</span>

                        <strong>
                            {shippingAddress.country || "N/A"}
                        </strong>

                    </div>

                </div>

            </div>


            {/* =================================
                PRODUCT DETAILS
            ================================= */}

            <div className="return-detail-section">

                <div className="return-detail-section-header">

                    <h3>Returned Product</h3>

                </div>


                <div className="return-detail-product">


                    {/* PRODUCT IMAGE */}

                    <div className="return-detail-product-image">

                        {orderItem.product_image ? (

                            <img
                                src={orderItem.product_image}
                                alt={orderItem.product_name}
                            />

                        ) : (

                            <div className="return-detail-no-image">

                                No Image

                            </div>

                        )}

                    </div>


                    {/* PRODUCT INFORMATION */}

                    <div className="return-detail-product-content">

                        <h4>
                            {orderItem.product_name || "N/A"}
                        </h4>

                        <div className="return-detail-product-grid">

                            <div>

                                <span>Size</span>

                                <strong>
                                    {orderItem.product_size_value || "N/A"}
                                </strong>

                            </div>


                            <div>

                                <span>Ordered Quantity</span>

                                <strong>
                                    {orderItem.quantity ?? "N/A"}
                                </strong>

                            </div>


                            <div>

                                <span>Unit Price</span>

                                <strong>
                                    ₹{orderItem.unit_price ?? "0.00"}
                                </strong>

                            </div>


                            <div>

                                <span>Subtotal</span>

                                <strong>
                                    ₹{orderItem.subtotal ?? "0.00"}
                                </strong>

                            </div>

                        </div>

                    </div>

                </div>

            </div>


            {/* =================================
                RETURN INFORMATION
            ================================= */}

            <div className="return-detail-section">

                <div className="return-detail-section-header">

                    <h3>Return Information</h3>

                </div>


                <div className="return-detail-info-grid">

                    <div className="return-detail-info">

                        <span>Return Reason</span>

                        <strong>
                            {returnData.reason || "N/A"}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Return Quantity</span>

                        <strong>
                            {returnData.quantity}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Return Status</span>

                        <strong
                            className={`return-detail-status-text ${getStatusClass(currentStatus)}`}
                        >

                            {currentStatus}

                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Requested At</span>

                        <strong>
                            {formatDate(returnData.requested_at)}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Approved At</span>

                        <strong>
                            {formatDate(returnData.approved_at)}
                        </strong>

                    </div>


                    <div className="return-detail-info">

                        <span>Last Updated</span>

                        <strong>
                            {formatDate(returnData.updated_at)}
                        </strong>

                    </div>

                </div>


                {/* ADDITIONAL COMMENTS */}

                <div className="return-detail-comments">

                    <span>Additional Comments</span>

                    <p>
                        {returnData.additional_comments?.trim()
                            ? returnData.additional_comments
                            : "No additional comments provided."}
                    </p>

                </div>

            </div>


            {/* =================================
                STATUS ACTIONS
            ================================= */}

            <div className="return-detail-section">

                <div className="return-detail-section-header">

                    <h3>Return Actions</h3>

                </div>


                {/* REQUESTED */}

                {canApproveOrReject && (

                    <div className="return-detail-actions">

                        <p>
                            Review this return request and choose an action.
                        </p>


                        <div className="return-detail-action-buttons">

                            <button
                                type="button"
                                className="return-approve-btn"
                                onClick={() => handleStatusUpdate("Approved")}
                                disabled={statusUpdateLoading}
                            >

                                {statusUpdateLoading
                                    ? "Updating..."
                                    : "Approve Return"}

                            </button>


                            <button
                                type="button"
                                className="return-reject-btn"
                                onClick={() => handleStatusUpdate("Rejected")}
                                disabled={statusUpdateLoading}
                            >

                                {statusUpdateLoading
                                    ? "Updating..."
                                    : "Reject Return"}

                            </button>

                        </div>

                    </div>

                )}



           


              

               
            </div>


        </div>

    );

};


export default ReturnsDetails;
