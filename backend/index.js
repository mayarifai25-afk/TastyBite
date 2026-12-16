import express from "express";
import mysql from "mysql2";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { OAuth2Client } from "google-auth-library";
import "dotenv/config";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const app = express();
app.set("trust proxy", 1); // Render is behind a proxy: build https image links
// FRONTEND_URL = your website link(s), comma separated, no trailing slash
app.use(
  cors(
    process.env.FRONTEND_URL
      ? { origin: process.env.FRONTEND_URL.split(",").map((u) => u.trim()) }
      : undefined
  )
);
app.use(express.json());
app.use("/image", express.static("image"));

/* ================== Multer Config ================== */
fs.mkdirSync("image", { recursive: true }); // make sure the folder exists

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "image/"),
  filename: (req, file, cb) => {
    cb(
      null,
      file.originalname.split(".")[0] +
        "_" +
        Date.now() +
        path.extname(file.originalname)
    );
  },
});
const upload = multer({ storage });

// review photos go to their own folder: images only, max 2MB
fs.mkdirSync("image/reviews", { recursive: true });

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "image/reviews/"),
  filename: (req, file, cb) =>
    cb(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    cb(
      null,
      /\.(jpe?g|png|webp)$/i.test(file.originalname) &&
        /^image\/(jpeg|png|webp)$/.test(file.mimetype)
    ),
});

/* ================== MySQL Connection ================== */
// Online (TiDB Cloud): set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL=true
// Local (XAMPP): keep using DATABASE_URL
const db = mysql.createPool(
  process.env.DB_HOST
    ? {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 4000,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        ssl: process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2" } : undefined,
        waitForConnections: true,
        connectionLimit: 5,
        enableKeepAlive: true,
      }
    : process.env.DATABASE_URL
);

db.query("SELECT 1", (err) => {
  if (err) console.log("DB connection error:", err);
  else console.log("✅ MySQL connected");
});

/* ================== AUTH MIDDLEWARE ================== */
// any logged-in user
const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Please login first" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Session expired, please login again" });
  }
};

// admin only
const requireAdmin = (req, res, next) =>
  requireAuth(req, res, () => {
    if (req.user.role !== "admin")
      return res.status(403).json({ message: "Admins only" });
    next();
  });

// helper: full link stays as is, file name is served from /image
const fileURL = (req, file) => {
  if (!file) return null;
  if (file.startsWith("http")) return file;
  return `${req.protocol}://${req.get("host")}/image/${file}`;
};

const withImageURL = (req, item) => ({
  ...item,
  image: fileURL(req, item.image),
});

app.get("/", (req, res) => res.send("TastyBite API is running ✅"));

/* ================== MENU ROUTES ================== */
app.get("/menu", (req, res) => {
  db.query(
    "SELECT id, item_name, price, category, image FROM menu",
    (err, data) => {
      if (err) return res.status(500).json(err);
      res.json(data.map((item) => withImageURL(req, item)));
    }
  );
});

app.post("/menu", requireAdmin, upload.single("image"), (req, res) => {
  const { name, price, category } = req.body;
  const image = req.file ? req.file.filename : null;
  db.query(
    "INSERT INTO menu (item_name, price, category, image) VALUES (?, ?, ?, ?)",
    [name, price, category || "Food", image],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json("Menu Added Successfully");
    }
  );
});

/* ================== OFFERS (Today's Specials) ================== */
// public: the specials shown on Home
app.get("/offers", (req, res) => {
  const q = `
    SELECT m.id, m.item_name, m.category, m.image,
           m.price AS original_price,
           COALESCE(o.offer_price, m.price) AS price
    FROM offers o
    JOIN menu m ON m.id = o.menu_id
    ORDER BY o.id DESC
    LIMIT 6`;
  db.query(q, (err, data) => {
    if (err) return res.status(500).json(err);
    res.json(data.map((item) => withImageURL(req, item)));
  });
});

// admin: add a menu item to the specials
app.post("/offers", requireAdmin, (req, res) => {
  const { menu_id, offer_price } = req.body;
  if (!menu_id) return res.status(400).json({ message: "menu_id required" });
  db.query(
    "INSERT INTO offers (menu_id, offer_price) VALUES (?, ?)",
    [menu_id, offer_price || null],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ success: true });
    }
  );
});

// admin: remove an offer
app.delete("/offers/:id", requireAdmin, (req, res) => {
  db.query("DELETE FROM offers WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ success: true });
  });
});

/* ================== FEEDBACK ================== */
// public: latest reviews
app.get("/feedback", (req, res) => {
  db.query(
    "SELECT id, name, role, message, rating, avatar, created_at FROM feedback ORDER BY created_at DESC LIMIT 12",
    (err, data) => {
      if (err) return res.status(500).json(err);
      res.json(
        data.map((item) => ({ ...item, avatar: fileURL(req, item.avatar) }))
      );
    }
  );
});

// logged-in users can leave a review
app.post("/feedback", requireAuth, avatarUpload.single("image"), (req, res) => {
  const message = (req.body.message || "").trim();
  const role = (req.body.role || "").trim().slice(0, 40) || "Customer";
  const rating = Math.min(
    5,
    Math.max(1, Math.round(Number(req.body.rating)) || 5)
  );
  const avatar = req.file ? `reviews/${req.file.filename}` : null;
  if (!message) return res.status(400).json({ message: "Write something first" });

  db.query(
    "INSERT INTO feedback (user_id, name, role, message, rating, avatar) VALUES (?, ?, ?, ?, ?, ?)",
    [req.user.id, req.user.name, role, message.slice(0, 500), rating, avatar],
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ success: true });
    }
  );
});

/* ================== ORDERS ROUTE ================== */
// user id if logged in, otherwise null (guest)
const optionalUserId = (req) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    return jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return null;
  }
};

app.post("/orders", (req, res) => {
  const { customer, items, total } = req.body;

  if (!customer || !items || items.length === 0)
    return res.status(400).json({ message: "Order is empty" });

  db.query(
    "INSERT INTO orders (name, email, location, total, user_id) VALUES (?, ?, ?, ?, ?)",
    [customer.name, customer.email, customer.Location, total, optionalUserId(req)],
    (err, result) => {
      if (err) return fail(res)(err);

      const values = items.map((item) => [
        result.insertId,
        item.item_name,
        item.price,
        item.counter,
      ]);

      db.query(
        "INSERT INTO order_items (order_id, item_name, price, quantity) VALUES ?",
        [values],
        (err2) => {
          if (err2) return fail(res)(err2);
          res.json({ success: true });
        }
      );
    }
  );
});

// the logged-in user's own orders
app.get("/my-orders", requireAuth, (req, res) => {
  db.query(
    "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC",
    [req.user.id],
    (err, orders) => {
      if (err) return fail(res)(err);
      if (orders.length === 0) return res.json([]);

      db.query(
        "SELECT * FROM order_items WHERE order_id IN (?)",
        [orders.map((o) => o.id)],
        (err2, items) => {
          if (err2) return fail(res)(err2);
          res.json(
            orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }))
          );
        }
      );
    }
  );
});

/* ================== REGISTER ================== */
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "All fields required" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword],
      (err, result) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY")
            return res.status(400).json({ message: "Email already exists" });
          return res.status(500).json({ message: "Database error" });
        }
        res.json({
          message: "User registered successfully",
          userId: result.insertId,
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

/* ================== LOGIN ================== */
const sendLogin = (res, user) => {
  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
  res.json({
    message: "Login successful",
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
};

app.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "All fields required" });

  db.query(
    "SELECT id, name, email, password, role FROM users WHERE email = ?",
    [email],
    async (err, result) => {
      if (err) return res.status(500).json({ message: "Database error" });
      if (result.length === 0)
        return res.status(401).json({ message: "Invalid email or password" });

      const user = result[0];
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch)
        return res.status(401).json({ message: "Invalid email or password" });

      sendLogin(res, user);
    }
  );
});

/* ================== GOOGLE LOGIN ================== */
app.post("/google", async (req, res) => {
  const { credential } = req.body;
  if (!credential)
    return res.status(400).json({ message: "Missing Google credential" });

  try {
    // check the token really comes from Google for OUR app
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { email, name, email_verified } = ticket.getPayload();

    if (!email || !email_verified)
      return res.status(401).json({ message: "Google email is not verified" });

    db.query(
      "SELECT id, name, email, role FROM users WHERE email = ?",
      [email],
      async (err, result) => {
        if (err) return res.status(500).json({ message: "Database error" });

        // already has an account -> just log in
        if (result.length > 0) return sendLogin(res, result[0]);

        // first time -> create the account (random password, they use Google)
        const userName = name || email.split("@")[0];
        const randomPass = await bcrypt.hash(randomUUID(), 10);
        db.query(
          "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
          [userName, email, randomPass],
          (err2, r) => {
            if (err2) return res.status(500).json({ message: "Database error" });
            sendLogin(res, { id: r.insertId, name: userName, email, role: "user" });
          }
        );
      }
    );
  } catch (error) {
    res.status(401).json({ message: "Google sign-in failed" });
  }
});

/* ================== ADMIN DASHBOARD ================== */
const send = (res) => (err, data) => {
  if (err) return res.status(500).json({ message: "Database error" });
  res.json(data);
};

app.get("/admin/stats", requireAdmin, (req, res) => {
  db.query(
    "SELECT COUNT(*) AS customers FROM users WHERE role IS NULL OR role <> 'admin'",
    (err, data) => send(res)(err, data?.[0])
  );
});

app.get("/admin/orders", requireAdmin, (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id DESC", (err, orders) => {
    if (err) return send(res)(err);
    db.query("SELECT * FROM order_items", (err2, items) => {
      if (err2) return send(res)(err2);
      res.json(
        orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }))
      );
    });
  });
});

app.get("/admin/offers", requireAdmin, (req, res) => {
  db.query(
    "SELECT o.id, o.offer_price, m.item_name, m.price FROM offers o JOIN menu m ON m.id = o.menu_id ORDER BY o.id DESC",
    send(res)
  );
});

app.get("/admin/feedback", requireAdmin, (req, res) => {
  db.query("SELECT id, name, message, rating FROM feedback ORDER BY id DESC", send(res));
});

app.delete("/feedback/:id", requireAdmin, (req, res) => {
  db.query("DELETE FROM feedback WHERE id = ?", [req.params.id], send(res));
});

app.put("/menu/:id", requireAdmin, upload.single("image"), (req, res) => {
  const { name, price, category } = req.body;
  db.query(
    "UPDATE menu SET item_name = ?, price = ?, category = ?, image = COALESCE(?, image) WHERE id = ?",
    [name, price, category || "Food", req.file?.filename || null, req.params.id],
    send(res)
  );
});

app.delete("/menu/:id", requireAdmin, (req, res) => {
  // remove its offers first
  db.query("DELETE FROM offers WHERE menu_id = ?", [req.params.id], (err) => {
    if (err) return send(res)(err);
    db.query("DELETE FROM menu WHERE id = ?", [req.params.id], send(res));
  });
});

/* ================== ADMIN DASHBOARD (extra) ================== */
const q = (sql, params) => db.promise().query(sql, params).then(([rows]) => rows);
const fail = (res) => (err) => {
  console.log(err);
  res.status(500).json({ message: "Database error" });
};

// overview numbers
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
      GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')`);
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

// orders: change status
app.patch("/admin/orders/:id", requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!["pending", "preparing", "on_the_way", "delivered", "cancelled"].includes(status))
    return res.status(400).json({ message: "Invalid status" });
  db.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id], (err) =>
    err ? fail(res)(err) : res.json({ success: true })
  );
});

// customers (with how many orders / how much they spent)
app.get("/admin/customers", requireAdmin, async (req, res) => {
  try {
    res.json(
      await q(`
        SELECT u.id, u.name, u.email, u.role, u.created_at,
               COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
        FROM users u
        LEFT JOIN orders o ON o.email = u.email AND o.status <> 'cancelled'
        GROUP BY u.id, u.name, u.email, u.role, u.created_at ORDER BY u.id DESC`)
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

// offers with photo + menu id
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

// reviews with full info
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

/* ================== START SERVER ================== */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));