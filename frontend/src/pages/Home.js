import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  FaLeaf,
  FaShippingFast,
  FaHeart,
  FaUtensils,
  FaShoppingCart,
  FaCheck,
  FaArrowRight,
  FaFire,
} from "react-icons/fa";
import { CartContext } from "./CartContext";
import Feedback from "./Feedback";
import "../styles/Home.css";

const features = [
  { icon: <FaLeaf />, title: "Fresh Ingredients", text: "Locally sourced produce, prepared fresh every single day." },
  { icon: <FaShippingFast />, title: "Fast Delivery", text: "Hot meals at your door, right when you're hungry." },
  { icon: <FaHeart />, title: "Handcrafted Meals", text: "Every dish is cooked with love by our passionate chefs." },
];

const steps = [
  { n: "1", title: "Choose", text: "Browse our menu and pick your favorites." },
  { n: "2", title: "Order", text: "Add to cart, enter your details and place the order." },
  { n: "3", title: "Enjoy", text: "Sit back while we deliver it fresh to your door." },
];

function Home() {
  const { addToCart } = useContext(CartContext);
  const [specials, setSpecials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const API_URL = process.env.REACT_APP_API_URL;
        const res = await axios.get(`${API_URL}/offers`);
        if (!cancelled) setSpecials(res.data);
      } catch (err) {
        console.log(err);
        if (!cancelled) setSpecials([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAdd = (item) => {
    addToCart(item);
    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="home">
      {/* HERO */}
      <section className="home-hero">
        <div className="home-hero-inner">
          <span className="home-badge">
            <FaUtensils /> Fresh • Fast • Delicious
          </span>
          <h1 className="home-title">
            Welcome to <span>TastyBite</span>
          </h1>
          <p className="home-sub">
            Delicious meals delivered fresh to your door. Handcrafted with love,
            served with a smile.
          </p>
          <div className="home-actions">
            <Link to="/menu" className="home-btn primary">Order Now</Link>
            <Link to="/about" className="home-btn ghost">Our Story</Link>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="home-section">
        <div className="home-container">
          <div className="section-head">
            <span className="eyebrow">Why choose us</span>
            <h2>Made to make your day tastier</h2>
          </div>
          <div className="features-grid">
            {features.map((f) => (
              <div className="feature-card" key={f.title}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TODAY'S SPECIALS */}
      <section className="home-section alt">
        <div className="home-container">
          <div className="section-head">
            <span className="eyebrow">Hand-picked for you</span>
            <h2>Today's Specials</h2>
          </div>

          <div className="specials-grid">
            {loading &&
              [1, 2, 3].map((i) => <div className="special-skeleton" key={i} />)}

            {!loading &&
              specials.map((item) => {
                const price = Number(item.price);
                const oldPrice = Number(item.original_price);
                const hasOffer = oldPrice > price;

                return (
                  <article
                    className={`special-card ${hasOffer ? "has-offer" : ""}`}
                    key={item.id}
                  >
                    <div className="special-img">
                      <img src={item.image} alt={item.item_name} loading="lazy" />

                      {hasOffer && (
                        <span className="offer-tag">
                          <FaFire /> -{Math.round((1 - price / oldPrice) * 100)}%
                        </span>
                      )}

                      <span className="special-price">
                        {hasOffer && <s className="special-old">${oldPrice}</s>}
                        ${price}
                      </span>
                    </div>

                    <div className="special-body">
                      <h3>{item.item_name}</h3>
                      <button
                        className={`special-add ${addedId === item.id ? "added" : ""}`}
                        onClick={() => handleAdd(item)}
                      >
                        {addedId === item.id ? (
                          <><FaCheck /> Added</>
                        ) : (
                          <><FaShoppingCart /> Add to Cart</>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>

          {!loading && specials.length === 0 && (
            <p className="specials-empty">
              No specials today, check out our full menu!
            </p>
          )}

          <div className="center-row">
            <Link to="/menu" className="home-btn outline">
              View Full Menu <FaArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-section">
        <div className="home-container">
          <div className="section-head">
            <span className="eyebrow">Simple as 1-2-3</span>
            <h2>How it works</h2>
          </div>
          <div className="steps-grid">
            {steps.map((s) => (
              <div className="step-card" key={s.n}>
                <div className="step-num">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEEDBACK */}
      <Feedback />

      {/* CTA */}
      <section className="home-section">
        <div className="home-container">
          <div className="cta-band">
            <h2>Hungry? Let's fix that.</h2>
            <p>Order your favorites now and enjoy them in minutes.</p>
            <Link to="/menu" className="home-btn light">Order Now</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;