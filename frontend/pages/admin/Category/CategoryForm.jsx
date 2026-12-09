
import React, { useEffect, useState } from 'react';
import './CategoryForm.css'
function CategoryForm({
    initialData = null,
    onSubmit,
    onCancel,
    loading,
    errors,
    submitLabel = 'Add Category'
}) {

    const [formData, setFormData] = useState({
        category_name: '',
        description: '',
        status: 'Active',
        image: null,
        is_category_offer_active: false,
        category_offer_percentage: '0'
    });


    // Load Existing Category Data
    useEffect(() => {

        if (initialData) {

            setFormData({
                category_name: initialData.category_name || '',
                description: initialData.description || '',
                status: initialData.status || 'Active',
                image: null,
                is_category_offer_active:
                    initialData.is_category_offer_active || false,

                category_offer_percentage:
                    initialData.category_offer_percentage ?? '0'
            });

        }

    }, [initialData]);


    // Handle Input Changes
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

    };

        const handleOfferToggle = (e) => {

        setFormData((previous) => ({
            ...previous,
            is_category_offer_active: e.target.checked
        }));

    };


    // Handle Image
    const handleImageChange = (e) => {

        setFormData((previous) => ({
            ...previous,
            image: e.target.files[0] || null
        }));

    };


    // Submit Form
    const handleSubmit = (e) => {

        e.preventDefault();

        onSubmit(formData);

    };


    return (

        <form
            className="category-form"
            onSubmit={handleSubmit}
        >

            {/* Category Name */}
            <div className="form-group">

                <label>Category Name</label>

                <input
                    type="text"
                    name="category_name"
                    value={formData.category_name}
                    onChange={handleChange}
                    placeholder="Enter category name"
                    required
                />

                {errors?.category_name && (
                    <p className="field-error">
                        {errors.category_name[0]}
                    </p>
                )}

            </div>


            {/* Description */}
            <div className="form-group">

                <label>Description</label>

                <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Enter category description"
                />

                {errors?.description && (
                    <p className="field-error">
                        {errors.description[0]}
                    </p>
                )}

            </div>


            {/* Status */}
            <div className="form-group">

                <label>Status</label>

                <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                >

                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>

                </select>

            </div>

            {/* Category Offer */}
                <div className="form-group">

                
                        <input
                            type="checkbox"
                            checked={formData.is_category_offer_active}
                            onChange={handleOfferToggle}
                        />
                        <label htmlFor="">Enable Category Offer</label>
                </div>


                {/* Offer Percentage */}
                {formData.is_category_offer_active && (

                    <div className="form-group">

                        <label>Offer Percentage (%)</label>

                        <input
                            type="number"
                            name="category_offer_percentage"
                            value={formData.category_offer_percentage}
                            onChange={handleChange}
                            placeholder="Enter offer percentage"
                            min="0.01"
                            max="100"
                            step="0.01"
                            required
                        />

                        {errors?.category_offer_percentage && (
                            <p className="field-error">
                                {errors.category_offer_percentage[0]}
                            </p>
                        )}

                    </div>

                )}


            {/* Existing Image Preview */}
            {initialData?.image_url && (

                <div className="form-group">

                    <label>Current Image</label>

                    <img
                        src={initialData.image_url}
                        alt="Current category"
                        className="current-category-image"
                    />

                </div>

            )}


            {/* New Image */}
            <div className="form-group">

                <label>
                    {initialData ? 'Change Category Image' : 'Category Image'}
                </label>

                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                />

                {errors?.image && (
                    <p className="field-error">
                        {errors.image[0]}
                    </p>
                )}

            </div>


            {/* Buttons */}
            <div className="category-form-buttons">

                <button
                    type="submit"
                    disabled={loading}
                >
                    {loading ? 'Please wait...' : submitLabel}
                </button>

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={loading}
                >
                    Cancel
                </button>

            </div>

        </form>

    );

}

export default CategoryForm;
