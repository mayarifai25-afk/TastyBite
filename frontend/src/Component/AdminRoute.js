import React from "react";
import { Navigate } from "react-router-dom";

// only lets admins in; everyone else goes back to Home
function AdminRoute({ children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }
  return user?.role === "admin" ? children : <Navigate to="/" replace />;
}

export default AdminRoute;