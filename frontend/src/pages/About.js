import React from "react";
import { Link } from "react-router-dom";
import {
  FaLeaf,
  FaHeart,
  FaUtensils,
  FaShippingFast,
  FaArrowRight,
} from "react-icons/fa";
import aboutHero from "../Imgs/abouthero.png";
import "../styles/About.css";

const values = [
  {
    icon: <FaLeaf />,
    title: "Local Ingredients",
    text: "We choose fresh, locally sourced produce to bring out the best flavors.",
  },
  {
    icon: <FaHeart />,
    title: "Made with Love",
    text: "Every dish is handcrafted by chefs who care about every detail.",
  },
  {
    icon: <FaUtensils />,
    title: "Every Cuisine",
    text: "From cheesy pizza to juicy burgers and creamy pasta, there is something for everyone.",
  },
  {
    icon: <FaShippingFast />,
    title: "Fast Delivery",
    text: "Your meal arrives hot and fresh, right when you are hungry.",
  },
];

function About() {
  return (
    <div className="ab">
      {/* HERO */}
      <section
        className="ab-hero"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0.75)), url(${aboutHero})`,
        }}
      >
        <div className="ab-hero-inner">
          <span className="ab-eyebrow light">About Us</span>
          <h1>
            Every dish tells a <span>story</span>
          </h1>
          <p>Fresh, delicious and handcrafted meals, made with love since 2015.</p>
        </div>
      </section>

      {/* STORY */}
      <section className="ab-section">
        <div className="ab-container ab-story">
          <div className="ab-story-text">
            <span className="ab-eyebrow">Our Story</span>
            <h2>
              Welcome to <span>TastyBite</span>
            </h2>
            <p>
              We started our journey in 2015 with one simple goal: to serve
              fresh, delicious, and handcrafted meals made with love. Our chefs
              use locally sourced ingredients to bring out the best flavors of
              every cuisine.
            </p>
            <p>
              Whether you're craving a cheesy pizza, a juicy burger, or creamy
              pasta, we've got something to make your day tastier.
            </p>
            <Link to="/menu" className="ab-btn">
              Explore the Menu <FaArrowRight />
            </Link>
          </div>

          <div className="ab-story-img">
            <img
              src="https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=1000&q=80"
              alt="Restaurant"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="ab-section alt">
        <div className="ab-container">
          <div className="ab-head">
            <span className="ab-eyebrow">What we believe in</span>
            <h2>Why people love us</h2>
          </div>
          <div className="ab-values">
            {values.map((v) => (
              <div className="ab-value" key={v.title}>
                <div className="ab-value-icon">{v.icon}</div>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="ab-section">
        <div className="ab-container">
          <div className="ab-cta">
            <h2>Ready to taste the difference?</h2>
            <p>Order your favorites now and enjoy them in minutes.</p>
            <Link to="/menu" className="ab-btn light">
              Order Now <FaArrowRight />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;