import React, { useEffect, useRef, useState } from "react";
import { FaBell } from "react-icons/fa";

function NotificationBell({ orders, onRefresh, onNew, onOpen }) {
  const [open, setOpen] = useState(false);
  const lastId = useRef(null);
  const refresh = useRef(onRefresh);
  refresh.current = onRefresh;

  const pending = orders.filter((o) => (o.status || "pending") === "pending");

  // check for new orders every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => refresh.current(), 30000);
    return () => clearInterval(timer);
  }, []);

  // show a message when an order we haven't seen arrives
  useEffect(() => {
    const newest = Math.max(0, ...orders.map((o) => o.id));
    if (lastId.current !== null && newest > lastId.current) onNew(`New order #${newest}`);
    lastId.current = Math.max(newest, lastId.current || 0);
  }, [orders, onNew]);

  const choose = () => {
    setOpen(false);
    onOpen();
  };

  return (
    <div className="ad-bell-wrap">
      <button
        className={`ad-bell ${pending.length ? "ring" : ""}`}
        onClick={() => setOpen(!open)}
        aria-label={`Notifications: ${pending.length} pending orders`}
        aria-expanded={open}
      >
        <FaBell />
        {pending.length > 0 && <span>{pending.length > 9 ? "9+" : pending.length}</span>}
      </button>

      {open && (
        <>
          <div className="ad-bell-back" onClick={() => setOpen(false)} />
          <div className="ad-bell-panel">
            <h4>Pending orders</h4>
            {pending.length === 0 && <p>No pending orders.</p>}
            {pending.map((o) => (
              <button key={o.id} onClick={choose}>
                <b>#{o.id} {o.name}</b>
                <strong>${Number(o.total || 0).toFixed(2)}</strong>
                <small>
                  {new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                </small>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;