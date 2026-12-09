
import {
    Users,
    UserCheck,
    UserX,
} from "lucide-react";

import "./CustomerSummary.css";

const CustomerSummary = ({ data }) => {

    const customerCards = [
        {
            title: "Total Customers",
            value: data?.total_customers ?? 0,
            icon: Users,
        },
        {
            title: "Active Customers",
            value: data?.active_customers ?? 0,
            icon: UserCheck,
        },
        {
            title: "Blocked Customers",
            value: data?.blocked_customers ?? 0,
            icon: UserX,
        },
    ];

    return (
        <section className="dashboard-section">

            <div className="dashboard-section-header">
                <h2>Customers</h2>
            </div>

            <div className="customer-summary-grid">

                {customerCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            className="customer-summary-card"
                            key={card.title}
                        >

                            <div className="customer-summary-top">

                                <span className="customer-summary-title">
                                    {card.title}
                                </span>

                                <span className="customer-summary-icon">
                                    <Icon
                                        size={21}
                                        strokeWidth={1.7}
                                    />
                                </span>

                            </div>

                            <h3>
                                {Number(card.value).toLocaleString("en-IN")}
                            </h3>

                        </div>
                    );
                })}

            </div>

        </section>
    );
};

export default CustomerSummary;
