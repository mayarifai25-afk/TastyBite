import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/MyOrders.css";

const API_URL = process.env.REACT_APP_API_URL;
const STEPS = [
  ["pending", "Pending"],
  ["preparing", "Preparing"],
  ["on_the_way", "On the way"],
  ["delivered", "Delivered"],
];

function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setOrders(null);
        setError("Please login to see your orders.");
        return;
      }
      try {
        const res = await fetch(`${API_URL}/my-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not load your orders.");
        setOrders(data);
        setError("");
      } catch (err) {
        setError(err.message);
      }
    };

    load();
    const timer = setInterval(load, 30000); // check for a new status
    window.addEventListener("auth-change", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("auth-change", load);
    };
  }, []);

  return (
    <div className="mo-page">
      <h1>My Orders</h1>

      {error && <p className="mo-msg">{error}</p>}
      {!error && !orders && <p className="mo-msg">Loading...</p>}
      {orders?.length === 0 && (
        <p className="mo-msg">
          No orders yet. <Link to="/menu">Browse the menu</Link>
        </p>
      )}

      {orders?.map((o) => {
        const current = STEPS.findIndex(([key]) => key === (o.status || "pending"));
        return (
          <article className="mo-card" key={o.id}>
            <div className="mo-row">
              <b>Order #{o.id}</b>
              <strong>${Number(o.total || 0).toFixed(2)}</strong>
            </div>
            <small>
              {new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
            </small>
            <p>{o.items.map((i) => `${i.quantity}× ${i.item_name}`).join(", ")}</p>

            {o.status === "cancelled" ? (
              <div className="mo-cancelled">This order was cancelled.</div>
            ) : (
              <ol className="mo-steps">
                {STEPS.map(([key, label], i) => (
                  <li
                    key={key}
                    className={`${i <= current ? "done" : ""} ${i === current && key !== "delivered" ? "now" : ""}`}
                    aria-current={i === current ? "step" : undefined}
                  >
                    {label}
                  </li>
                ))}
              </ol>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default MyOrders;