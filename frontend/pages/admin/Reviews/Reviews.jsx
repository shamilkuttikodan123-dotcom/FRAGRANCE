
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Eye, X} from "lucide-react";
import { createPortal } from "react-dom";
import {
    fetchAdminReviews,
    updateAdminReviewStatus
} from "../../../features/adminfeatures/adminReviewSlice";
import './Reviews.css'
function Reviews() {

    const dispatch = useDispatch();

    const {
        reviews,
        count,
        stats,
        loading,
        updatingStatus,
        error
    } = useSelector((state) => state.adminReview);


    // FILTER STATES

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [rating, setRating] = useState("all");
    const [date, setDate] = useState("all");
    const [sortBy, setSortBy] = useState("newest");

    // REVIEW MODAL

const [selectedReview, setSelectedReview] = useState(null);

    // PAGINATION

    const [page, setPage] = useState(1);
    const pageSize = 5;

    // SEARCH DEBOUNCE

    const [debouncedSearch, setDebouncedSearch] = useState("");


    useEffect(() => {

        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 400);

        return () => clearTimeout(timer);

    }, [search]);


    // FETCH REVIEWS

    useEffect(() => {

      
        dispatch(fetchAdminReviews({
            search: debouncedSearch,
            status,
            rating,
            date,
            sortBy,
            page,
            pageSize
        }));

    }, [
        dispatch,
        debouncedSearch,
        status,
        rating,
        date,
        sortBy,
        page
    ]);


    // RESET PAGE WHEN FILTERS CHANGE

    const handleFilterChange = (setter, value) => {
        setter(value);
        setPage(1);
    };


    // CLEAR ALL FILTERS

    const handleClearFilters = () => {

        setSearch("");
        setDebouncedSearch("");

        setStatus("all");
        setRating("all");
        setDate("all");


        setSortBy("newest");
        setPage(1);

    };


    // APPROVE / REJECT REVIEW

  const handleReviewStatus = async (reviewId, newStatus) => {

      try {

          await dispatch(updateAdminReviewStatus({
              reviewId,
              status: newStatus
          })).unwrap();

          // Refresh reviews after successful status update
          dispatch(fetchAdminReviews({
              search: debouncedSearch,
              status,
              rating,
              date,
              sortBy,
              page,
              pageSize
          }));

      } catch (error) {
          console.error("Review status update failed:", error);
      }

  };


    // DATE FORMAT

    const formatDate = (value) => {

        if (!value) return "-";

        return new Date(value).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    };


    // PAGINATION VALUES

    const totalPages = Math.ceil(count / pageSize);


    return (

        <div className="admin-reviews-page">

            {/* PAGE HEADER */}

            <div className="reviews-header">

                <div>
                    <h2>Product Reviews</h2>

                    <p>
                        Manage and monitor customer product reviews.
                    </p>
                </div>

                <div className="reviews-total">
                    Total Reviews: <strong>{count}</strong>
                </div>

            </div>

            <div className="reviews-stats">

            <div className="reviews-stat-card">
                <span>Total Reviews</span>
                <h3>{stats.total_reviews}</h3>
            </div>

            <div className="reviews-stat-card">
                <span>Approved Reviews</span>
                <h3>{stats.approved_reviews}</h3>
            </div>

            <div className="reviews-stat-card">
                <span>Rejected Reviews</span>
                <h3>{stats.rejected_reviews}</h3>
            </div>

        </div>


            {/* FILTER SECTION */}

            <div className="reviews-filter-section">

                {/* SEARCH */}

                <div className="reviews-search">

                    <input
                        type="text"
                        placeholder="Search product name or ID..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />

                </div>


                {/* STATUS FILTER */}

                <select
                    value={status}
                    onChange={(e) =>
                        handleFilterChange(setStatus, e.target.value)
                    }
                >
                    <option value="all">All Status</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                </select>


                {/* RATING FILTER */}

                <select
                    value={rating}
                    onChange={(e) =>
                        handleFilterChange(setRating, e.target.value)
                    }
                >
                <option value="all">All Ratings</option>
                <option value="5">★★★★★</option>
                <option value="4">★★★★</option>
                <option value="3">★★★</option>
                <option value="2">★★</option>
                <option value="1">★</option>
                </select>


                {/* DATE FILTER */}

                <select
                    value={date}
                    onChange={(e) => {
                        setDate(e.target.value);
                        setPage(1);
                    }}
                >
                    <option value="all">All Dates</option>
                    <option value="today">Today</option>
                    <option value="7">Last 7 Days</option>
                    <option value="30">Last 30 Days</option>
                </select>


                {/* SORTING */}

                <select
                    value={sortBy}
                    onChange={(e) =>
                        handleFilterChange(setSortBy, e.target.value)
                    }
                >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="highest_rating">Highest Rating</option>
                    <option value="lowest_rating">Lowest Rating</option>
                </select>


                {/* CLEAR FILTERS */}

                <button
                    type="button"
                    className="reviews-clear-btn"
                    onClick={handleClearFilters}
                >
                    Clear Filters
                </button>

            </div>


          


            {/* ERROR */}

            {error && (

                <div className="reviews-error">
                    {typeof error === "string"
                        ? error
                        : "Something went wrong while fetching reviews."}
                </div>

            )}


            {/* REVIEW TABLE */}

            <div className="reviews-table-wrapper">

                <table className="reviews-table">

                    <thead>
                        <tr>
                            <th>Review ID</th>
                            <th>Customer</th>
                            <th>Product</th>
                            <th>Rating</th>
                            <th>Review</th>
                             <th>Created Date</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>


                    <tbody>

                        {loading ? (

                            <tr>
                                <td colSpan="8" className="reviews-message">
                                    Loading reviews...
                                </td>
                            </tr>

                        ) : reviews.length === 0 ? (

                            <tr>
                                <td colSpan="8" className="reviews-message">
                                    No reviews found.
                                </td>
                            </tr>

                        ) : (

                            reviews.map((review) => (

                                <tr key={review.id}>

                                    <td>
                                        #{review.id}
                                    </td>


                                    <td>
                                        <div className="reviews-customer">
                                            <strong>
                                                {review.customer_name || "Customer"}
                                            </strong>

                                            <span>
                                                {review.customer_email}
                                            </span>
                                        </div>
                                    </td>


                                    <td>
                                        <div className="reviews-product">
                                            <strong>
                                                {review.product_name}
                                            </strong>

                                            <span>
                                                ID: {review.product_id}
                                            </span>
                                        </div>
                                    </td>


                                    <td>
                                        <span className="reviews-rating">
                                            {"★".repeat(review.rating)}
                                            <span className="reviews-empty-stars">
                                                {"★".repeat(5 - review.rating)}
                                            </span>
                                        </span>

                                        <small>
                                            ({review.rating}/5)
                                        </small>
                                    </td>


                                   <td>
                                              <button
                                                  type="button"
                                                  className="reviews-view-btn"
                                                  title="View Review"
                                                  onClick={() => setSelectedReview(review)}
                                              >
                                                  <Eye size={18} />
                                              </button>
                                          </td>


                                  

                                    <td>
                                        {formatDate(review.created_at)}
                                    </td>

                                      <td>
                                        <span
                                            className={`reviews-status ${
                                                review.status?.toLowerCase()
                                            }`}
                                        >
                                            {review.status}
                                        </span>
                                    </td>



                                    <td>
                                    {review.status === "Approved" ? (

                                        <button
                                            type="button"
                                            className="reviews-reject-btn"
                                            disabled={updatingStatus}
                                            onClick={() => handleReviewStatus(review.id, "rejected")}
                                        >
                                            Reject
                                        </button>

                                    ) : (

                                        <button
                                            type="button"
                                            className="reviews-approve-btn"
                                            disabled={updatingStatus}
                                            onClick={() => handleReviewStatus(review.id, "approved")}
                                        >
                                            Approve
                                        </button>

                                    )}
                                </td>


                                </tr>

                            ))

                        )}

                    </tbody>

                </table>

            </div>


            {/* PAGINATION */}

            {!loading && count > 0 && (

                <div className="reviews-pagination">

                    <p>
                        Showing {((page - 1) * pageSize) + 1}
                        {" - "}
                        {Math.min(page * pageSize, count)}
                        {" of "}
                        {count} reviews
                    </p>


                    <div className="reviews-pagination-buttons">

                        <button
                            type="button"
                            disabled={page === 1}
                            onClick={() => setPage((prev) => prev - 1)}
                        >
                            Previous
                        </button>


                        <span>
                            Page {page} of {totalPages}
                        </span>


                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage((prev) => prev + 1)}
                        >
                            Next
                        </button>

                    </div>

                </div>

            )}


            {/* REVIEW DETAILS MODAL */}

                {selectedReview &&createPortal (

                    <div
                        className="review-modal-overlay"
                        onClick={() => setSelectedReview(null)}
                    >

                        <div
                            className="review-modal"
                            onClick={(e) => e.stopPropagation()}
                        >

                            {/* MODAL HEADER */}

                            <div className="review-modal-header">

                                <h3>Review Details</h3>

                                <button
                                    type="button"
                                    className="review-modal-close"
                                    onClick={() => setSelectedReview(null)}
                                >
                                    <X size={20} />
                                </button>

                            </div>


                            {/* CUSTOMER DETAILS */}

                            <div className="review-modal-info">

                                <div>
                                    <label>Customer</label>
                                    <p>{selectedReview.customer_name || "Customer"}</p>
                                </div>

                                <div>
                                    <label>Email</label>
                                    <p>{selectedReview.customer_email}</p>
                                </div>

                                <div>
                                    <label>Product</label>
                                    <p>{selectedReview.product_name}</p>
                                </div>

                                <div>
                                    <label>Product ID</label>
                                    <p>{selectedReview.product_id}</p>
                                </div>

                                <div>
                                    <label>Rating</label>
                                    <p className="reviews-rating">
                                        {"★".repeat(selectedReview.rating)}
                                        <span className="reviews-empty-stars">
                                            {"★".repeat(5 - selectedReview.rating)}
                                        </span>
                                        {" "}({selectedReview.rating}/5)
                                    </p>
                                </div>

                                <div>
                                    <label>Status</label>
                                    <p>{selectedReview.status}</p>
                                </div>

                            </div>


                            {/* FULL REVIEW */}

                            <div className="review-modal-content">

                                <label>Customer Review</label>

                                <p>{selectedReview.review}</p>

                            </div>


                            {/* MODAL ACTIONS */}

                            <div className="review-modal-actions">

                                {selectedReview.status === "Approved" ? (

                                    <button
                                        type="button"
                                        className="reviews-reject-btn"
                                        disabled={updatingStatus}
                                        onClick={() =>
                                            handleReviewStatus(selectedReview.id, "rejected")
                                        }
                                    >
                                        Reject Review
                                    </button>

                                ) : (

                                    <button
                                        type="button"
                                        className="reviews-approve-btn"
                                        disabled={updatingStatus}
                                        onClick={() =>
                                            handleReviewStatus(selectedReview.id, "approved")
                                        }
                                    >
                                        Approve Review
                                    </button>

                                )}

                                <button
                                    type="button"
                                    className="review-modal-cancel"
                                    onClick={() => setSelectedReview(null)}
                                >
                                    Close
                                </button>

                            </div>

                        </div>

                    </div>,document.body

                )}

        </div>

    );

}

export default Reviews;
