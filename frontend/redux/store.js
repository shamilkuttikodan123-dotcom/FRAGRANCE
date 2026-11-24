import { configureStore } from "@reduxjs/toolkit";
import bannerreducer from '../features/user/bannerSlice'
import authReducer from '../features/user/authSlice'
import profileReducer from '../features/user/profileSlice'
import addressReducer from '../features/user/addressSlice'
import userCategoryReducer from '../features/user/userCategorySlice'
import userProductReducer from '../features/user/userProductSlice'
import cartReducer from '../features/user/cartSlice'
import wishlistReducer from '../features/user/wishlistSlice'
//admin
import adminAuthReducer from '../features/adminfeatures/adminAuthSlice'
import customerReducer from '../features/adminfeatures/customerSlice'
import categoryReducer from '../features/adminfeatures/categorySlice'
import productReducer from '../features/adminfeatures/productSlice'
const store =configureStore({
    reducer:{
        banner:bannerreducer,
        auth:authReducer,
        profile:profileReducer,
        address:addressReducer,
        adminAuth:adminAuthReducer,
        customers:customerReducer,
        category:categoryReducer,
        product:productReducer,
        userCategory: userCategoryReducer,
        userProduct:userProductReducer,
        cartItem:cartReducer,
        wishlist:wishlistReducer


    }
})

export default store