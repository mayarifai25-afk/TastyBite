import React, { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FaBars, FaTimes, FaShoppingCart } from "react-icons/fa";
import { CartContext } from "../pages/CartContext";
import Auth from "./Auth";
import "../styles/Navbar.css";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/menu", label: "Menu" },
  { to: "/cart", label: "Cart" },
  { to: "/contact", label: "Contact" },
];

function NavBar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const { cartItems } = useContext(CartContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const count = cartItems.reduce((sum, i) => sum + i.counter, 0);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
    setOpen(false);
    window.dispatchEvent(new Event("auth-change"));
    navigate("/");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className={`site-header ${scrolled || open || pathname === "/my-orders" ? "scrolled" : ""}`}>
        <Link to="/" className="logo">
          Tasty<span>Bite</span>
        </Link>

        <button
          className="burger"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <FaTimes /> : <FaBars />}
        </button>

        <nav className={`nav-links ${open ? "open" : ""}`}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {l.to === "/cart" && <FaShoppingCart className="nav-icon" />}
              {l.label}
              {l.to === "/cart" && count > 0 && (
                <b className="cart-badge">{count}</b>
              )}
            </NavLink>
          ))}

          {/* logged-in users */}
          {user && (
            <NavLink
              to="/my-orders"
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              My Orders
            </NavLink>
          )}

          {/* admin only */}
          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              Dashboard
            </NavLink>
          )}

          {/* login / logout */}
          {user ? (
            <button className="nav-auth-btn" onClick={handleLogout}>
              Logout
            </button>
          ) : (
            <button
              className="nav-auth-btn"
              onClick={() => {
                setOpen(false);
                setShowAuth(true);
              }}
            >
              Login
            </button>
          )}
        </nav>
      </header>

      {/* portal: the header has backdrop-filter, which would trap a fixed popup */}
      {showAuth &&
        createPortal(
          <Auth
            onClose={() => setShowAuth(false)}
            onSuccess={(u) => {
              setUser(u);
              setShowAuth(false);
              window.dispatchEvent(new Event("auth-change"));
              // admins go straight to the dashboard
              if (u.role === "admin") navigate("/admin");
            }}
          />,
          document.body
        )}
    </>
  );
}

export default NavBar;