
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import Toast from "./Toast";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {

    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);

    // Close existing toast
    const closeToast = useCallback(() => {

        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        setToast(null);

    }, []);

    // Show new toast
    const showToast = useCallback((
        message,
        type = "success",
        duration = 3500
    ) => {

        // Clear previous timer
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }

        // Create new toast
        const newToast = {
            id: Date.now(),
            message,
            type,
            duration
        };

        setToast(newToast);

        // Automatically close after duration
        timerRef.current = setTimeout(() => {
            setToast(null);
            timerRef.current = null;
        }, duration);

    }, []);

    // Cleanup timer when provider unmounts
    useEffect(() => {

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };

    }, []);

    return (
        <ToastContext.Provider
            value={{
                showToast,
                closeToast
            }}
        >
            {children}

            <Toast
                toast={toast}
                onClose={closeToast}
            />

        </ToastContext.Provider>
    );
}

// Custom hook
export function useToast() {

    const context = useContext(ToastContext);

    if (!context) {
        throw new Error(
            "useToast must be used inside ToastProvider"
        );
    }

    return context;
}
