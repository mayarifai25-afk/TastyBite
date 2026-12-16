import React, { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaShoppingCart, FaMinus, FaPlus, FaArrowRight } from "react-icons/fa";
import { CartContext } from "../pages/CartContext";
import "../styles/Cart.css";

function Cart() {
  const { cartItems, addToCart, removeFromCart } = useContext(CartContext);
  const navigate = useNavigate();

  const handlePlaceOrder = () => navigate("/contact");

  const totalCount = cartItems.reduce((sum, i) => sum + i.counter, 0);
  const total = cartItems.reduce(
    (sum, i) => sum + Number(i.price) * i.counter,
    0
  );

  /* ---------- empty state ---------- */
  if (cartItems.length === 0) {
    return (
      <div className="cp-page">
        <div className="cp-empty">
          <div className="cp-empty-icon">
            <FaShoppingCart />
          </div>
          <h2>Your cart is empty</h2>
          <p>Looks like you haven't added anything yet.</p>
          <Link to="/menu" className="cp-btn">
            Browse Menu <FaArrowRight />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cp-page">
      <div className="cp-head">
        <h1>Your Cart</h1>
        <span className="cp-count">
          {totalCount} {totalCount === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="cp-layout">
        {/* ---------- items ---------- */}
        <div className="cp-list">
          {cartItems.map((item, index) => (
            <div
              key={item.id}
              className="cp-item"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <img
                src={item.image}
                alt={item.item_name}
                className="cp-img"
              />

              <div className="cp-info">
                <h3>{item.item_name}</h3>
                <p className="cp-unit">${Number(item.price).toFixed(2)} each</p>
              </div>

              <div className="cp-qty-box">
                <button
                  className="cp-qty-btn"
                  onClick={() => removeFromCart(item.id)}
                  aria-label="Decrease quantity"
                >
                  <FaMinus />
                </button>
                {/* key = counter, so the number "pops" every time it changes */}
                <span key={item.counter} className="cp-qty">
                  {item.counter}
                </span>
                <button
                  className="cp-qty-btn"
                  onClick={() => addToCart(item)}
                  aria-label="Increase quantity"
                >
                  <FaPlus />
                </button>
              </div>

              <div className="cp-line" key={`line-${item.counter}`}>
                ${(Number(item.price) * item.counter).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        {/* ---------- summary ---------- */}
        <aside className="cp-summary">
          <h2>Order Summary</h2>

          <div className="cp-sum-row">
            <span>Items</span>
            <span>{totalCount}</span>
          </div>

          <div className="cp-sum-row total">
            <span>Total</span>
            <span key={total} className="cp-total">
              ${total.toFixed(2)}
            </span>
          </div>

          <button className="cp-btn full" onClick={handlePlaceOrder}>
            Place Order <FaArrowRight />
          </button>

          <Link to="/menu" className="cp-continue">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}

export default Cart;