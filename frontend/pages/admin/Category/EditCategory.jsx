
import React, { useEffect } from 'react';

import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import {
    fetchCategoryById,
    editCategory,
    clearCategoryError,
    clearCategoryMessage
} from '../../../features/adminfeatures/categorySlice';

import CategoryForm from './CategoryForm';

import './EditCategory.css';


function EditCategory() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { id } = useParams();

    const {
        selectedCategory,
        loading,
        error
    } = useSelector((state) => state.category);


    // Fetch Existing Category
    useEffect(() => {

        dispatch(clearCategoryError());
        dispatch(clearCategoryMessage());

        dispatch(fetchCategoryById(id));

    }, [dispatch, id]);


    // Update Category
    const handleSubmit = async (categoryData) => {

        dispatch(clearCategoryError());
        dispatch(clearCategoryMessage());

        const formData = new FormData();

        formData.append(
            'category_name',
            categoryData.category_name
        );

        formData.append(
            'description',
            categoryData.description
        );

        formData.append(
            'status',
            categoryData.status
        );
        // Category Offer
        formData.append(
            'is_category_offer_active',
            categoryData.is_category_offer_active
        );

        formData.append(
            'category_offer_percentage',
            categoryData.category_offer_percentage
        );

        // Append image only if a new image is selected
        if (categoryData.image) {

            formData.append(
                'image',
                categoryData.image
            );

        }

        try {

            await dispatch(
                editCategory({
                    id,
                    formData
                })
            ).unwrap();

            // Navigate to Category Info
            navigate(`/admin/categories/`);

        } catch (error) {

            console.log('Category update failed:', error);

        }

    };


    // Cancel Editing
    const handleCancel = () => {

        navigate(`/admin/categories/${id}/`);

    };


    // Loading
    if (loading && !selectedCategory) {

        return (
            <div className="edit-category-page">
                <p>Loading category details...</p>
            </div>
        );

    }


    // Error or Category Not Found
    if (!selectedCategory) {

        return (

            <div className="edit-category-page">

                <p className="category-error">

                    {typeof error === 'string'
                        ? error
                        : error?.detail || error?.error || 'Category not found'}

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

        <div className="edit-category-page">

            {/* Header */}
            <div className="category-page-header">

                <h2>Edit Category</h2>

                <p>Update your category information</p>

            </div>


            {/* Category Form */}
            {error && typeof error === 'string' && (

                <p className="category-error">
                    {error}
                </p>

            )}

            <CategoryForm
                initialData={selectedCategory}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
                loading={loading}
                errors={typeof error === 'object' ? error : null}
                submitLabel="Update Category"
            />

        </div>

    );

}

export default EditCategory;
