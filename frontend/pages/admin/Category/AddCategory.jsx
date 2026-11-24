
import React from 'react';

import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { addCategory,clearCategoryError,clearCategoryMessage } from '../../../features/adminfeatures/categorySlice';
import CategoryForm from './CategoryForm';

import './AddCategory.css';


function AddCategory() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { loading, error } = useSelector(
        (state) => state.category
    );


    // Add Category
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

        if (categoryData.image) {

            formData.append(
                'image',
                categoryData.image
            );

        }

        try {

            const response = await dispatch(
                addCategory(formData)
            ).unwrap();

            const newCategoryId = response.data.id;

            navigate('/admin/categories/');

        } catch (error) {

            console.log('Category creation failed:', error);

        }

    };


    // Cancel
    const handleCancel = () => {

        navigate('/admin/categories/');

    };


    return (

        <div className="add-category-page">

            <div className="category-page-header">

                <h2>Add Category</h2>

                <p>Create a new product category</p>

            </div>


            {error && (

                <p className="category-error">

                    {typeof error === 'string'
                        ? error
                        : error.detail || error.error || 'Unable to add category'}

                </p>

            )}


            <CategoryForm
                onSubmit={handleSubmit}
                onCancel={handleCancel}
                loading={loading}
                errors={error && typeof error === 'object' ? error : null}            />

        </div>

    );

}

export default AddCategory;
