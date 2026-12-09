
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    fetchReturnDetails,
    clearSelectedReturn,
} from "../../../features/user/orderSlice";

import { useToast } from "../../../components/Home page/common/ToastContext";
import "./ReturnDetails.css";
import {
    ArrowLeft,
    CircleAlert,
    CircleX,
    Check,
    Image as ImageIcon,
} from "lucide-react";

const ReturnDetails = () => {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { returnId } = useParams();

    const { showToast } = useToast();

    const {
        selectedReturn,
        returnDetailsLoading,
        error,
    } = useSelector((state) => state.orders);


    // =========================================
    // FETCH RETURN DETAILS
    // =========================================

    useEffect(() => {

        dispatch(fetchReturnDetails(returnId));

        return () => {
            dispatch(clearSelectedReturn());
        };

    }, [dispatch, returnId]);


   

    const currentStatus = selectedReturn?.return_status;



    // =========================================
    // DATE FORMATTER
    // =========================================

    const formatDate = (date) => {

        if (!date) {
            return "Not available";
        }

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };




    // =========================================
    // BACK TO ORDER DETAILS
    // =========================================

    const handleBack = () => {

        if (selectedReturn?.order) {
            navigate(`/my-orders/${selectedReturn.order_number}`);
        } else {
            navigate("/my-orders");
        }
    };


    // =========================================
    // LOADING
    // =========================================

    if (returnDetailsLoading) {

        return (
            <div className="return-details-loading">

                <div className="return-loading-spinner"></div>

                <p>Loading return details...</p>

            </div>
        );
    }


    // =========================================
    // ERROR / NOT FOUND
    // =========================================

    if (error || !selectedReturn) {

        return (
            <div className="return-details-error">

                <div className="return-error-icon">
                <CircleAlert size={42} />            
                    </div>

                <h2>Return Details Not Found</h2>

                <p>
                    {error || "Unable to retrieve return details."}
                </p>

                <button
                    className="return-back-button"
                    onClick={() => navigate("/my-orders")}
                >
                    Back to My Orders
                </button>

            </div>
        );
    }


    const product = selectedReturn.order_item;


    // =========================================
    // MAIN UI
    // =========================================

    return (

        <div className="return-details-page">

            {/* BREADCRUMB */}

        <div className="return-breadcrumb">

            <span
                className="return-breadcrumb-link"
                onClick={() => navigate("/")}
            >
                Home
            </span>

            <span>/</span>

            <span
                className="return-breadcrumb-link"
                onClick={() => navigate("/my-orders")}
            >
                My Orders
            </span>

            <span>/</span>

            <span
                className="return-breadcrumb-link"
                onClick={handleBack}
            >
                Order Details
            </span>

            <span>/</span>

            <span className="return-breadcrumb-current">
                Return Details
            </span>

        </div>

            {/* =================================
                HEADER
            ================================= */}

            <div className="return-details-header">

                <div>

                    <button
                        className="return-back-link"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={16} />
                        Back to Order Details
                    </button>

                    <h1>Return Details</h1>

                    <p>
                        Track your product return request.
                    </p>

                </div>


                <div className={`return-status-badge ${currentStatus?.toLowerCase()}`}>
                    {currentStatus}
                </div>

            </div>


           


            {/* =================================
                PRODUCT DETAILS
            ================================= */}

            <section className="return-product-card">

                <div className="return-section-heading">

                    <div>
                        <span className="return-heading-label">
                            PRODUCT INFORMATION
                        </span>

                        <h2>Returned Product</h2>
                    </div>

                </div>


                <div className="return-product-content">

                    <div className="return-product-image">

                        {product?.product_image ? (

                            <img
                                src={product.product_image}
                                alt={product.product_name}
                            />

                        ) : (

                            <div className="return-no-image">
                                <ImageIcon size={32} />
                            </div>

                        )}

                    </div>


                    <div className="return-product-info">

                        <h3>
                            {product?.product_name || "Product"}
                        </h3>

                        <p>
                           
                    Size: {product?.product_size_value
                        ? `${product.product_size_value} ml`
                        : "N/A"}
                        </p>
                              
                                        

                        <p>
                            Quantity: {selectedReturn.quantity}
                        </p>

                        <div className="return-price-details">

                                <p>
                                    Subtotal:
                                    <strong>
                                        ₹{Number(product?.subtotal || 0).toFixed(2)}
                                    </strong>
                                </p>

                                <p>
                                    Coupon Discount:
                                    <strong>
                                        - ₹{Number(
                                            product?.coupon_discount_amount || 0
                                        ).toFixed(2)}
                                    </strong>
                                </p>

                                <p>
                                    Return Amount:
                                    <strong>
                                        ₹{Number(
                                            selectedReturn?.refund_amount || 0
                                        ).toFixed(2)}
                                    </strong>
                                </p>

                            </div>

                    </div>

                </div>

            </section>


            {/* =================================
                RETURN INFORMATION
            ================================= */}

            <section className="return-information-card">

                <div className="return-section-heading">

                    <div>
                        <span className="return-heading-label">
                            REQUEST INFORMATION
                        </span>

                        <h2>Return Information</h2>
                    </div>

                </div>


                <div className="return-information-grid">

                    <div className="return-info-item">

                        <span>Return ID</span>

                        <strong>#{selectedReturn.id}</strong>

                    </div>


                    <div className="return-info-item">

                        <span>Order Number</span>

                        <strong>
                            {selectedReturn.order_number}
                        </strong>

                    </div>


                    <div className="return-info-item">

                        <span>Request Date</span>

                        <strong>
                            {formatDate(selectedReturn.requested_at)}
                        </strong>

                    </div>


                    <div className="return-info-item">

                        <span>Approved Date</span>

                        <strong>
                            {selectedReturn.approved_at
                                ? formatDate(selectedReturn.approved_at)
                                : "Not approved yet"}
                        </strong>

                    </div>

                    <div className="return-info-item">

                        <span>Return Status</span>

                        <strong className={`return-info-status ${currentStatus?.toLowerCase()}`}>
                            {currentStatus || "N/A"}
                        </strong>

                    </div>


                    <div className="return-info-item">

                        <span>Return Reason</span>

                        <strong>
                            {selectedReturn.reason}
                        </strong>

                    </div>


                    <div className="return-info-item">

                        <span>Return Quantity</span>

                        <strong>
                            {selectedReturn.quantity}
                        </strong>

                    </div>

                </div>


                {selectedReturn.additional_comments && (

                    <div className="return-comments">

                        <span>Additional Comments</span>

                        <p>
                            {selectedReturn.additional_comments}
                        </p>

                    </div>

                )}

            </section>


            {/* =================================
                FOOTER
            ================================= */}

            

        </div>

    );
};

export default ReturnDetails;
