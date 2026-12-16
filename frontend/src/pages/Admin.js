import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaChartPie,
  FaShoppingBag,
  FaUtensils,
  FaTags,
  FaUsers,
  FaStar,
  FaTrash,
  FaPen,
  FaPlus,
  FaSearch,
  FaBars,
  FaGlobe,
  FaSignOutAlt,
  FaTimes,
  FaFire,
} from "react-icons/fa";
import NotificationBell from "./NotificationBell";
import "../styles/Admin.css";

const API_URL = process.env.REACT_APP_API_URL;
const STATUSES = ["pending", "preparing", "on_the_way", "delivered", "cancelled"];
const label = (s) => (s || "pending").replace(/_/g, " ");
const TABS = [
  ["Overview", FaChartPie],
  ["Orders", FaShoppingBag],
  ["Menu", FaUtensils],
  ["Offers", FaTags],
  ["Customers", FaUsers],
  ["Reviews", FaStar],
];

/* ---------- helpers ---------- */
async function api(path, method = "GET", body) {
  const isForm = body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      ...(body && !isForm && { "Content-Type": "application/json" }),
    },
    body: body && (isForm ? body : JSON.stringify(body)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const shortDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTime = (d) =>
  new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const dayKey = (dt) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}") || {};
  } catch {
    return {};
  }
}

/* ---------- small shared pieces ---------- */
function Modal({ title, onClose, children }) {
  return (
    <div className="ad-overlay" onClick={onClose}>
      <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ad-modal-head">
          <h3>{title}</h3>
          <button className="ad-x" onClick={onClose} aria-label="Close">
            <FaTimes />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const Empty = ({ text }) => <div className="ad-empty">{text}</div>;

const SearchBox = ({ value, onChange, placeholder }) => (
  <label className="ad-search">
    <FaSearch />
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  </label>
);

/* ===================== OVERVIEW ===================== */
function Overview({ d, name, go }) {
  const o = d.overview;
  const days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const hit = o.daily.find((x) => x.d === dayKey(dt));
    return {
      label: dt.toLocaleDateString("en-GB", { weekday: "short" }),
      total: Number(hit?.total || 0),
      orders: Number(hit?.orders || 0),
    };
  });
  const max = Math.max(1, ...days.map((x) => x.total));
  const topMax = Math.max(1, ...o.top.map((x) => Number(x.qty)));

  const cards = [
    ["Orders", o.orders, `${o.pending} pending`, "c1", "Orders"],
    ["Today's orders", o.today, "since midnight", "c2", "Orders"],
    ["Customers", o.customers, "registered accounts", "c3", "Customers"],
    ["Dishes", o.dishes, `${o.offers} on offer`, "c4", "Menu"],
  ];

  return (
    <>
      <section className="ad-banner">
        <div>
          <h2>Welcome back, {name}!</h2>
          <p>Here is an overview of your restaurant.</p>
        </div>
        <span className="ad-date">
          {new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
        </span>
      </section>

      <div className="ad-grid-top">
        <div className="ad-dark">
          <small>Total revenue</small>
          <strong>{money(o.revenue)}</strong>
          <span>Cancelled orders are not counted</span>
          <button onClick={() => go("Orders")}>View orders →</button>
        </div>

        <div className="ad-card">
          <h4>Last 7 days</h4>
          <div className="ad-chart">
            {days.map((x) => (
              <div className="ad-bar" key={x.label + x.total} title={`${x.orders} orders · ${money(x.total)}`}>
                <em>{x.total ? money(x.total) : ""}</em>
                <i style={{ height: `${Math.max(4, (x.total / max) * 100)}%` }} />
                <span>{x.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ad-cards">
        {cards.map(([label, value, sub, cls, tab]) => (
          <button className={`ad-stat ${cls}`} key={label} onClick={() => go(tab)}>
            <small>{label}</small>
            <strong>{value}</strong>
            <span>{sub}</span>
          </button>
        ))}
      </div>

      <div className="ad-two">
        <div className="ad-card">
          <h4>Top selling dishes</h4>
          {o.top.length === 0 && <Empty text="No sales yet." />}
          {o.top.map((t) => (
            <div className="ad-toprow" key={t.item_name}>
              <div>
                <b>{t.item_name}</b>
                <span>{t.qty} sold</span>
              </div>
              <div className="ad-track">
                <i style={{ width: `${(Number(t.qty) / topMax) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="ad-card">
          <h4>Recent orders</h4>
          {d.orders.length === 0 && <Empty text="No orders yet." />}
          {d.orders.slice(0, 5).map((x) => (
            <div className="ad-mini" key={x.id}>
              <div>
                <b>#{x.id} · {x.name}</b>
                <span>{dateTime(x.created_at)}</span>
              </div>
              <div className="ad-mini-right">
                <b>{money(x.total)}</b>
                <em className={`ad-chip ${x.status || "pending"}`}>{label(x.status)}</em>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ===================== ORDERS ===================== */
function Orders({ orders, setStatus }) {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const list = useMemo(
    () =>
      orders.filter(
        (o) =>
          (filter === "all" || (o.status || "pending") === filter) &&
          `${o.id} ${o.name} ${o.email} ${o.location}`.toLowerCase().includes(q.toLowerCase())
      ),
    [orders, filter, q]
  );

  return (
    <>
      <div className="ad-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search by name, email, #id..." />
        <select
          className="ad-filter"
          aria-label="Filter by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All orders</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{label(s)}</option>
          ))}
        </select>
      </div>

      {list.length === 0 && <Empty text="No orders found." />}
      {list.map((o) => (
        <div className="ad-order" key={o.id}>
          <div className="ad-order-main">
            <b>#{o.id} · {o.name}</b>
            <span>{o.email} · {o.location}</span>
            <p>{o.items.map((i) => `${i.quantity}× ${i.item_name}`).join(", ")}</p>
            <small>{dateTime(o.created_at)}</small>
          </div>
          <div className="ad-order-side">
            <strong>{money(o.total)}</strong>
            <select
              className={`ad-status ${o.status || "pending"}`}
              value={o.status || "pending"}
              onChange={(e) => setStatus(o.id, e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </div>
        </div>
      ))}
    </>
  );
}

/* ===================== MENU ===================== */
function DishForm({ item, categories, onSave, onClose }) {
  const [f, setF] = useState({
    name: item?.item_name || "",
    price: item?.price ?? "",
    category: item?.category || "Food",
    image: null,
  });
  const [preview, setPreview] = useState(item?.image || null);

  const pick = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setF({ ...f, image: file });
    setPreview(URL.createObjectURL(file));
  };

  const submit = (e) => {
    e.preventDefault();
    const form = new FormData();
    form.append("name", f.name);
    form.append("price", f.price);
    form.append("category", f.category);
    if (f.image) form.append("image", f.image);
    onSave(form);
  };

  return (
    <form className="ad-form" onSubmit={submit}>
      <label className="ad-upload">
        {preview ? <img src={preview} alt="" /> : <span>Click to choose a photo</span>}
        <input type="file" accept="image/*" onChange={pick} hidden />
      </label>
      <label>Dish name
        <input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </label>
      <div className="ad-row2">
        <label>Price ($)
          <input required type="number" min="0" step="0.01" value={f.price}
            onChange={(e) => setF({ ...f, price: e.target.value })} />
        </label>
        <label>Category
          <input required list="ad-cats" value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value })} />
          <datalist id="ad-cats">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
        </label>
      </div>
      <div className="ad-actions">
        <button type="button" className="ad-ghost" onClick={onClose}>Cancel</button>
        <button className="ad-primary">{item ? "Save changes" : "Add dish"}</button>
      </div>
    </form>
  );
}

function MenuTab({ menu, specials, onAdd, onEdit, onDelete }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = ["All", ...new Set(menu.map((m) => m.category))];
  const onOffer = new Set(specials.map((s) => s.menu_id));
  const list = menu.filter(
    (m) => (cat === "All" || m.category === cat) && m.item_name.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <div className="ad-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search dishes..." />
        <select
          className="ad-filter"
          aria-label="Filter by category"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          {cats.map((c) => (
            <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>
          ))}
        </select>
        <button className="ad-primary" onClick={onAdd}><FaPlus /> Add dish</button>
      </div>

      {list.length === 0 && <Empty text="No dishes found." />}
      <div className="ad-dishes">
        {list.map((m) => (
          <article className="ad-dish" key={m.id}>
            <div className="ad-dish-img">
              {m.image ? <img src={m.image} alt={m.item_name} /> : <span>No photo</span>}
              {onOffer.has(m.id) && <em className="ad-fire"><FaFire /> Offer</em>}
            </div>
            <div className="ad-dish-body">
              <h4>{m.item_name}</h4>
              <span className="ad-tag">{m.category}</span>
              <div className="ad-dish-foot">
                <strong>{money(m.price)}</strong>
                <div>
                  <button aria-label="Edit" onClick={() => onEdit(m)}><FaPen /></button>
                  <button aria-label="Delete" className="danger" onClick={() => onDelete(m)}><FaTrash /></button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* ===================== OFFERS ===================== */
function OfferForm({ item, menu, onSave, onClose }) {
  const [menuId, setMenuId] = useState(item?.menu_id || "");
  const [price, setPrice] = useState(item?.offer_price ?? "");
  const dish = menu.find((m) => String(m.id) === String(menuId));
  const bad = dish && Number(price) >= Number(dish.price);

  return (
    <form
      className="ad-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ menu_id: menuId, offer_price: price });
      }}
    >
      <label>Dish
        <select required disabled={!!item} value={menuId} onChange={(e) => setMenuId(e.target.value)}>
          <option value="">Choose a dish</option>
          {menu.map((m) => <option key={m.id} value={m.id}>{m.item_name} ({money(m.price)})</option>)}
        </select>
      </label>
      <label>Offer price ($)
        <input required type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      {bad && <p className="ad-warn">The offer price should be lower than {money(dish.price)}.</p>}
      <div className="ad-actions">
        <button type="button" className="ad-ghost" onClick={onClose}>Cancel</button>
        <button className="ad-primary" disabled={bad}>{item ? "Save changes" : "Add offer"}</button>
      </div>
    </form>
  );
}

function OffersTab({ specials, onAdd, onEdit, onDelete }) {
  return (
    <>
      <div className="ad-toolbar">
        <p className="ad-note">These dishes appear in “Today's Specials” on the home page (latest 6).</p>
        <button className="ad-primary" onClick={onAdd}><FaPlus /> Add offer</button>
      </div>
      {specials.length === 0 && <Empty text="No offers yet." />}
      <div className="ad-dishes">
        {specials.map((s) => {
          const off = Math.round((1 - Number(s.offer_price ?? s.price) / Number(s.price)) * 100);
          return (
            <article className="ad-dish" key={s.id}>
              <div className="ad-dish-img">
                {s.image ? <img src={s.image} alt={s.item_name} /> : <span>No photo</span>}
                {off > 0 && <em className="ad-fire"><FaFire /> -{off}%</em>}
              </div>
              <div className="ad-dish-body">
                <h4>{s.item_name}</h4>
                <div className="ad-dish-foot">
                  <strong>
                    <s>{money(s.price)}</s> {money(s.offer_price ?? s.price)}
                  </strong>
                  <div>
                    <button aria-label="Edit" onClick={() => onEdit(s)}><FaPen /></button>
                    <button aria-label="Delete" className="danger" onClick={() => onDelete(s)}><FaTrash /></button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/* ===================== CUSTOMERS ===================== */
function Customers({ customers, onDelete }) {
  const [q, setQ] = useState("");
  const list = customers.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="ad-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search customers..." />
        <p className="ad-note">{customers.length} accounts</p>
      </div>
      {list.length === 0 ? (
        <Empty text="No customers found." />
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr><th>Customer</th><th>Joined</th><th>Orders</th><th>Spent</th><th /></tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="ad-person">
                      <span className="ad-av">{c.name?.[0]?.toUpperCase()}</span>
                      <div>
                        <b>{c.name} {c.role === "admin" && <em className="ad-chip delivered">admin</em>}</b>
                        <small>{c.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{shortDate(c.created_at)}</td>
                  <td>{c.orders}</td>
                  <td><b>{money(c.spent)}</b></td>
                  <td>
                    {c.role !== "admin" && (
                      <button className="ad-icon danger" aria-label="Delete" onClick={() => onDelete(c)}>
                        <FaTrash />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ===================== REVIEWS ===================== */
function Reviews({ reviews, onDelete }) {
  return (
    <>
      {reviews.length === 0 && <Empty text="No reviews yet." />}
      <div className="ad-reviews">
        {reviews.map((r) => (
          <article className="ad-review" key={r.id}>
            <div className="ad-stars">
              {[1, 2, 3, 4, 5].map((n) => <FaStar key={n} className={n <= r.rating ? "on" : ""} />)}
            </div>
            <p>“{r.message}”</p>
            <div className="ad-review-foot">
              <div className="ad-person">
                {r.avatar ? <img className="ad-av" src={r.avatar} alt="" /> : <span className="ad-av">{r.name?.[0]?.toUpperCase()}</span>}
                <div><b>{r.name}</b><small>{r.role || "Customer"} · {shortDate(r.created_at)}</small></div>
              </div>
              <button className="ad-icon danger" aria-label="Delete" onClick={() => onDelete(r)}><FaTrash /></button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* ===================== PAGE ===================== */
function Admin() {
  const navigate = useNavigate();
  const user = getUser();

  const [tab, setTab] = useState("Overview");
  const [nav, setNav] = useState(false);
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null); // { type: "dish" | "offer", item }
  const [ask, setAsk] = useState(null); // { text, action }

  const load = useCallback(async () => {
    try {
      const [overview, orders, menu, specials, customers, reviews] = await Promise.all(
        ["/admin/overview", "/admin/orders", "/menu", "/admin/special-offers", "/admin/customers", "/admin/reviews"].map(
          (p) => api(p)
        )
      );
      setD({ overview, orders, menu, specials, customers, reviews });
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // used by the bell: refresh only orders and overview numbers
  const refreshOrders = async () => {
    try {
      const [overview, orders] = await Promise.all([api("/admin/overview"), api("/admin/orders")]);
      setD((prev) => prev && { ...prev, overview, orders });
    } catch {
      // try again in 30 seconds
    }
  };

  const notify = (msg, bad) => {
    setToast({ msg, bad });
    setTimeout(() => setToast(null), 2600);
  };

  // run a change, refresh the data, show a message
  const run = async (action, okMsg) => {
    try {
      await action();
      await load();
      setModal(null);
      notify(okMsg);
    } catch (err) {
      notify(err.message, true);
    }
  };

  const confirmDelete = (text, path, okMsg) =>
    setAsk({ text, action: () => run(() => api(path, "DELETE"), okMsg) });

  const go = (t) => {
    setTab(t);
    setNav(false);
    window.scrollTo(0, 0);
  };

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    window.dispatchEvent(new Event("auth-change"));
    navigate("/");
  };

  return (
    <div className="ad">
      {/* ---------- sidebar ---------- */}
      <aside className={`ad-side ${nav ? "open" : ""}`}>
        <div className="ad-brand">
          <span className="ad-logo"><FaUtensils /></span>
          <div>
            <b>TastyBite</b>
            <small>Admin dashboard</small>
          </div>
        </div>

        <p className="ad-label">MENU</p>
        <nav>
          {TABS.map(([t, Icon]) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => go(t)}>
              <Icon /> {t}
            </button>
          ))}
        </nav>

        <div className="ad-side-card">
          <b>Need to check the site?</b>
          <p>See it the way your customers do.</p>
          <Link to="/"><FaGlobe /> Website</Link>
          <button onClick={logout}><FaSignOutAlt /> Logout</button>
        </div>
      </aside>
      {nav && <div className="ad-scrim" onClick={() => setNav(false)} />}

      {/* ---------- main ---------- */}
      <main className="ad-main">
        <header className="ad-top">
          <button className="ad-burger" onClick={() => setNav(true)} aria-label="Open menu"><FaBars /></button>
          <h1>{tab}</h1>
          {d && (
            <NotificationBell
              orders={d.orders}
              onRefresh={refreshOrders}
              onNew={notify}
              onOpen={() => go("Orders")}
            />
          )}
          <div className="ad-user">
            <span className="ad-av">{user.name?.[0]?.toUpperCase() || "A"}</span>
            {user.name || "Admin"}
          </div>
        </header>

        {error && (
          <div className="ad-error">
            <b>{error}</b>
            <p>If it says “Admins only” or “Session expired”: make sure your account has role = admin, then logout and login again.</p>
          </div>
        )}
        {!error && !d && <div className="ad-loading">Loading...</div>}

        {d && !error && (
          <>
            {tab === "Overview" && <Overview d={d} name={(user.name || "Admin").split(" ")[0]} go={go} />}
            {tab === "Orders" && (
              <Orders
                orders={d.orders}
                setStatus={(id, status) => run(() => api(`/admin/orders/${id}`, "PATCH", { status }), "Order updated")}
              />
            )}
            {tab === "Menu" && (
              <MenuTab
                menu={d.menu}
                specials={d.specials}
                onAdd={() => setModal({ type: "dish" })}
                onEdit={(item) => setModal({ type: "dish", item })}
                onDelete={(m) =>
                  confirmDelete(`Delete “${m.item_name}”? Its offers will be removed too.`, `/menu/${m.id}`, "Dish deleted")
                }
              />
            )}
            {tab === "Offers" && (
              <OffersTab
                specials={d.specials}
                onAdd={() => setModal({ type: "offer" })}
                onEdit={(item) => setModal({ type: "offer", item })}
                onDelete={(s) => confirmDelete(`Remove the offer on “${s.item_name}”?`, `/offers/${s.id}`, "Offer removed")}
              />
            )}
            {tab === "Customers" && (
              <Customers
                customers={d.customers}
                onDelete={(c) => confirmDelete(`Delete the account of ${c.name}?`, `/admin/customers/${c.id}`, "Customer deleted")}
              />
            )}
            {tab === "Reviews" && (
              <Reviews
                reviews={d.reviews}
                onDelete={(r) => confirmDelete(`Delete the review from ${r.name}?`, `/feedback/${r.id}`, "Review deleted")}
              />
            )}
          </>
        )}
      </main>

      {/* ---------- popups ---------- */}
      {modal?.type === "dish" && d && (
        <Modal title={modal.item ? "Edit dish" : "Add a new dish"} onClose={() => setModal(null)}>
          <DishForm
            item={modal.item}
            categories={[...new Set(d.menu.map((m) => m.category))]}
            onClose={() => setModal(null)}
            onSave={(form) =>
              run(
                () => api(modal.item ? `/menu/${modal.item.id}` : "/menu", modal.item ? "PUT" : "POST", form),
                modal.item ? "Dish updated" : "Dish added"
              )
            }
          />
        </Modal>
      )}

      {modal?.type === "offer" && d && (
        <Modal title={modal.item ? "Edit offer" : "Add an offer"} onClose={() => setModal(null)}>
          <OfferForm
            item={modal.item}
            menu={d.menu}
            onClose={() => setModal(null)}
            onSave={(body) =>
              run(
                () => (modal.item ? api(`/offers/${modal.item.id}`, "PUT", body) : api("/offers", "POST", body)),
                modal.item ? "Offer updated" : "Offer added"
              )
            }
          />
        </Modal>
      )}

      {ask && (
        <Modal title="Are you sure?" onClose={() => setAsk(null)}>
          <p className="ad-ask">{ask.text}</p>
          <div className="ad-actions">
            <button className="ad-ghost" onClick={() => setAsk(null)}>Cancel</button>
            <button
              className="ad-primary danger"
              onClick={() => {
                ask.action();
                setAsk(null);
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}

      {toast && <div className={`ad-toast ${toast.bad ? "bad" : ""}`}>{toast.msg}</div>}
    </div>
  );
}

export default Admin;