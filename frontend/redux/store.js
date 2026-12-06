import { configureStore } from "@reduxjs/toolkit";
import bannerreducer from '../features/user/bannerSlice'
import authReducer from '../features/user/authSlice'
import profileReducer from '../features/user/profileSlice'
import addressReducer from '../features/user/addressSlice'
import userCategoryReducer from '../features/user/userCategorySlice'
import userProductReducer from '../features/user/userProductSlice'
import cartReducer from '../features/user/cartSlice'
import wishlistReducer from '../features/user/wishlistSlice'
import checkoutReducer from '../features/user/checkoutSlice'
import orderReducer from '../features/user/orderSlice'
//admin
import adminAuthReducer from '../features/adminfeatures/adminAuthSlice'
import customerReducer from '../features/adminfeatures/customerSlice'
import categoryReducer from '../features/adminfeatures/categorySlice'
import productReducer from '../features/adminfeatures/productSlice'
import adminOrderReducer  from '../features/adminfeatures/adminOrderSlice'
import adminReturnsReducer from '../features/adminfeatures/adminReturnSlice'
import adminReviewReducer from '../features/adminfeatures/adminReviewSlice'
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
        wishlist:wishlistReducer,
        checkout: checkoutReducer,
        adminOrder: adminOrderReducer,
        orders: orderReducer,
        adminReturns: adminReturnsReducer,
        adminReview:adminReviewReducer,


    }
})

export default store