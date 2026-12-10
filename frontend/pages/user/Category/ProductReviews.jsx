
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    fetchProductRating,
    fetchProductReviews,
    fetchReviewEligibility,
    createProductReview,
    updateProductReview,
        deleteProductReview

} from "../../../features/user/userProductSlice";
import { createPortal } from "react-dom";
import { useToast } from "../../../components/Home page/common/ToastContext";
import { PackageCheck } from "lucide-react";
import "./ProductReviews.css";


function ProductReviews({ productId, isAuthenticated }) {

    const dispatch = useDispatch();

    const { showToast } = useToast();


    // REDUX STATE

    const {
        productRating,
        ratingLoading,
        ratingError,

        productReviews,
        reviewsCount,
        reviewsNext,
        reviewsPrevious,
        reviewsLoading,
        reviewsError,

        reviewEligibility,
        eligibilityLoading,

        reviewSubmitLoading,
        reviewSubmitError,

        reviewUpdateLoading,
        reviewUpdateError,

        reviewDeleteLoading

    } = useSelector((state) => state.userProduct);


    // LOCAL STATE

    const [sortBy, setSortBy] = useState("newest");

    const [page, setPage] = useState(1);

    const [rating, setRating] = useState(0);

    const [review, setReview] = useState("");

    const [editing, setEditing] = useState(false);

    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const [selectedReviewId, setSelectedReviewId] = useState(null);


    // FETCH RATING SUMMARY

    useEffect(() => {

        if (productId) {

            dispatch(fetchProductRating(productId));

        }

    }, [dispatch, productId]);


    // FETCH REVIEWS

    useEffect(() => {

        if (productId) {

            dispatch(fetchProductReviews({
                productId,
                sortBy,
                page,
                pageSize: 5
            }));

        }

    }, [dispatch, productId, sortBy, page]);


    // FETCH REVIEW ELIGIBILITY

    useEffect(() => {

        if (productId && isAuthenticated) {

            dispatch(fetchReviewEligibility(productId));

        }

    }, [dispatch, productId, isAuthenticated]);


    // EDIT EXISTING REVIEW

    const handleEditReview = () => {

        const existingReview = reviewEligibility?.existing_review;

        if (!existingReview) {
            return;
        }

        setRating(existingReview.rating);

        setReview(existingReview.review);

        setEditing(true);

    };

    
    


    // CANCEL EDIT

    const handleCancelEdit = () => {

        setRating(0);

        setReview("");

        setEditing(false);

    };


    // OPEN DELETE CONFIRMATION MODAL

    const handleDeleteClick = (reviewId) => {

        setSelectedReviewId(reviewId);

        setShowDeleteModal(true);

    };



    // CONFIRM DELETE REVIEW

    const handleConfirmDelete = async () => {

        if (!selectedReviewId) {
            return;
        }

        try {

            await dispatch(
                deleteProductReview(selectedReviewId)
            ).unwrap();

            showToast(
                "Review deleted successfully!",
                "success"
            );

            // CLOSE MODAL

            setShowDeleteModal(false);
            setSelectedReviewId(null);

            // RESET FORM

            setRating(0);
            setReview("");
            setEditing(false);

            // REFRESH DATA

            setPage(1);

            dispatch(fetchProductRating(productId));

            dispatch(fetchProductReviews({
                productId,
                sortBy,
                page: 1,
                pageSize: 5
            }));

            dispatch(fetchReviewEligibility(productId));

        } catch (error) {

            showToast(
                typeof error === "string"
                    ? error
                    : "Unable to delete review.",
                "error"
            );

        }

    };


    


    // SUBMIT REVIEW

    const handleSubmitReview = async (e) => {

        e.preventDefault();

        if (rating < 1 || rating > 5) {

            showToast(
                "Please select a rating between 1 and 5.",
                "error"
            );

            return;

        }

        if (!review.trim()) {

            showToast(
                "Please write your review.",
                "error"
            );

            return;

        }


        try {

            if (editing) {

                const reviewId =
                    reviewEligibility?.existing_review?.id;

                await dispatch(
                    updateProductReview({
                        reviewId,
                        rating,
                        review: review.trim()
                    })
                ).unwrap();

                showToast(
                    "Review updated successfully!",
                    "success"
                );

            } else {

                await dispatch(
                    createProductReview({
                        productId,
                        rating,
                        review: review.trim()
                    })
                ).unwrap();

                showToast(
                    "Review submitted successfully!",
                    "success"
                );

            }


            // RESET FORM

            setRating(0);

            setReview("");

            setEditing(false);


            // REFRESH REVIEW DATA

            setPage(1);

            dispatch(fetchProductRating(productId));

            dispatch(fetchProductReviews({
                productId,
                sortBy,
                page: 1,
                pageSize: 5
            }));

            dispatch(fetchReviewEligibility(productId));

        } catch (error) {

            showToast(
                typeof error === "string"
                    ? error
                    : "Unable to submit review.",
                "error"
            );

        }

    };


    // SORT HANDLER

    const handleSortChange = (e) => {

        setSortBy(e.target.value);

        setPage(1);

    };


    // PAGINATION

    const handlePreviousPage = () => {

        if (reviewsPrevious && page > 1) {

            setPage((prev) => prev - 1);

        }

    };


    const handleNextPage = () => {

        if (reviewsNext) {

            setPage((prev) => prev + 1);

        }

    };


    // RATING BREAKDOWN

    const ratingBreakdown = [
        { star: 5, count: productRating?.five_star || 0 },
        { star: 4, count: productRating?.four_star || 0 },
        { star: 3, count: productRating?.three_star || 0 },
        { star: 2, count: productRating?.two_star || 0 },
        { star: 1, count: productRating?.one_star || 0 }
    ];


    // RATING PERCENTAGE

    const getRatingPercentage = (count) => {

        if (!productRating?.total_reviews) {
            return 0;
        }

        return (
            count / productRating.total_reviews
        ) * 100;

    };


    // DATE FORMAT

    const formatDate = (date) => {

        if (!date) {
            return "";
        }

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    };


    // RATING STARS

    const renderStars = (value) => {

        return Array.from({ length: 5 }, (_, index) => (

            <span
                key={index}
                className={
                    index < value
                        ? "review-star filled"
                        : "review-star"
                }
            >
                ★
            </span>

        ));

    };


    // SUBMIT BUTTON LOADING

    const isSubmitting =
        reviewSubmitLoading || reviewUpdateLoading;


    return (

        <section className="product-reviews-section">

            {/* SECTION TITLE */}

            <div className="reviews-heading">

                <h2>Customer Reviews</h2>

                <p>
                    Genuine feedback from our customers
                </p>

            </div>


            {/* RATING SUMMARY */}

            <div className="rating-summary-container">

                <div className="rating-overview">

                    {ratingLoading ? (

                        <p>Loading rating...</p>

                    ) : ratingError ? (

                        <p className="review-error">
                            {ratingError}
                        </p>

                    ) : (

                        <>

                            <h2>
                                {Number(
                                    productRating?.average_rating || 0
                                ).toFixed(1)}
                                <span> / 5</span>
                            </h2>

                            <div className="rating-overview-stars">
                                {renderStars(
                                    Math.round(
                                        productRating?.average_rating || 0
                                    )
                                )}
                            </div>

                            <p>
                                Based on {productRating?.total_reviews || 0} reviews
                            </p>

                        </>

                    )}

                </div>


                {/* STAR BREAKDOWN */}

                <div className="rating-breakdown">

                    {ratingBreakdown.map((item) => (

                        <div
                            className="rating-breakdown-row"
                            key={item.star}
                        >

                            <span className="breakdown-label">
                                {item.star} ★
                            </span>

                            <div className="rating-progress">

                                <div
                                    className="rating-progress-fill"
                                    style={{
                                        width: `${getRatingPercentage(item.count)}%`
                                    }}
                                />

                            </div>

                            <span className="breakdown-count">
                                {item.count}
                            </span>

                        </div>

                    ))}

                </div>

            </div>


            {/* VERIFIED PURCHASE POLICY */}

                <div className="review-policy">
                    <PackageCheck size={20} />

                    <div>
                        <h4>Verified Purchase Policy</h4>

                        <p>
                            Customers can submit a review only after their
                            order item is marked as Delivered or Returned.
                            Reviews for products that have not been purchased
                            are not allowed.
                        </p>
                    </div>
                </div>

                            
                {/* WRITE / EDIT REVIEW */}

                {isAuthenticated && reviewEligibility && (

                    <div className="review-form-container">

                        {reviewEligibility.existing_review && !editing ? (

                            /* EXISTING REVIEW PREVIEW */

                            <div className="own-review-preview">

                              <div className="own-review-heading">

                                    <h3>Your Review</h3>

                                    <span
                                        className={
                                            reviewEligibility.existing_review.is_blocked
                                                ? "review-status rejected"
                                                : "review-status approved"
                                        }
                                    >
                                        {reviewEligibility.existing_review.is_blocked
                                            ? "✕ Rejected"
                                            : "✓ Approved"
                                        }
                                    </span>

                                </div>

                                <div className="own-review-rating">
                                    {renderStars(
                                        reviewEligibility.existing_review.rating
                                    )}
                                </div>

                                <p className="own-review-text">
                                    {reviewEligibility.existing_review.review}
                                </p>

                                <div className="own-review-actions">

                                    <button
                                        type="button"
                                        className="own-review-edit-btn"
                                        onClick={handleEditReview}
                                    >
                                        Edit Review
                                    </button>

                                    <button
                                        type="button"
                                        className="own-review-delete-btn"
                                        onClick={() => handleDeleteClick(
                                            reviewEligibility.existing_review.id
                                        )}
                                        disabled={reviewDeleteLoading}
                                    >
                                        Delete Review
                                    </button>

                                </div>

                            </div>

                        ) : reviewEligibility.can_review || editing ? (

                            /* WRITE / EDIT FORM */

                            <>

                                <h3>
                                    {editing
                                        ? "Edit Your Review"
                                        : "Write a Review"
                                    }
                                </h3>

                                <form onSubmit={handleSubmitReview}>

                                    <div className="review-form-group">

                                        <label>Your Rating</label>

                                        <div className="rating-select">

                                            {Array.from(
                                                { length: 5 },
                                                (_, index) => {

                                                    const star = index + 1;

                                                    return (

                                                        <button
                                                            key={star}
                                                            type="button"
                                                            className={
                                                                star <= rating
                                                                    ? "rating-select-star active"
                                                                    : "rating-select-star"
                                                            }
                                                            onClick={() => setRating(star)}
                                                            aria-label={`${star} star rating`}
                                                        >
                                                            ★
                                                        </button>

                                                    );

                                                }
                                            )}

                                        </div>

                                    </div>

                                    <div className="review-form-group">

                                        <label htmlFor="product-review">
                                            Your Review
                                        </label>

                                        <textarea
                                            id="product-review"
                                            value={review}
                                            onChange={(e) => setReview(e.target.value)}
                                            placeholder="Share your experience with this product..."
                                            rows={4}
                                            maxLength={1000}
                                            required
                                        />

                                        <span className="review-character-count">
                                            {review.length}/1000
                                        </span>

                                    </div>

                                    <div className="review-form-actions">

                                        <button
                                            type="submit"
                                            className="submit-review-btn"
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting
                                                ? "Submitting..."
                                                : editing
                                                    ? "Update Review"
                                                    : "Submit Review"
                                            }
                                        </button>

                                        {editing && (

                                            <button
                                                type="button"
                                                className="cancel-review-btn"
                                                onClick={handleCancelEdit}
                                                disabled={isSubmitting}
                                            >
                                                Cancel
                                            </button>

                                        )}

                                    </div>

                                </form>

                            </>

                        ) : null}

                    </div>

                )}



            {/* REVIEW LIST HEADER */}

            <div className="reviews-list-header">

                <h3>
                    All Reviews ({reviewsCount})
                </h3>

                <select
                    value={sortBy}
                    onChange={handleSortChange}
                    aria-label="Sort reviews"
                >

                    <option value="newest">Newest First</option>

                    <option value="oldest">Oldest First</option>

                    <option value="highest_rating">
                        Highest Rating
                    </option>

                    <option value="lowest_rating">
                        Lowest Rating
                    </option>

                </select>

            </div>


            {/* REVIEW LOADING */}

            {reviewsLoading ? (

                <div className="reviews-loading">
                    Loading reviews...
                </div>

            ) : reviewsError ? (

                <div className="review-error">
                    {reviewsError}
                </div>

            ) : productReviews.length === 0 ? (

                <div className="no-reviews">

                    <h3>No Reviews Yet</h3>

                    <p>
                        Be the first to share your experience with this product.
                    </p>

                </div>

            ) : (

                <>

                    {/* REVIEW ITEMS */}

                    <div className="reviews-list">

                        {productReviews.map((item) => (

                            <div
                                className="review-card"
                                key={item.id}
                            >

                                <div className="review-card-header">

                                    <div className="review-user-info">

                                        {item.user_profile_picture ? (

                                            <img
                                                src={item.user_profile_picture}
                                                alt={item.user_name || "Customer"}
                                                className="review-user-image"
                                            />

                                        ) : (

                                            <div className="review-user-placeholder">
                                                {item.user_name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "U"
                                                }
                                            </div>

                                        )}

                                        <div>

                                            <h4>
                                                {item.user_name || "Customer"}
                                            </h4>
                                            <span className="review-user-email">
                                                {item.user_email}
                                            </span>

                                            <span className="review-date">
                                                {formatDate(item.created_at)}
                                            </span>

                                        </div>

                                    </div>

                                  

                                      <div className="review-card-header-actions">

                                                <div>
                                                    {item.is_own_review && (
                                                        <span className="related-own-review">
                                                            YOUR REVIEW
                                                        </span>
                                                    )}
                                                </div>

                                                <span
                                                    className={
                                                        item.is_blocked
                                                            ? "review-status rejected"
                                                            : "review-status approved"
                                                    }
                                                >
                                                    {item.is_blocked ? "✕ Rejected" : "✓ Approved"}
                                                </span>

                                            </div>

                                </div>


                                {/* REVIEW RATING */}

                                <div className="review-card-rating">

                                    {renderStars(item.rating)}

                                </div>


                                {/* REVIEW TEXT */}

                                <p className="review-card-text">
                                    {item.review}
                                </p>


                                {/* UPDATED DATE */}

                                {item.updated_at &&
                                    item.updated_at !== item.created_at && (

                                        <p className="review-updated-date">
                                            Edited on {formatDate(item.updated_at)}
                                        </p>

                                    )}

                            </div>

                        ))}

                    </div>


                    {/* PAGINATION */}

                    {/* PAGINATION */}

                    <div className="reviews-pagination">
                        <div className="reviews-pagination-controls">

                            <button
                                onClick={handlePreviousPage}
                                disabled={!reviewsPrevious || reviewsLoading}
                            >
                                Previous
                            </button>

                            <span>
                                Page {page}
                            </span>

                            <button
                                onClick={handleNextPage}
                                disabled={!reviewsNext || reviewsLoading}
                            >
                                Next
                            </button>

                        </div>
                    </div>

                </>

            )}


            {/* DELETE CONFIRMATION MODAL */}

            {showDeleteModal &&createPortal (

                <div className="delete-modal-overlay">

                    <div
                        className="delete-confirmation-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-modal-title"
                    >

                        <div className="delete-modal-icon">
                            !
                        </div>

                        <h3 id="delete-modal-title">
                            Delete Review?
                        </h3>

                        <p>
                            Are you sure you want to delete your review?
                            This action cannot be undone.
                        </p>

                        <div className="delete-modal-actions">

                            <button
                                type="button"
                                className="delete-modal-cancel"
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setSelectedReviewId(null);
                                }}
                                disabled={reviewDeleteLoading}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="delete-modal-confirm"
                                onClick={handleConfirmDelete}
                                disabled={reviewDeleteLoading}
                            >
                                {reviewDeleteLoading
                                    ? "Deleting..."
                                    : "Delete Review"
                                }
                            </button>

                        </div>

                    </div>

                </div>,document.body

            )}

        </section>

    );

}

export default ProductReviews;
