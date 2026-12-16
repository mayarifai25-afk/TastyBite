import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { FaCheck, FaShoppingCart, FaArrowRight, FaLock } from "react-icons/fa";
import { CartContext } from "./CartContext";
import "../styles/App.css";
import "../styles/Checkout.css";

const getSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

const Contact = () => {
  const { cartItems, clearCart } = useContext(CartContext);

  // if the person is logged in, pre-fill name + email
  const saved = getSavedUser();
  const [form, setForm] = useState({
    name: saved?.name || "",
    email: saved?.email || "",
    location: "",
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const totalCount = cartItems.reduce((sum, i) => sum + i.counter, 0);
  const total = cartItems.reduce(
    (sum, i) => sum + Number(i.price) * i.counter,
    0
  );

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);

    const API_URL = process.env.REACT_APP_API_URL;
    // the backend reads customer.Location (capital L)
    const orderData = {
      customer: {
        name: form.name,
        email: form.email,
        Location: form.location,
      },
      items: cartItems,
      total,
    };

    try {
            const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(orderData),
      });
      if (!res.ok) throw new Error("Order failed");

      clearCart();
      setSuccess(true);
      window.scrollTo(0, 0);
    } catch (err) {
      console.log(err);
      setError("Something went wrong while sending your order. Please try again.");
    } finally {
      setSending(false);
    }
  };

  /* ---------- success screen ---------- */
  if (success) {
    return (
      <div className="co-page">
        <div className="co-card co-center">
          <div className="co-success-icon">
            <FaCheck />
          </div>
          <h2>Order placed!</h2>
          <p>
            Thank you{form.name ? `, ${form.name}` : ""}. We're preparing your
            meal and it will be on its way soon.
          </p>
          <Link to="/" className="co-btn">
            Back to Home <FaArrowRight />
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- empty cart ---------- */
  if (cartItems.length === 0) {
    return (
      <div className="co-page">
        <div className="co-card co-center">
          <div className="co-empty-icon">
            <FaShoppingCart />
          </div>
          <h2>Your cart is empty</h2>
          <p>Add something delicious before checking out.</p>
          <Link to="/menu" className="co-btn">
            Browse Menu <FaArrowRight />
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- checkout ---------- */
  return (
    <div className="co-page">
      <div className="co-head">
        <h1>Checkout</h1>
        <p>Just a few details and your order is on its way.</p>
      </div>

      <div className="co-layout">
        {/* ----- form ----- */}
        <form className="co-card co-form" onSubmit={handleSubmit}>
          <h2>Delivery details</h2>

          <label className="co-field">
            <span>Full name</span>
            <input
              type="text"
              name="name"
              placeholder="Your name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </label>

          <label className="co-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label className="co-field">
            <span>Delivery address</span>
            <textarea
              name="location"
              rows="3"
              placeholder="Street, building, floor..."
              value={form.location}
              onChange={handleChange}
              required
            />
          </label>

          {error && <div className="co-error">{error}</div>}

          <button type="submit" className="co-btn full" disabled={sending}>
            {sending ? (
              "Sending..."
            ) : (
              <>
                Send Order · ${total.toFixed(2)} <FaArrowRight />
              </>
            )}
          </button>

          <p className="co-secure">
            <FaLock /> Your details are only used to deliver this order.
          </p>
        </form>

        {/* ----- summary ----- */}
        <aside className="co-card co-summary">
          <h2>
            Order summary <span>{totalCount} {totalCount === 1 ? "item" : "items"}</span>
          </h2>

          <div className="co-items">
            {cartItems.map((item, i) => (
              <div
                className="co-item"
                key={item.id}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <img src={item.image} alt={item.item_name} />
                <div className="co-item-info">
                  <h4>{item.item_name}</h4>
                  <span>
                    {item.counter} × ${Number(item.price).toFixed(2)}
                  </span>
                </div>
                <b>${(Number(item.price) * item.counter).toFixed(2)}</b>
              </div>
            ))}
          </div>

          <div className="co-total">
            <span>Total</span>
            <b>${total.toFixed(2)}</b>
          </div>

          <Link to="/cart" className="co-back">
            ← Edit cart
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default Contact;