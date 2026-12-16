// Extra routes for the admin dashboard.
// In index.js add:
//   import registerAdminRoutes from "./adminRoutes.js";
//   registerAdminRoutes({ app, db, requireAdmin, fileURL });   <- before START SERVER

export default function registerAdminRoutes({ app, db, requireAdmin, fileURL }) {
  const q = (sql, params) => db.promise().query(sql, params).then(([rows]) => rows);
  const fail = (res) => (err) => {
    console.log(err);
    res.status(500).json({ message: "Database error" });
  };

  /* ---------- overview numbers ---------- */
  app.get("/admin/overview", requireAdmin, async (req, res) => {
    try {
      const [t] = await q(`
        SELECT COUNT(*) AS orders,
               COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS revenue,
               COALESCE(SUM(status = 'pending'), 0) AS pending,
               COALESCE(SUM(DATE(created_at) = CURDATE()), 0) AS today
        FROM orders`);
      const [c] = await q("SELECT COUNT(*) AS n FROM users WHERE role IS NULL OR role <> 'admin'");
      const [m] = await q("SELECT COUNT(*) AS n FROM menu");
      const [o] = await q("SELECT COUNT(*) AS n FROM offers");
      const daily = await q(`
        SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS orders, SUM(total) AS total
        FROM orders
        WHERE status <> 'cancelled' AND created_at >= CURDATE() - INTERVAL 6 DAY
        GROUP BY DATE(created_at)`);
      const top = await q(`
        SELECT oi.item_name, SUM(oi.quantity) AS qty
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
        GROUP BY oi.item_name ORDER BY qty DESC LIMIT 5`);

      res.json({
        orders: Number(t.orders),
        revenue: Number(t.revenue),
        pending: Number(t.pending),
        today: Number(t.today),
        customers: c.n,
        dishes: m.n,
        offers: o.n,
        daily,
        top,
      });
    } catch (err) {
      fail(res)(err);
    }
  });

  /* ---------- orders: change status ---------- */
  app.patch("/admin/orders/:id", requireAdmin, (req, res) => {
    const { status } = req.body;
    if (!["pending", "preparing", "delivered", "cancelled"].includes(status))
      return res.status(400).json({ message: "Invalid status" });
    db.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id], (err) =>
      err ? fail(res)(err) : res.json({ success: true })
    );
  });

  /* ---------- customers ---------- */
  app.get("/admin/customers", requireAdmin, async (req, res) => {
    try {
      res.json(
        await q(`
          SELECT u.id, u.name, u.email, u.role, u.created_at,
                 COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
          FROM users u
          LEFT JOIN orders o ON o.email = u.email AND o.status <> 'cancelled'
          GROUP BY u.id ORDER BY u.id DESC`)
      );
    } catch (err) {
      fail(res)(err);
    }
  });

  app.delete("/admin/customers/:id", requireAdmin, (req, res) => {
    db.query(
      "DELETE FROM users WHERE id = ? AND (role IS NULL OR role <> 'admin')",
      [req.params.id],
      (err) => (err ? fail(res)(err) : res.json({ success: true }))
    );
  });

  /* ---------- offers (with photo + menu id) ---------- */
  app.get("/admin/special-offers", requireAdmin, async (req, res) => {
    try {
      const rows = await q(`
        SELECT o.id, o.menu_id, o.offer_price, m.item_name, m.price, m.image
        FROM offers o JOIN menu m ON m.id = o.menu_id
        ORDER BY o.id DESC`);
      res.json(rows.map((r) => ({ ...r, image: fileURL(req, r.image) })));
    } catch (err) {
      fail(res)(err);
    }
  });

  app.put("/offers/:id", requireAdmin, (req, res) => {
    db.query(
      "UPDATE offers SET offer_price = ? WHERE id = ?",
      [req.body.offer_price || null, req.params.id],
      (err) => (err ? fail(res)(err) : res.json({ success: true }))
    );
  });

  /* ---------- reviews (full info) ---------- */
  app.get("/admin/reviews", requireAdmin, async (req, res) => {
    try {
      const rows = await q(
        "SELECT id, name, role, message, rating, avatar, created_at FROM feedback ORDER BY id DESC"
      );
      res.json(rows.map((r) => ({ ...r, avatar: fileURL(req, r.avatar) })));
    } catch (err) {
      fail(res)(err);
    }
  });
}