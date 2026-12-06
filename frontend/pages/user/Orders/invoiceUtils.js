// =========================================
// 1. FORMAT CURRENCY
// =========================================

export const formatInvoicePrice = (amount) => {

    const numericAmount = Number(amount || 0);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(numericAmount);

};


// =========================================
// 2. PARSE BACKEND DATE
// =========================================

const parseInvoiceDate = (dateValue) => {

    if (!dateValue) {
        return null;
    }

    // Backend formats:
    // 29-11-2026
    // 29-11-2026 11:30 AM

    const dateString = String(dateValue).trim();

    const backendDatePattern = dateString.match(
        /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*(AM|PM))?$/i
    );

    if (backendDatePattern) {

        const [
            ,
            day,
            month,
            year,
            hours,
            minutes,
            meridiem,
        ] = backendDatePattern;

        let hour = hours ? Number(hours) : 0;

        if (meridiem) {

            if (meridiem.toUpperCase() === "PM" && hour !== 12) {
                hour += 12;
            }

            if (meridiem.toUpperCase() === "AM" && hour === 12) {
                hour = 0;
            }

        }

        return new Date(
            Number(year),
            Number(month) - 1,
            Number(day),
            hour,
            Number(minutes || 0)
        );

    }


    // Support ISO date formats also.

    const parsedDate = new Date(dateString);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    return parsedDate;

};


// =========================================
// 3. FORMAT INVOICE DATE
// =========================================

export const formatInvoiceDate = (dateValue) => {

    const date = parseInvoiceDate(dateValue);

    if (!date) {
        return "N/A";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

};


// =========================================
// 4. FORMAT INVOICE DATE AND TIME
// =========================================

export const formatInvoiceDateTime = (dateValue) => {

    const date = parseInvoiceDate(dateValue);

    if (!date) {
        return "N/A";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

};


// =========================================
// 5. GET STATUS CSS CLASS
// =========================================

export const getInvoiceStatusClass = (status) => {

    if (!status) {
        return "invoice-status invoice-status-default";
    }

    const normalizedStatus = String(status)
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-");

    return `invoice-status invoice-status-${normalizedStatus}`;

};


// =========================================
// 6. PRINT INVOICE
// =========================================

export const printInvoice = () => {

    if (typeof window === "undefined") {
        return;
    }

    window.print();

};