
import React from "react";
import {
    CheckCircle2,
    AlertCircle,
    AlertTriangle,
    Info,
    X
} from "lucide-react";

import "./Toast.css";

function Toast({ toast, onClose }) {

    if (!toast) return null;

    const toastConfig = {
        success: {
            icon: CheckCircle2,
            label: "SUCCESS"
        },
        error: {
            icon: AlertCircle,
            label: "ERROR"
        },
        warning: {
            icon: AlertTriangle,
            label: "WARNING"
        },
        info: {
            icon: Info,
            label: "INFORMATION"
        }
    };

    const config = toastConfig[toast.type] || toastConfig.success;
    const Icon = config.icon;

    return (
        <div className="toast-container">

            <div
                key={toast.id}
                className={`toast-card toast-${toast.type}`}
            >

                {/* Accent Line */}
                <div className="toast-accent"></div>

                {/* Icon */}
                <div className="toast-icon">
                    <Icon size={21} strokeWidth={1.8} />
                </div>

                {/* Message Content */}
                <div className="toast-content">

                    <span className="toast-label">
                        {config.label}
                    </span>

                    <p className="toast-message">
                        {toast.message}
                    </p>

                </div>

                {/* Close Button */}
                <button
                    type="button"
                    className="toast-close"
                    onClick={onClose}
                    aria-label="Close notification"
                >
                    <X size={17} strokeWidth={1.8} />
                </button>

                {/* Progress Bar */}
                <div
                    className="toast-progress"
                    style={{
                        animationDuration: `${toast.duration || 3500}ms`
                    }}
                ></div>

            </div>

        </div>
    );
}

export default Toast;
