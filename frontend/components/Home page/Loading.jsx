import React from "react";
import "./Loading.css";

function Loading() {
    return (
        <div className="loading-container">
            <div className="loading-content">
                <div className="spinner"></div>
                <p className="loading-text">Loading...</p>
            </div>
        </div>
    );
}

export default Loading;