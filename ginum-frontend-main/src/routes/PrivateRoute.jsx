import React from "react";
import { Navigate, Outlet } from "react-router-dom";

// PrivateRoute component to protect authenticated routes
const PrivateRoute = ({ children, requiredRole }) => {
  // Check if the user is authenticated via isLoggedIn cookie
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  };

  const isAuthenticated = getCookie("isLoggedIn") === "true" || !!sessionStorage.getItem("auth_token") || !!sessionStorage.getItem("token");

  // If the user is not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }


  const role = sessionStorage.getItem("role");

if (requiredRole && role !== requiredRole) {
    return <Navigate to={role === "EMPLOYEE" ? "/pos" : "/dashboard"} replace />;
}

return children ? children : <Outlet />;
};

export default PrivateRoute;
