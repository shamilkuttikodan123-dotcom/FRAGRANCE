import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    fetchOrderInvoice,
    clearInvoice,
    clearOrderError,
} from "../../../features/user/orderSlice";

import {
    formatInvoicePrice,
    formatInvoiceDate,
    getInvoiceStatusClass,
    printInvoice,
} from "./invoiceUtils";

import "./Invoice.css";


// =========================================
// 1. INVOICE COMPONENT
// =========================================

const Invoice = () => {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { orderId } = useParams();


    // -------------------------------------
    // REDUX STATE
    // -------------------------------------

    const {
        invoice,
        invoiceLoading,
        error,
    } = useSelector((state) => state.orders);


    // -------------------------------------
    // FETCH INVOICE
    // -------------------------------------

    useEffect(() => {

        if (orderId) {
            dispatch(fetchOrderInvoice(orderId));
        }

        return () => {
            dispatch(clearInvoice());
            dispatch(clearOrderError());
        };

    }, [dispatch, orderId]);


    // -------------------------------------
    // ERROR MESSAGE
    // -------------------------------------

    const getErrorMessage = (error) => {

        if (!error) {
            return "Unable to load invoice. Please try again.";
        }

        if (typeof error === "string") {
            return error;
        }

        if (error.detail) {
            return error.detail;
        }

        if (error.message) {
            return error.message;
        }

        const firstError = Object.values(error)[0];

        if (Array.isArray(firstError)) {
            return firstError[0];
        }

        return "Unable to load invoice. Please try again.";

    };


    // -------------------------------------
    // PRINT INVOICE
    // -------------------------------------

    const handlePrintInvoice = () => {

        printInvoice();

    };


    // -------------------------------------
    // LOADING
    // -------------------------------------

    if (invoiceLoading && !invoice) {

        return (

            <div className="invoice-loading">

                <div className="invoice-spinner"></div>

                <p>Preparing your invoice...</p>

            </div>

        );

    }


    // -------------------------------------
    // ERROR / INVOICE NOT FOUND
    // -------------------------------------

    if (!invoice && !invoiceLoading) {

        return (

            <div className="invoice-error">

                <div className="invoice-error-icon">
                    !
                </div>

                <h2>Invoice Unavailable</h2>

                <p>
                    {getErrorMessage(error)}
                </p>

                <div className="invoice-error-actions">

                    <button
                        className="invoice-back-btn"
                        onClick={() => navigate(`/my-orders/${orderId}`)}
                    >
                        Back to Order
                    </button>

                    <button
                        className="invoice-retry-btn"
                        onClick={() => dispatch(fetchOrderInvoice(orderId))}
                    >
                        Try Again
                    </button>

                </div>

            </div>

        );

    }


    // =====================================
    // INVOICE DATA
    // =====================================

    const address = invoice.shipping_address;

    const items = invoice.items || [];


    // =====================================
    // RENDER
    // =====================================

    return (

        <div className="invoice-page">

            {/* =================================
                PAGE HEADER
            ================================= */}


            <div className="invoice-breadcrumb">
            <span onClick={() => navigate("/")}>Home</span>

            <span className="breadcrumb-separator">/</span>

            <span onClick={() => navigate("/my-orders")}>My Orders</span>

            <span className="breadcrumb-separator">/</span>

            <span onClick={() => navigate(-1)}>Order Details</span>

            <span className="breadcrumb-separator">/</span>

            <span className="breadcrumb-active">Invoice</span>
        </div>

            <div className="invoice-page-header no-print">

                <div>


                    <h1>Order Invoice</h1>

                    <p>
                        Review your purchase details and payment summary.
                    </p>

                </div>


                <div className="invoice-header-actions">

                    <button
                        className="invoice-back-btn"
                        onClick={() => navigate(`/my-orders/${orderId}`)}
                    >
                        ← Back to Order
                    </button>


                    <button
                        className="invoice-print-btn"
                        onClick={handlePrintInvoice}
                    >
                        <span>⎙</span>
                        Print / Save PDF
                    </button>

                </div>

            </div>


            {/* =================================
                INVOICE DOCUMENT
            ================================= */}

            <div className="invoice-document" id="invoice-document">


                {/* INVOICE TOP HEADER */}

                <div className="invoice-top">

                    <div className="invoice-brand">

                        <h2>
                            {invoice.brand_name || "FRAGRANCE"}
                        </h2>

                        <span>
                            SIGNATURE SCENTS. TIMELESS IMPRESSIONS.
                        </span>

                    </div>


                    <div className="invoice-title">

                        <h1>INVOICE</h1>

                        <span>
                            {invoice.invoice_number}
                        </span>

                    </div>

                </div>


                <div className="invoice-divider"></div>


                {/* =================================
                    INVOICE INFORMATION
                ================================= */}

                <div className="invoice-information">

                    <div className="invoice-info-column">

                        <span className="invoice-section-label">
                            INVOICE DETAILS
                        </span>

                        <div className="invoice-info-row">

                            <span>Invoice Number</span>

                            <strong>
                                {invoice.invoice_number}
                            </strong>

                        </div>


                        <div className="invoice-info-row">

                            <span>Invoice Date</span>

                            <strong>
                                {formatInvoiceDate(invoice.invoice_date)}
                            </strong>

                        </div>


                        <div className="invoice-info-row">

                            <span>Order Number</span>

                            <strong>
                                #{invoice.order_number}
                            </strong>

                        </div>


                        <div className="invoice-info-row">

                            <span>Order Date</span>

                            <strong>
                                {formatInvoiceDate(invoice.order_date)}
                            </strong>

                        </div>

                    </div>


                    <div className="invoice-info-column">

                        <span className="invoice-section-label">
                            ORDER STATUS
                        </span>

                        <div className="invoice-info-row">

                            <span>Order Status</span>

                            <strong className={getInvoiceStatusClass(invoice.order_status)}>
                                {invoice.order_status || "N/A"}
                            </strong>

                        </div>


                        <div className="invoice-info-row">

                            <span>Payment Method</span>

                            <strong>
                                {invoice.payment_method || "N/A"}
                            </strong>

                        </div>


                        <div className="invoice-info-row">

                            <span>Payment Status</span>

                            <strong className={getInvoiceStatusClass(invoice.payment_status)}>
                                {invoice.payment_status || "N/A"}
                            </strong>

                        </div>

                    </div>

                </div>


                <div className="invoice-divider"></div>


                {/* =================================
                    BILLING / SHIPPING ADDRESS
                ================================= */}

                <div className="invoice-address-section">

                    <div className="invoice-address-block">

                        <span className="invoice-section-label">
                            SHIPPED TO
                        </span>


                        {address ? (

                            <>

                                <h3>
                                    {address.full_name}
                                </h3>


                                {address.address_nickname && (

                                    <p>
                                        {address.address_nickname}
                                    </p>

                                )}


                                <p>
                                    {address.street_address}
                                </p>


                                <p>
                                    {address.city}, {address.postal_code}
                                </p>


                                <p>
                                    {address.country}
                                </p>


                                <p>
                                    Phone: {address.phone}
                                </p>

                            </>

                        ) : (

                            <p>
                                Shipping address is not available.
                            </p>

                        )}

                    </div>


                    <div className="invoice-address-note">

                        <span className="invoice-section-label">
                            THANK YOU
                        </span>

                        <p>
                            Thank you for choosing FRAGRANCE.
                            We appreciate your purchase and hope
                            you enjoy your signature scent.
                        </p>

                    </div>

                </div>


                <div className="invoice-divider"></div>


                {/* =================================
                    PRODUCT TABLE
                ================================= */}

                <div className="invoice-items-section">

                    <div className="invoice-section-heading">

                        <h2>Order Items</h2>

                        <span>
                            {items.length} {items.length === 1 ? "Item" : "Items"}
                        </span>

                    </div>


                    <div className="invoice-table-wrapper">

                        <table className="invoice-table">

                            <thead>

                                <tr>

                                    <th className="invoice-item-col">
                                        PRODUCT
                                    </th>

                                    <th>
                                        SIZE
                                    </th>

                                    <th className="invoice-number-col">
                                        QTY
                                    </th>

                                    <th className="invoice-price-col">
                                        UNIT PRICE
                                    </th>

                                    <th className="invoice-price-col">
                                        SUBTOTAL
                                    </th>

                                    <th>
                                        STATUS
                                    </th>
                                    <th>
                                        PAYMENT STATUS
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {items.map((item) => (

                                    <tr key={item.id}>

                                        <td>

                                            <strong className="invoice-product-name">
                                                {item.product_name}
                                            </strong>

                                        </td>


                                        <td>
                                            {item.product_size || "Standard"}
                                        </td>


                                        <td className="invoice-number-col">
                                            {item.quantity}
                                        </td>


                                        <td className="invoice-price-col">
                                            {formatInvoicePrice(item.unit_price)}
                                        </td>


                                        <td className="invoice-price-col">
                                            <strong>
                                                {formatInvoicePrice(item.subtotal)}
                                            </strong>
                                        </td>


                                        <td>

                                            <span className={getInvoiceStatusClass(item.status)}>
                                                {item.status || "N/A"}
                                            </span>

                                        </td>

                                        <td>
                                        <span className={getInvoiceStatusClass(item.payment_status)}>
                                            {item.payment_status || "N/A"}
                                        </span>
                                    </td>

                                    </tr>

                                ))}


                                {items.length === 0 && (

                                    <tr>

                                        <td colSpan="6" className="invoice-empty-items">
                                            No products found in this invoice.
                                        </td>

                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                </div>


                <div className="invoice-divider"></div>


                {/* =================================
                    PAYMENT SUMMARY
                ================================= */}

                <div className="invoice-summary-section">

                    <div className="invoice-summary-note">

                        <span className="invoice-section-label">
                            PAYMENT INFORMATION
                        </span>

                        <p>
                            Payment Method:
                            {" "}
                            <strong>
                                {invoice.payment_method || "N/A"}
                            </strong>
                        </p>

                        <p>
                            Payment Status:
                            {" "}
                            <strong>
                                {invoice.payment_status || "N/A"}
                            </strong>
                        </p>

                    </div>


                    <div className="invoice-summary">

                        <div className="invoice-summary-row">

                            <span>Subtotal</span>

                            <strong>
                                {formatInvoicePrice(invoice.subtotal_amount)}
                            </strong>

                        </div>


                        <div className="invoice-summary-row">

                            <span>Discount</span>

                            <strong className="invoice-discount">
                                - {formatInvoicePrice(invoice.discount_amount)}
                            </strong>

                        </div>


                        <div className="invoice-summary-row">

                            <span>Shipping Fee</span>

                            <strong>
                                {formatInvoicePrice(invoice.shipping_fee)}
                            </strong>

                        </div>


                        <div className="invoice-summary-row">

                            <span>Wallet Deduction</span>

                            <strong className="invoice-wallet">
                                - {formatInvoicePrice(invoice.wallet_deduction)}
                            </strong>

                        </div>


                        <div className="invoice-summary-divider"></div>


                        <div className="invoice-grand-total">

                            <span>Total Amount</span>

                            <strong>
                                {formatInvoicePrice(invoice.total_amount)}
                            </strong>

                        </div>

                    </div>

                </div>


                {/* =================================
                    INVOICE FOOTER
                ================================= */}

                <div className="invoice-footer">

                    <div className="invoice-footer-divider"></div>

                    <h3>
                        Thank You for Shopping with FRAGRANCE
                    </h3>

                    <p>
                        We hope your fragrance brings you confidence
                        and unforgettable moments.
                    </p>

                    <span>
                        This is a computer-generated invoice.
                    </span>

                </div>

            </div>



        </div>

    );

};


export default Invoice;