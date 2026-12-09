import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { fetchCategories, clearCategoryError, clearCategoryMessage } from '../../../features/adminfeatures/categorySlice';
import './Category.css';

function Category() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        categories,
        count,
        next,
        previous,
        stats,
        loading,
        error
    } = useSelector((state) => state.category);

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('All');
    const [page, setPage] = useState(1);
    const pageSize = 5;

    // Fetch categories
    useEffect(() => {

        dispatch(fetchCategories({
            search,
            status,
            page,
            page_size: pageSize
        }));

    }, [dispatch, search, status, page]);

    // Clear errors and messages
    useEffect(() => {

        dispatch(clearCategoryError());
        dispatch(clearCategoryMessage());

    }, [dispatch]);

    // Navigate to Add Category page
    const handleAddCategory = () => {

        navigate('/admin/categories/add/');

    };

    // Navigate to Category Info page
    const handleCategoryClick = (id) => {

        navigate(`/admin/categories/${id}/`);

    };

    // Search
    const handleSearch = (e) => {

        setSearch(e.target.value);
        setPage(1);

    };

    // Clear Search
    const handleClearSearch = () => {

        setSearch('');
        setPage(1);

    };

    // Status Filter
    const handleStatusChange = (e) => {

        setStatus(e.target.value);
        setPage(1);

    };

    // Pagination
    const handlePrevious = () => {

        if (previous) {
            setPage((prev) => prev - 1);
        }

    };

    const handleNext = () => {

        if (next) {
            setPage((prev) => prev + 1);
        }

    };

    const totalPages = Math.ceil(count / pageSize);

    return (

        <div className="category-page">

            {/* Header */}
            <div className="category-header">

                <div>
                    <h2>Category Management</h2>
                    <p>Manage your product categories</p>
                </div>

                <button
                    className="add-category-btn"
                    onClick={handleAddCategory}
                >
                    + Add Category
                </button>

            </div>

            {/* Category Statistics */}
            <div className="category-stats">

                <div className="category-stat-card">

                    <h3>Total Categories</h3>
                    <p>{stats?.total ?? 0}</p>

                </div>

                <div className="category-stat-card">

                    <h3>Active Categories</h3>
                    <p>{stats?.active ?? 0}</p>

                </div>

                <div className="category-stat-card">

                    <h3>Inactive Categories</h3>
                    <p>{stats?.inactive ?? 0}</p>

                </div>

            </div>

            {/* Search */}
            <div className="category-search">

                <input
                    type="text"
                    placeholder="Search categories..."
                    value={search}
                    onChange={handleSearch}
                />

                {search && (
                    <button onClick={handleClearSearch}>
                        Clear
                    </button>
                )}

                {/* Status Filter */}
                <select
                    value={status}
                    onChange={handleStatusChange}
                >
                    <option value="All">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                </select>

            </div>

            {/* Error */}
            {error && (
                <p className="category-error">
                    {typeof error === 'string'
                        ? error
                        : error.detail || 'Something went wrong'}
                </p>
            )}

            {/* Category List */}
            <div className="category-list">

                {loading ? (

                    <p>Loading categories...</p>

                ) : categories.length === 0 ? (

                    <p>No categories found.</p>

                ) : (

                    <div className="category-grid">

                        <div className="category-table-header">
                            <div>Image</div>
                            <div>Category ID</div>
                            <div>Category Name</div>
                            <div>Status</div>
                            <div>Offer</div>
                            <div>Created Date</div>
                        </div>

                        {categories.map((category) => (

                            <div
                                className="category-card"
                                key={category.id}
                                onClick={() => handleCategoryClick(category.id)}
                            >

                                {/* Image */}
                                <div className="category-image">

                                    {category.image_url ? (

                                        <img
                                            src={category.image_url}
                                            alt={category.category_name}
                                        />

                                    ) : (

                                        <div className="no-category-image">
                                            No Image
                                        </div>

                                    )}

                                </div>

                                <div className="category-field">
                                    <p>{category.id}</p>
                                </div>

                                <div className="category-field">
                                    <p>{category.category_name}</p>
                                </div>

                                <div className="category-field">

                                    <span
                                        className={
                                            category.status === 'Active'
                                                ? 'category-status active'
                                                : 'category-status inactive'
                                        }
                                    >
                                        {category.status}
                                    </span>

                                </div>

                                {/* Category Offer */}

                                    <div className="category-field">

                                        {category.is_category_offer_active ? (

                                            <span className="category-offer-active">
                                                {category.category_offer_percentage}% OFF
                                            </span>

                                        ) : (

                                            <span className="category-no-offer">
                                                No Offer
                                            </span>

                                        )}

                                    </div>




                                
                                <div className="category-field">
                                    <p>
                                        {category.created_at
                                            ? new Date(category.created_at).toLocaleDateString('en-IN')
                                            : 'N/A'}
                                    </p>
                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

            {/* Pagination */}
            {count > 0 && (

                <div className="category-pagination">

                    <button
                        onClick={handlePrevious}
                        disabled={!previous || loading}
                    >
                        Previous
                    </button>

                    <span>
                        Page {page} of {totalPages}
                    </span>

                    <button
                        onClick={handleNext}
                        disabled={!next || loading}
                    >
                        Next
                    </button>

                </div>

            )}

        </div>

    );

}

export default Category;