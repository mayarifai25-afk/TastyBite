import React from "react";
import { Link } from "react-router-dom";
import {
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
} from "react-icons/fa";
import "../styles/Footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col">
          <Link to="/" className="footer-logo">
            Tasty<span>Bite</span>
          </Link>
          <p>Fresh, handcrafted meals made with love and delivered to your door.</p>
          <div className="footer-social">
            <a href="#!" aria-label="Facebook"><FaFacebookF /></a>
            <a href="#!" aria-label="Instagram"><FaInstagram /></a>
            <a href="#!" aria-label="WhatsApp"><FaWhatsapp /></a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Quick Links</h4>
          <Link to="/">Home</Link>
          <Link to="/about">About</Link>
          <Link to="/menu">Menu</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <div className="footer-col">
          <h4>Contact Us</h4>
          <p className="footer-line"><FaMapMarkerAlt /> Al-Muhammara Street | Akkar</p>
          <p className="footer-line">
            <FaPhoneAlt /> <a href="tel:03457629">03 457629</a>
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} TastyBite. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;