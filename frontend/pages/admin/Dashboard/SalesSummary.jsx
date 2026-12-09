
import {
    IndianRupee,
    ShoppingBag,
    PackageCheck,
    Clock,
} from "lucide-react";

import "./SalesSummary.css";

const SalesSummary = ({ data, loading }) => {

    const summaryCards = [
        {
            title: "Total Sales",
            value: `₹${Number(data?.total_sales ?? 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            })}`,
            icon: IndianRupee,
        },
        {
            title: "Total Order Items",
            value: data?.total_order_items ?? 0,
            icon: ShoppingBag,
        },
        {
            title: "Delivered Order Items",
            value: data?.delivered_order_items ?? 0,
            icon: PackageCheck,
        },
        {
            title: "Pending Order Items",
            value: data?.pending_order_items ?? 0,
            icon: Clock,
        },
    ];

    return (
        <section className="dashboard-section">

            <div className="dashboard-section-header">
                <h2>Sales Summary</h2>
            </div>

            <div className="summary-grid">

                {summaryCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            className="summary-card"
                            key={card.title}
                        >

                            <div className="summary-card-top">

                                <span className="summary-card-title">
                                    {card.title}
                                </span>

                                <span className="summary-card-icon">
                                    <Icon size={21} strokeWidth={1.7} />
                                </span>

                            </div>

                            <h3>
                                {loading && !data
                                    ? "..."
                                    : card.value}
                            </h3>

                        </div>
                    );
                })}

            </div>

        </section>
    );
};

export default SalesSummary;
