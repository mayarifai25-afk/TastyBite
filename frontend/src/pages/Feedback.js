import React, { useCallback, useEffect, useState } from "react";
import { FaCamera, FaPen, FaTimes, FaLock, FaCheck } from "react-icons/fa";
import Auth from "../Component/Auth";
import "../styles/Feedback.css";
import "../styles/Review.css";

const API_URL = process.env.REACT_APP_API_URL;

// gold star with a bevel (grey when not selected)
function GoldStar({ on = true }) {
  const points = "12,1 14.7,9 23,9.2 16.4,14.3 18.8,22.4 12,17.6 5.2,22.4 7.6,14.3 1,9.2 9.3,9";
  return (
    <svg className="gold-star" viewBox="0 0 24 24" aria-hidden="true">
      <polygon points={points} fill={on ? "#d99a12" : "#ddd4d0"} />
      <polygon points={points} fill={on ? "#ffcf4a" : "#f3eeec"} transform="translate(3.12 3.28) scale(0.74)" />
    </svg>
  );
}

function Feedback() {
  const [reviews, setReviews] = useState([]);
  const [open, setOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [role, setRole] = useState("");
  const [photo, setPhoto] = useState(null);

  const loggedIn = Boolean(localStorage.getItem("token"));

  const loadReviews = useCallback(() => {
    fetch(`${API_URL}/feedback`)
      .then((res) => (res.ok ? res.json() : []))
      .then(setReviews)
      .catch((err) => console.log(err));
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const openCard = () => {
    setError("");
    setSent(false);
    setOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return setError("Write something first");
    setSending(true);
    setError("");

    const form = new FormData();
    form.append("message", message);
    form.append("rating", rating);
    form.append("role", role);
    if (photo) form.append("image", photo);

    try {
      const res = await fetch(`${API_URL}/feedback`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: form,
      });

      // session expired: ask to login again
      if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return;
      }
      if (!res.ok) throw new Error("Couldn't send your review. Try again.");

      setSent(true);
      setMessage("");
      setRating(5);
      setRole("");
      setPhoto(null);
      loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  // repeat few reviews so the loop never shows an empty gap
  let base = reviews;
  while (base.length && base.length < 6) base = [...base, ...reviews];
  const loop = [...base, ...base];

  return (
    <>
      <section className="fb-section">
        <div className="fb-head">
          <span className="fb-eyebrow">Testimonials</span>
          <h2>What our customers say</h2>
        </div>

        <div className="fb-slider">
          <div className="fb-track">
            {loop.map((item, index) => (
              <div className="fb-card" key={index}>
                <div className="fb-stars">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <GoldStar key={n} on={n <= (Number(item.rating) || 5)} />
                  ))}
                </div>
                <p>"{item.message}"</p>
                <div className="fb-author">
                  {item.avatar ? (
                    <img src={item.avatar} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="rv-letter">{item.name?.charAt(0).toUpperCase()}</div>
                  )}
                  <div>
                    <h4>{item.name}</h4>
                    <span>{item.role || "Customer"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rv-bottom">
          <button className="rv-open" onClick={openCard}>
            <FaPen /> Write a review
          </button>
        </div>
      </section>

      {open && (
        <div className="rv-overlay" onClick={() => setOpen(false)}>
          <div className="rv-card" onClick={(e) => e.stopPropagation()}>
            <button className="rv-close" onClick={() => setOpen(false)} aria-label="Close">
              <FaTimes />
            </button>

            {!loggedIn ? (
              <>
                <div className="rv-icon"><FaLock /></div>
                <h3>Login first</h3>
                <p>You need an account to leave a review.</p>
                <button
                  className="rv-btn"
                  onClick={() => {
                    setOpen(false);
                    setShowAuth(true);
                  }}
                >
                  Login
                </button>
              </>
            ) : sent ? (
              <>
                <div className="rv-icon"><FaCheck /></div>
                <h3>Thank you!</h3>
                <p>Your review was added.</p>
                <button className="rv-btn" onClick={() => setOpen(false)}>Done</button>
              </>
            ) : (
              <form onSubmit={handleSubmit}>
                <h3>How was your meal?</h3>
                <div className="rv-stars">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={n <= rating ? "on" : ""}
                      onClick={() => setRating(n)}
                      aria-label={`${n} stars`}
                    >
                      <GoldStar on={n <= rating} />
                    </button>
                  ))}
                </div>
                <input
                  className="rv-input"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Who are you? e.g. Chef (optional)"
                  maxLength={40}
                />
                <label className="rv-photo">
                  {photo ? <FaCheck /> : <FaCamera />}
                  <span>{photo ? photo.name : "Add your photo (optional)"}</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file && file.size > 2 * 1024 * 1024)
                        return setError("Photo must be under 2MB");
                      setError("");
                      setPhoto(file || null);
                    }}
                  />
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you liked..."
                  maxLength={500}
                  rows={4}
                />
                <small>{message.length}/500</small>
                {error && <div className="rv-error">{error}</div>}
                <button type="submit" className="rv-btn" disabled={sending}>
                  {sending ? "Sending..." : "Post review"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {showAuth && (
        <Auth
          onClose={() => setShowAuth(false)}
          onSuccess={() => window.location.reload()}
        />
      )}
    </>
  );
}

export default Feedback;