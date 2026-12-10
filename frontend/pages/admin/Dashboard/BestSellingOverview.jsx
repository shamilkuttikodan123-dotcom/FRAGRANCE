

// components/BestSellingOverview.jsx

import './BestSellingOverview.css';

const BestSellingOverview = ({
    products = {},
    categories = [],
    currentPage = 1,
    productsLoading = false,
    productsError = null,
    onProductPageChange,
}) => {

    // Paginated products
    const productList = products?.results || [];

    // Total products and pages
    const totalProducts = products?.count || 0;
    const totalPages = Math.ceil(totalProducts / 5);


    const formatCurrency = (value) => {

        return `₹${Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    };


    const getImageUrl = (image) => {

        if (!image) {
            return null;
        }

        if (typeof image === "string") {
            return image;
        }

        return image.url || image.image_url || null;

    };


    return (

        <section className="dashboard-section">

            <div className="dashboard-section-header">
                <h2>Best Selling</h2>
            </div>


            <div className="best-selling-grid">


                {/* ================================= */}
                {/* BEST SELLING PRODUCTS */}
                {/* ================================= */}

                <div className="best-selling-card">

                    <div className="best-selling-card-header">

                        <div>
                            <h3>Best Selling Products</h3>
                            <p>Top 10 products based on quantity sold</p>
                        </div>

                        <span className="best-selling-count">
                            Top 10
                        </span>

                    </div>


                    {productsLoading ? (

                        <div className="best-selling-empty">
                            Loading products...
                        </div>

                    ) : productsError ? (

                        <div className="best-selling-empty">
                            {productsError}
                        </div>

                    ) : productList.length === 0 ? (

                        <div className="best-selling-empty">
                            No product sales available.
                        </div>

                    ) : (

                        <>

                            <div className="best-selling-list">

                                {productList.map((product) => {

                                    const imageUrl = getImageUrl(
                                        product.image_url
                                    );

                                    return (

                                        <div
                                            className="best-selling-product"
                                            key={product.product_id}
                                        >

                                            <div className="best-selling-rank">
                                                #{product.rank}
                                            </div>


                                            <div className="best-selling-product-image">

                                                {imageUrl ? (

                                                    <img
                                                        src={imageUrl}
                                                        alt={product.product_name}
                                                    />

                                                ) : (

                                                    <div className="product-image-placeholder">
                                                        No Image
                                                    </div>

                                                )}

                                            </div>


                                            <div className="best-selling-product-info">

                                                <h4>
                                                    {product.product_name}
                                                </h4>

                                                <p>
                                                    {product.category || "Uncategorized"}
                                                </p>

                                                <span>
                                                    {product.products_sold} sold
                                                </span>

                                            </div>


                                            <div className="best-selling-product-revenue">

                                                <strong>
                                                    {formatCurrency(product.revenue)}
                                                </strong>

                                                <span>Revenue</span>

                                            </div>

                                        </div>

                                    );

                                })}

                            </div>


                            {/* PRODUCT PAGINATION */}

                            {totalPages > 1 && (

                                <div className="best-selling-pagination">

                                    <button
                                        type="button"
                                        disabled={
                                            currentPage === 1 ||
                                            productsLoading
                                        }
                                        onClick={() =>
                                            onProductPageChange(currentPage - 1)
                                        }
                                    >
                                        Previous
                                    </button>


                                    <span>
                                        Page {currentPage} of {totalPages}
                                    </span>


                                    <button
                                        type="button"
                                        disabled={
                                            currentPage >= totalPages ||
                                            productsLoading
                                        }
                                        onClick={() =>
                                            onProductPageChange(currentPage + 1)
                                        }
                                    >
                                        Next
                                    </button>

                                </div>

                            )}

                        </>

                    )}

                </div>



                {/* ================================= */}
                {/* BEST SELLING CATEGORIES */}
                {/* ================================= */}

                <div className="best-selling-card">

                    <div className="best-selling-card-header">

                        <div>
                            <h3>Best Selling Categories</h3>
                            <p>Top 5 categories based on quantity sold</p>
                        </div>

                        <span className="best-selling-count">
                            Top 5
                        </span>

                    </div>


                    {categories.length === 0 ? (

                        <div className="best-selling-empty">
                            No category sales available.
                        </div>

                    ) : (

                        <div className="best-selling-category-list">

                            {categories.map((category) => (

                                <div
                                    className="best-selling-category"
                                    key={category.category_id}
                                >

                                    <div className="best-selling-rank">
                                        #{category.rank}
                                    </div>


                                    <div className="best-selling-category-info">

                                        <h4>
                                            {category.category_name}
                                        </h4>

                                        <span>
                                            {category.products_sold} products sold
                                        </span>

                                    </div>


                                    <div className="best-selling-category-revenue">

                                        <strong>
                                            {formatCurrency(category.revenue)}
                                        </strong>

                                        <span>Revenue</span>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>


            </div>

        </section>

    );

};

export default BestSellingOverview;
