
import React, { useEffect, useState } from 'react';

import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import {
    fetchCategoryById,
    toggleCategoryStatus,
    clearCategoryError,
    clearCategoryMessage
} from '../../../features/adminfeatures/categorySlice';

import './CategoryInfo.css';


function CategoryInfo() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { id } = useParams();

    const {
        selectedCategory,
        loading,
        stats_product,
        error
    } = useSelector((state) => state.category);


    const [showStatusPopup, setShowStatusPopup] = useState(false);
    const [statusLoading, setStatusLoading] = useState(false);


    // Fetch Specific Category
    useEffect(() => {
        dispatch(clearCategoryError());
        dispatch(clearCategoryMessage());
        dispatch(fetchCategoryById(id));
    }, [dispatch, id]);

    // Navigate to Edit Page
    const handleEdit = () => {

        navigate(`/admin/categories/${id}/edit/`);

    };

// Open Status Confirmation Popup
const handleStatusClick = () => {
    setShowStatusPopup(true);
};

// Close Status Confirmation Popup
const handleCancelStatus = () => {
    setShowStatusPopup(false);
};

// Confirm Status Change
const handleConfirmStatus = async () => {
    setStatusLoading(true);

    try {
        await dispatch(toggleCategoryStatus(id)).unwrap();

        setShowStatusPopup(false);

        // Fetch updated category details
        dispatch(fetchCategoryById(id));

    } catch (error) {
        console.log('Category status update error:', error);
    } finally {
        setStatusLoading(false);
    }
};


    // Loading
    if (loading && !selectedCategory) {

        return (
            <div className="category-info-page">
                <p>Loading category details...</p>
            </div>
        );

    }


    // Error or Category Not Found
    if (error || !selectedCategory) {

        return (

            <div className="category-info-page">

                <p className="category-error">
                    {typeof error === 'string'
                        ? error
                        : error?.error || error?.detail || 'Category not found'}
                </p>

                <button
                    onClick={() => navigate('/admin/categories/')}
                >
                    Back to Categories
                </button>

            </div>

        );

    }


    return (

        <div className="category-info-page">

            {/* Header */}
            <div className="category-info-header">

                <div>
                    <h2>Category Information</h2>
                    <p>View category details</p>
                </div>

                <button
                    onClick={() => navigate('/admin/categories/')}
                >
                    Back to Categories
                </button>

            </div>


            {/* Category Details */}
            <div className="category-info-card">

                {/* Product Statistics */}
                <div className="category-product-stats">

                    <h3>Product Statistics</h3>

                    <div className="category-stats-cards">

                        <div className="category-stat-card">
                            <h4>Total Products</h4>
                            <p>{stats_product?.total_products ?? 0}</p>
                        </div>

                        <div className="category-stat-card">
                            <h4>Active Products</h4>
                            <p>{stats_product?.active_products ?? 0}</p>
                        </div>

                        <div className="category-stat-card">
                            <h4>Inactive Products</h4>
                            <p>{stats_product?.inactive_products ?? 0}</p>
                        </div>

                    </div>

                </div>

                {/* Image */}
                <div className="category-info-image">

                    {selectedCategory.image_url ? (

                        <img
                            src={selectedCategory.image_url}
                            alt={selectedCategory.category_name}
                        />

                    ) : (

                        <div className="no-category-image">
                            No Image Available
                        </div>

                    )}

                </div>


                {/* Details */}
                <div className="category-info-details">

                    <h3>{selectedCategory.category_name}</h3>


                    <div className="category-detail-row">

                        <strong>Category ID:</strong>

                        <span>{selectedCategory.id}</span>

                    </div>


                    <div className="category-detail-row">

                        <strong>Description:</strong>

                        <span>
                            {selectedCategory.description || 'No description available'}
                        </span>

                    </div>


                    <div className="category-detail-row">

                        <strong>Status:</strong>

                        <span
                            className={
                                selectedCategory.status === 'Active'
                                    ? 'category-status active'
                                    : 'category-status inactive'
                            }
                        >
                            {selectedCategory.status}
                        </span>

                    </div>
                    {/* Category Offer */}
                        <div className="category-detail-row">

                            <strong>Category Offer:</strong>

                            {selectedCategory.is_category_offer_active ? (

                                <span className="category-offer-active">
                                    {selectedCategory.category_offer_percentage}% OFF
                                </span>

                            ) : (

                                <span className="category-no-offer">
                                    No Offer
                                </span>

                            )}

                        </div>


                    <div className="category-detail-row">

                        <strong>Created At:</strong>

                        <span>
                            {new Date(
                                selectedCategory.created_at
                            ).toLocaleDateString()}
                        </span>

                    </div>


                    <div className="category-detail-row">

                        <strong>Updated At:</strong>

                        <span>
                            {new Date(
                                selectedCategory.updated_at
                            ).toLocaleDateString()}
                        </span>

                    </div>


                    {/* Action Buttons */}
                    <div className="category-info-actions">

                        <button
                            className="edit-category-btn"
                            onClick={handleEdit}
                        >
                            Edit Category
                        </button>

                    <button
                    className="delete-category-btn"
                    onClick={handleStatusClick}
                >
                    {selectedCategory.status === 'Active'
                        ? 'Deactivate Category'
                        : 'Activate Category'}
                </button>

                    </div>

                </div>

            </div>


           {/* Status Confirmation Popup */}
                {showStatusPopup && (

                    <div className="delete-popup-overlay">

                        <div className="delete-popup">

                            <h3>
                                {selectedCategory.status === 'Active'
                                    ? 'Deactivate Category?'
                                    : 'Activate Category?'}
                            </h3>

                            <p>
                                Are you sure you want to
                                <strong>
                                    {selectedCategory.status === 'Active'
                                        ? ' deactivate '
                                        : ' activate '}
                                    {selectedCategory.category_name}
                                </strong>?
                            </p>

                            <p>
                                {selectedCategory.status === 'Active'
                                    ? 'This category will become inactive and will no longer be available for customers.'
                                    : 'This category will become active and available for customers.'}
                            </p>

                            <div className="delete-popup-actions">

                                <button
                                    onClick={handleCancelStatus}
                                    disabled={statusLoading}
                                >
                                    Cancel
                                </button>

                                <button
                                    onClick={handleConfirmStatus}
                                    disabled={statusLoading}
                                >
                                    {statusLoading
                                        ? 'Updating...'
                                        : 'Confirm'}
                                </button>

                            </div>

                        </div>

                    </div>

                )}

        </div>

    );

}

export default CategoryInfo;
