
import "./WishlistHeart.css";

function WishlistHeart({ isWishlisted = false, size = 20 }) {
  return (
    <span
      className={`wishlist-heart ${isWishlisted ? "liked" : ""}`}
      aria-hidden="true"
    >
      <span className="hover-hearts">
        <i>♥</i>
        <i>♥</i>
        <i>♥</i>
        <i>♥</i>
      </span>

      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={isWishlisted ? "#D4AF37" : "none"}
        stroke="#D4AF37"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </span>
  );
}

export default WishlistHeart;
