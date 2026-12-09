
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
    Wallet as WalletIcon,
    RefreshCw,
    ShieldCheck,
    CircleAlert,
} from 'lucide-react';

import {
    fetchWallet,
    clearWalletError,
} from '../../../features/user/walletSlice';

import WalletTransactionHistory from './WalletTransactionHistory';
import './Wallet.css';


const Wallet = () => {

    const dispatch = useDispatch();

    const {
        wallet,
        loading,
        error,
    } = useSelector((state) => state.wallet);


    // ========================================
    // FETCH WALLET DETAILS
    // ========================================

    useEffect(() => {

        dispatch(fetchWallet());

    }, [dispatch]);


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
    // UI
    // ========================================

    return (

        <div className="wallet-page">


            <div className="wallet-container">
                            {/* BREADCRUMB */}

                <div className="wallet-breadcrumb">
                    <Link to="/">Home</Link>

                    <span>/</span>

                    <span className="current">Wallet</span>
                </div>


                {/* PAGE HEADER */}

                <div className="wallet-header">
                    

                    <div>

                        <p className="wallet-eyebrow">
                            FRAGRANCE ACCOUNT
                        </p>

                        <h1>My Wallet</h1>

                        <p className="wallet-subtitle">
                            View your refund balance and wallet transactions.
                        </p>

                    </div>

                </div>


                {/* WALLET BALANCE CARD */}

                <div className="wallet-balance-card">

                    <div className="wallet-balance-top">

                        <div>

                            <span className="wallet-card-label">
                                AVAILABLE BALANCE
                            </span>

                            <h2>
                                {loading
                                    ? 'Loading...'
                                    : formatCurrency(wallet.balance)}
                            </h2>

                        </div>


                        <div className="wallet-icon">

                            <WalletIcon size={28} strokeWidth={1.7} />

                        </div>

                    </div>


                    <div className="wallet-balance-bottom">

                        <span className="wallet-currency">
                            Currency: INR
                        </span>

                        <span
                            className={`wallet-status ${
                                wallet.is_active
                                    ? 'active'
                                    : 'inactive'
                            }`}
                        >

                            <span className="wallet-status-dot"></span>

                            {wallet.is_active ? 'Active' : 'Inactive'}

                        </span>

                    </div>

                </div>


                {/* WALLET REFUND INFORMATION */}

                <div className="wallet-add-section">

                    <div className="wallet-section-heading">

                        <h2>Wallet Refunds</h2>

                        <p>
                            Your wallet balance is credited through approved refunds.
                        </p>

                    </div>


                    {error && (

                        <div className="wallet-alert wallet-error">

                            <CircleAlert size={18} />

                            <span>
                                {typeof error === 'string'
                                    ? error
                                    : 'Unable to load wallet details.'}
                            </span>

                            <button
                                type="button"
                                onClick={() => dispatch(clearWalletError())}
                            >
                                Dismiss
                            </button>

                        </div>

                    )}


                    <div className="wallet-security-note">

                        <RefreshCw size={19} />

                        <span>
                            Refunds from approved order cancellations and returns
                            will be credited to your wallet.
                        </span>

                    </div>


                    <div className="wallet-security-note">

                        <ShieldCheck size={19} />

                        <span>
                            You can use your available wallet balance to pay
                            for future orders.
                        </span>

                    </div>


                    {!wallet.is_active && (

                        <div className="wallet-alert wallet-error">

                            <CircleAlert size={18} />

                            Your wallet is currently unavailable.

                        </div>

                    )}

                </div>


                {/* TRANSACTION HISTORY */}

                <WalletTransactionHistory />


            </div>

        </div>

    );

};


export default Wallet;
