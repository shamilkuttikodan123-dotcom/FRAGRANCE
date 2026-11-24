import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchProducts,
    clearProductError
} from "../../../features/adminfeatures/productSlice";
import "./ProductList.css";
function ProductList() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        products,
        count,
        next,
        previous,
        loading,
        error,
        stats
    } = useSelector((state) => state.product);


    // Search
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    // Filter
    const [status, setStatus] = useState("");

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);

    const pageSize = 5;


    useEffect(() => {

        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setCurrentPage(1);
        }, 400);

        return () => clearTimeout(timer);

    }, [searchInput]);


    // Fetch products
    useEffect(() => {

        dispatch(
            fetchProducts({
                page: currentPage,
                page_size: pageSize,
                search: search,
                status: status
            })
        );

    }, [dispatch, currentPage, search, status]);


    // Total pages
    const totalPages = Math.ceil(count / pageSize);

    const startItem = count === 0
        ? 0
        : (currentPage - 1) * pageSize + 1;

    const endItem = Math.min(currentPage * pageSize, count);


    // Price formatting
    const formatPrice = (price) => {

        if (price === null || price === undefined) {
            return "—";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(price));
    };


    // Search clear
    const handleClearSearch = () => {
        setSearchInput("");
        setSearch("");
        setCurrentPage(1);
    };


    // Filter change
    const handleFilterChange = (event) => {
        setStatus(event.target.value);
        setCurrentPage(1);
    };


    // Previous page
    const handlePrevious = () => {

        if (previous && currentPage > 1) {
            setCurrentPage((page) => page - 1);
        }

    };


    // Next page
    const handleNext = () => {

        if (next && currentPage < totalPages) {
            setCurrentPage((page) => page + 1);
        }

    };


    


    return (

        <div className="product-list-page">

            {/* PAGE HEADER */}
            <div className="product-list-header">

                <div>
                    <h1>Products</h1>
                    <p>Manage and organize your products</p>
                </div>

                <button
                    className="add-product-btn"
                    onClick={() => navigate("/admin/products/add")}
                >
                    <span>+</span>
                    Add Product
                </button>

            </div>

            {/* product stats  */}
        <div className="product-stats-container">

                <div className="product-stat-card">
                    <p>Active Products</p>
                    <h2>{stats?.active_products ?? 0}</h2>
                </div>

                <div className="product-stat-card">
                    <p>Inactive Products</p>
                    <h2>{stats?.inactive_products ?? 0}</h2>
                </div>

                <div className="product-stat-card">
                    <p>In Stock</p>
                    <h2>{stats?.in_stock_products ?? 0}</h2>
                </div>

                <div className="product-stat-card">
                    <p>Out of Stock</p>
                    <h2>{stats?.out_of_stock_products ?? 0}</h2>
                </div>

            </div>

            {/* PRODUCT TABLE CARD */}
            <div className="product-table-card">

                {/* TOOLBAR */}
                <div className="product-toolbar">

                    <div className="product-search">

                        <span className="product-search-icon">
                            ⌕
                        </span>

                        <input
                            type="text"
                            placeholder="Search product name..."
                            value={searchInput}
                            onChange={(event) =>
                                setSearchInput(event.target.value)
                            }
                        />

                        {searchInput && (
                            <button
                                type="button"
                                className="clear-search-btn"
                                onClick={handleClearSearch}
                            >
                                ×
                            </button>
                        )}

                    </div>


                    <div className="product-toolbar-actions">

                        <select
                            value={status}
                            onChange={handleFilterChange}
                            className="product-filter"
                        >
                            <option value="">All Status</option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="In Stock">In Stock</option>
                            <option value="Out of Stock">Out of Stock</option>
                        </select>

                    </div>

                </div>


                {/* BACKEND ERROR */}
    {/* BACKEND ERROR */}
{error && (

    <div className="product-error">

        <span className="product-error-icon">!</span>

        <div>
            <strong>Something went wrong</strong>

            {typeof error === "string" ? (
                <p>{error}</p>
            ) : (
                Object.entries(error).map(([field, messages]) => (
                    <p key={field}>
                        {field}: {Array.isArray(messages)
                            ? messages.join(", ")
                            : String(messages)}
                    </p>
                ))
            )}

        </div>

        <button
            type="button"
            onClick={() => dispatch(clearProductError())}
            aria-label="Close error"
        >
            ×
        </button>

    </div>

)}


                {/* TABLE */}
                <div className="product-table-wrapper">

                    <table className="product-table">

                        <thead>
                            <tr>
                                <th>PRODUCT</th>
                                <th>CATEGORY</th>
                                <th>OFFER</th>                                
                                <th>TOTAL QUANTITY</th>
                                <th>STOCK STATUS</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>


                        <tbody>

                            {loading ? (

                                <tr>
                                    <td colSpan="6">
                                        <div className="product-loading">
                                            <div className="product-spinner"></div>
                                            <p>Loading products...</p>
                                        </div>
                                    </td>
                                </tr>

                            ) : products.length === 0 ? (

                              <tr>
                                  <td colSpan="7">
                                      <div className="product-empty">
                                          <h3>No Products Found</h3>
                                          <p>No products available.</p>
                                      </div>
                                  </td>
                              </tr>


                            ) : (

                                products.map((product) => (

                                    <tr key={product.id}>

                                        {/* PRODUCT */}
                                        <td>

                                            <div className="product-info">

                                                <div className="product-image">

                                                    {product.image ? (

                                                        <img
                                                            src={product.image}
                                                            alt={product.product_name}
                                                        />

                                                    ) : (

                                                        <span>✧</span>

                                                    )}

                                                </div>


                                                <div className="product-name">

                                                    <strong>
                                                        {product.product_name}
                                                    </strong>

                                                    <small>
                                                        ID: #{product.id}
                                                    </small>

                                                </div>

                                            </div>

                                        </td>


                                        {/* CATEGORY */}
                                        <td>
                                            <span className="product-category">
                                                {product.category_name || "—"}
                                            </span>
                                        </td>
                                        {/* OFFER */}

                                      <td>
                                          <strong className="product-offer">
                                              {product.is_product_offer_active &&
                                              Number(product.offer_percentage) > 0
                                                  ? `${product.offer_percentage}% OFF`
                                                  : "No Offer"}
                                          </strong>
                                      </td>

                                        {/* TOTAL QUANTITY */}
                                      <td>
                                          <strong className="product-quantity">
                                              {product.product_total_quantity ?? 0}
                                          </strong>
                                      </td>


                                        {/* STOCK STATUS */}
                                        <td>

                                            <span
                                                className={`stock-badge ${
                                                    product.status === "In Stock"
                                                        ? "in-stock"
                                                        : "out-stock"
                                                }`}
                                            >
                                                {product.status || "—"}
                                            </span>

                                        </td>


                                        {/* ACTIVE STATUS */}
                                        <td>

                                            <span
                                                className={`active-badge ${
                                                    product.is_active
                                                        ? "active"
                                                        : "inactive"
                                                }`}
                                            >
                                                {product.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>

                                        </td>


                                        {/* ACTIONS */}
                                        <td>

                                            <div className="product-action-buttons">

                                                <button
                                                    type="button"
                                                    className="view-product-btn"
                                                    onClick={() =>
                                                        navigate(
                                                            `/admin/products/${product.id}/`
                                                        )
                                                    }
                                                >
                                                    View
                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))

                            )}

                        </tbody>

                    </table>

                </div>


                {/* PAGINATION */}
                {!loading && products.length > 0 && (

                    <div className="product-pagination">

                        <div className="pagination-controls">

                            <button
                                type="button"
                                onClick={handlePrevious}
                                disabled={!previous}
                            >
                                Previous
                            </button>

                            <span>
                                Page {currentPage} of {totalPages}
                            </span>

                            <button
                                type="button"
                                onClick={handleNext}
                                disabled={!next}
                            >
                                Next
                            </button>

                        </div>

                    </div>

                )}

            </div>

        </div>

    );

}

export default ProductList;