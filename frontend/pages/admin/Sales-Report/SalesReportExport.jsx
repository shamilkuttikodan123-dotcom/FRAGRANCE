
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";


const formatCurrency = (value) => {
    return `Rs. ${Number(value || 0).toFixed(2)}`;
};


const getFileName = (report, extension) => {
    const start = report.start_date || "start";
    const end = report.end_date || "end";

    return `FRAGRANCE_Sales_Report_${start}_to_${end}.${extension}`;
};


// ========================================
// DOWNLOAD PDF
// ========================================

export const downloadSalesReportPDF = (report) => {

    if (!report || !report.summary) {
        return;
    }

    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
    });


    // TITLE

    doc.setFontSize(20);
    doc.setTextColor(180, 145, 40);

    doc.text("FRAGRANCE", 14, 17);

    doc.setFontSize(14);
    doc.setTextColor(35, 35, 35);

    doc.text("Sales Report", 14, 27);


    // REPORT PERIOD

    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);

    doc.text(
        `Period: ${report.start_date} to ${report.end_date}`,
        14,
        35
    );


    // SUMMARY TABLE

    const summary = report.summary;

    const summaryRows = [
        ["Total Sales", summary.sales_count],
        ["Items Sold", summary.item_count],
        ["Gross Amount", formatCurrency(summary.gross_amount)],
        ["Product Discount", formatCurrency(summary.product_discount)],
        ["Coupon Discount", formatCurrency(summary.coupon_discount)],
        ["Total Discount", formatCurrency(summary.total_discount)],
        ["Net Sales", formatCurrency(summary.net_sales)],
    ];


    autoTable(doc, {
        startY: 42,
        head: [["Summary", "Value"]],
        body: summaryRows,
        theme: "grid",

        headStyles: {
            fillColor: [28, 27, 28],
            textColor: [242, 202, 80],
        },

        styles: {
            fontSize: 9,
        },

        columnStyles: {
            1: {
                halign: "right",
            },
        },
    });


    // SALES DETAILS TABLE

    const items = (report.items || []).map((item) => [
        item.order_number || "-",
        item.delivered_date || "-",
        item.product_name || "-",
        item.size || "-",
        item.quantity || 0,
        formatCurrency(item.gross_amount),
        formatCurrency(item.product_discount),
        formatCurrency(item.coupon_discount),
        formatCurrency(item.total_discount),
        formatCurrency(item.net_sales),
    ]);


    const nextY = doc.lastAutoTable.finalY + 12;

    doc.setFontSize(13);
    doc.setTextColor(35, 35, 35);

    doc.text("Sales Details", 14, nextY);


    autoTable(doc, {
        startY: nextY + 5,

        head: [[
            "Order Number",
            "Delivery Date",
            "Product",
            "Size",
            "Qty",
            "Gross",
            "Product Discount",
            "Coupon Discount",
            "Total Discount",
            "Net Sales",
        ]],

        body: items,

        theme: "grid",

        headStyles: {
            fillColor: [28, 27, 28],
            textColor: [242, 202, 80],
            fontSize: 7,
        },

        styles: {
            fontSize: 7,
            cellPadding: 2,
        },

        horizontalPageBreak: true,
        horizontalPageBreakRepeat: 0,
    });


    doc.save(getFileName(report, "pdf"));
};


// ========================================
// DOWNLOAD EXCEL
// ========================================

export const downloadSalesReportExcel = (report) => {

    if (!report || !report.summary) {
        return;
    }


    const workbook = XLSX.utils.book_new();


    // SUMMARY SHEET

    const summaryData = [
        ["FRAGRANCE - SALES REPORT"],
        [],
        ["Period", report.period],
        ["Start Date", report.start_date],
        ["End Date", report.end_date],
        [],
        ["Metric", "Value"],

        ["Total Sales", Number(report.summary.sales_count || 0)],
        ["Items Sold", Number(report.summary.item_count || 0)],

        ["Gross Amount", Number(report.summary.gross_amount || 0)],

        [
            "Product Discount",
            Number(report.summary.product_discount || 0),
        ],

        [
            "Coupon Discount",
            Number(report.summary.coupon_discount || 0),
        ],

        [
            "Total Discount",
            Number(report.summary.total_discount || 0),
        ],

        ["Net Sales", Number(report.summary.net_sales || 0)],
    ];


    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);

    summarySheet["!cols"] = [
        { wch: 25 },
        { wch: 22 },
    ];

    XLSX.utils.book_append_sheet(
        workbook,
        summarySheet,
        "Summary"
    );


    // SALES DETAILS SHEET

    const salesData = (report.items || []).map((item) => ({
        "Order Number": item.order_number,
        "Delivery Date": item.delivered_date,
        "Product Name": item.product_name,
        "Size": item.size,
        "Quantity": Number(item.quantity || 0),
        "Gross Amount": Number(item.gross_amount || 0),
        "Product Discount": Number(item.product_discount || 0),
        "Coupon Discount": Number(item.coupon_discount || 0),
        "Total Discount": Number(item.total_discount || 0),
        "Net Sales": Number(item.net_sales || 0),
    }));


    const detailsSheet = XLSX.utils.json_to_sheet(salesData);

    detailsSheet["!cols"] = [
        { wch: 22 },
        { wch: 16 },
        { wch: 25 },
        { wch: 12 },
        { wch: 12 },
        { wch: 18 },
        { wch: 20 },
        { wch: 20 },
        { wch: 18 },
        { wch: 18 },
    ];


    XLSX.utils.book_append_sheet(
        workbook,
        detailsSheet,
        "Sales Details"
    );


    // BREAKDOWN SHEET

    const breakdownData = (report.breakdown || []).map((item) => ({
        "Date": item.date,
        "Period": item.label,
        "Sales Count": Number(item.sales_count || 0),
        "Item Count": Number(item.item_count || 0),
        "Gross Amount": Number(item.gross_amount || 0),
        "Product Discount": Number(item.product_discount || 0),
        "Coupon Discount": Number(item.coupon_discount || 0),
        "Total Discount": Number(item.total_discount || 0),
        "Net Sales": Number(item.net_sales || 0),
    }));


    const breakdownSheet = XLSX.utils.json_to_sheet(breakdownData);

    breakdownSheet["!cols"] = [
        { wch: 16 },
        { wch: 20 },
        { wch: 15 },
        { wch: 15 },
        { wch: 18 },
        { wch: 20 },
        { wch: 20 },
        { wch: 18 },
        { wch: 18 },
    ];


    XLSX.utils.book_append_sheet(
        workbook,
        breakdownSheet,
        "Breakdown"
    );


    XLSX.writeFile(
        workbook,
        getFileName(report, "xlsx")
    );
};
