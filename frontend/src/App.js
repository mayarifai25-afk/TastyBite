import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import "./styles/App.css";

import NavBar from "./Component/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Menu from "./pages/Menu";
import Footer from "./pages/Footer";
import Cart from "./Component/Cart";
import Add from "./pages/Add";
import Auth from "./Component/Auth";
import Admin from "./pages/Admin";
import MyOrders from "./pages/MyOrders";
import AdminRoute from "./Component/AdminRoute";
import { CartProvider } from "./pages/CartContext";

// the admin dashboard has its own sidebar, so hide the site navbar + footer there
function Layout() {
  const isAdmin = useLocation().pathname.startsWith("/admin");

  return (
    <div className="App">
      {!isAdmin && <NavBar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/add" element={<Add />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          }
        />
      </Routes>

      {!isAdmin && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Layout />
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;