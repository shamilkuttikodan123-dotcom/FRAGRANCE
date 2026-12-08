
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import {
    RefreshCw,
    CircleAlert,
    Receipt,
    ArrowDownLeft,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

import {
    fetchWalletTransactions,
} from '../../../features/user/walletSlice';

import './WalletTransactionHistory.css';


const WalletTransactionHistory = () => {

    const dispatch = useDispatch();

    const {
        transactions,
        pagination,
        historyLoading,
        error,
    } = useSelector((state) => state.wallet);


    // ========================================
    // FETCH TRANSACTIONS
    // ========================================

    useEffect(() => {

        dispatch(
            fetchWalletTransactions({
                page: 1,
                page_size: 10,
            })
        );

    }, [dispatch]);


    // ========================================
    // HANDLE PAGINATION
    // ========================================

    const handlePageChange = (page) => {

        if (
            page < 1 ||
            page > pagination.total_pages ||
            page === pagination.current_page
        ) {
            return;
        }

        dispatch(
            fetchWalletTransactions({
                page,
                page_size: 10,
            })
        );

    };


    // ========================================
    // FORMAT CURRENCY
    // ========================================

    const formatCurrency = (value) => {

        return new Intl.NumberFormat('en-IN', {

            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2,

        }).format(Number(value || 0));

    };


    // ========================================
    // FORMAT DATE
    // ========================================

    const formatDate = (dateValue) => {

        if (!dateValue) {
            return 'N/A';
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return 'N/A';
        }

        return date.toLocaleString('en-IN', {

            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',

        });

    };


    // ========================================
    // TRANSACTION TITLE
    // ========================================


    // ========================================
// TRANSACTION REASON TITLE
// ========================================

const getTransactionTitle = (transaction) => {

    switch (transaction.reason) {

        case 'ORDER_PAYMENT':
            return 'Order Payment';

        case 'CANCELLATION_REFUND':
            return 'Cancellation Refund';

        case 'RETURN_REFUND':
            return 'Return Refund';

        case 'DEPOSIT':
            return 'Wallet Deposit';

        default:
            return transaction.description || 'Wallet Transaction';

    }

};

    const getTransactionType = (transaction) => {

        return transaction.transaction_type === 'CREDIT'
            ? 'Credited'
            : 'Debited';

    };





    // ========================================
    // STATUS CLASS
    // ========================================

    const getStatusClass = (status) => {

        switch (status) {

            case 'SUCCESS':
                return 'success';

            case 'PENDING':
                return 'pending';

            case 'FAILED':
                return 'failed';

            default:
                return 'pending';

        }

    };


    // ========================================
    // GENERATE PAGE NUMBERS
    // ========================================

    const getPageNumbers = () => {

        const totalPages = pagination.total_pages || 0;
        const currentPage = pagination.current_page || 1;

        const pages = [];

        const startPage = Math.max(1, currentPage - 2);

        const endPage = Math.min(
            totalPages,
            currentPage + 2
        );

        for (let page = startPage; page <= endPage; page++) {

            pages.push(page);

        }

        return pages;

    };


    // ========================================
    // UI
    // ========================================

    return (

        <div className="wallet-transaction-history">


            {/* HEADER */}

            <div className="wallet-history-header">

                <div>

                    <h2>Transaction History</h2>

                    <p>
                        Track your refunds and wallet payments.
                    </p>

                </div>


                <button
                    type="button"
                    className="wallet-history-refresh"
                    onClick={() => {

                        dispatch(
                            fetchWalletTransactions({
                                page: pagination.current_page || 1,
                                page_size: 10,
                            })
                        );

                    }}
                    disabled={historyLoading}
                    aria-label="Refresh transactions"
                >

                    <RefreshCw
                        size={16}
                        strokeWidth={1.8}
                        className={historyLoading ? 'refresh-spinning' : ''}
                    />

                    Refresh

                </button>

            </div>


            {/* LOADING */}

            {historyLoading && (

                <div className="wallet-history-loading">

                    <div className="wallet-history-spinner"></div>

                    <p>Loading transactions...</p>

                </div>

            )}


            {/* ERROR */}

            {!historyLoading && error && (

                <div className="wallet-history-error">

                    <CircleAlert size={20} />

                    <span>
                        {typeof error === 'string'
                            ? error
                            : error?.message || 'Unable to load transactions.'}
                    </span>

                    <button
                        type="button"
                        onClick={() => {

                            dispatch(
                                fetchWalletTransactions({
                                    page: pagination.current_page || 1,
                                    page_size: 10,
                                })
                            );

                        }}
                    >
                        Try Again
                    </button>

                </div>

            )}


            {/* EMPTY STATE */}

            {!historyLoading &&
                !error &&
                transactions.length === 0 && (

                    <div className="wallet-history-empty">

                        <div className="wallet-empty-icon">

                            <Receipt size={30} strokeWidth={1.5} />

                        </div>

                        <h3>No Transactions Yet</h3>

                        <p>
                            Your approved cancellation refunds,
                            return refunds and wallet payments
                            will appear here.
                        </p>

                    </div>

                )}


            {/* TRANSACTION LIST */}

            {!historyLoading &&
                !error &&
                transactions.length > 0 && (

                    <>

                        <div className="wallet-transaction-list">

                            {transactions.map((transaction) => {

                                const isCredit =
                                    transaction.transaction_type === 'CREDIT';

                                return (

                                    <div
                                        className="wallet-transaction-item"
                                        key={transaction.id}
                                    >

                                        {/* ICON */}

                                        <div
                                            className={`wallet-transaction-icon ${
                                                isCredit
                                                    ? 'credit'
                                                    : 'debit'
                                            }`}
                                        >

                                            {isCredit ? (

                                                <ArrowDownLeft
                                                    size={21}
                                                    strokeWidth={2}
                                                />

                                            ) : (

                                                <ArrowUpRight
                                                    size={21}
                                                    strokeWidth={2}
                                                />

                                            )}

                                        </div>


                                        {/* DETAILS */}
                                                {/* DETAILS */}

                                                <div className="wallet-transaction-details">

                                                    <h3>
                                                        {getTransactionType(transaction)}
                                                    </h3>

                                                    <p className="wallet-transaction-description">
                                                        {getTransactionTitle(transaction)}
                                                    </p>

                                                    <div className="wallet-transaction-meta">

                                                        <span>
                                                            {formatDate(transaction.created_at)}
                                                        </span>

                                                        <span className="wallet-meta-dot">
                                                            •
                                                        </span>

                                                        <span>
                                                            Ref: {transaction.reference}
                                                        </span>

                                                    </div>

                                                    {transaction.order_number && (

                                                        <div className="wallet-order-number">

                                                            <p>
                                                                Order: {transaction.order_number}
                                                            </p>

                                                            <span className={`wallet-order-status ${getStatusClass(
                                                                transaction.status
                                                            )}`}>
                                                                {transaction.status}
                                                            </span>

                                                        </div>

                                                    )}

                                                </div>

                                                {/* AMOUNT + TRANSACTION TYPE */}

                                                <div className="wallet-transaction-right">

                                                    <h3
                                                        className={
                                                            isCredit
                                                                ? 'credit-amount'
                                                                : 'debit-amount'
                                                        }
                                                    >

                                                        {isCredit ? '+' : '-'}

                                                        {formatCurrency(transaction.amount)}

                                                    </h3>

                                                    <span
                                                        className={`wallet-transaction-type ${
                                                            isCredit ? 'credit' : 'debit'
                                                        }`}
                                                    >

                                                        {getTransactionType(transaction)}

                                                    </span>

                                                </div>
                                    </div>

                                );

                            })}

                        </div>


                        {/* PAGINATION */}

                        {pagination.total_pages > 1 && (

                            <div className="wallet-pagination">

                                <button
                                    type="button"
                                    onClick={() => handlePageChange(
                                        pagination.current_page - 1
                                    )}
                                    disabled={
                                        !pagination.previous ||
                                        historyLoading
                                    }
                                    aria-label="Previous page"
                                >

                                    <ChevronLeft size={19} />

                                </button>


                                {getPageNumbers().map((page) => (

                                    <button
                                        type="button"
                                        key={page}
                                        onClick={() => handlePageChange(page)}
                                        className={
                                            pagination.current_page === page
                                                ? 'active'
                                                : ''
                                        }
                                        disabled={historyLoading}
                                    >

                                        {page}

                                    </button>

                                ))}


                                <button
                                    type="button"
                                    onClick={() => handlePageChange(
                                        pagination.current_page + 1
                                    )}
                                    disabled={
                                        !pagination.next ||
                                        historyLoading
                                    }
                                    aria-label="Next page"
                                >

                                    <ChevronRight size={19} />

                                </button>

                            </div>

                        )}


                        {/* PAGINATION INFO */}

                        <p className="wallet-pagination-info">

                            Showing {transactions.length} of {pagination.count} transactions

                        </p>

                    </>

                )}

        </div>

    );

};


export default WalletTransactionHistory;
