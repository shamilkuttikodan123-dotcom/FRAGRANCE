import React from 'react'
import HeroBanner from '../../components/Home page/Home/HeroBanner'
import CategoryBanner from '../../components/Home page/Home/CategoryBanner'
import NewProducts from '../../components/Home page/Home/NewProducts'
import BestSellers from '../../components/Home page/Home/BestSellers'
function LandingPage() {

  

  return (
    <div>
      <HeroBanner/>
      <CategoryBanner/>
      <BestSellers/>
      <NewProducts/>
      
    </div>
  )

}

export default LandingPage
