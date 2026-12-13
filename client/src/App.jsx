import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useState } from "react";
import "./App.css";
import AuthPage from "./pages/AuthPage.jsx";
import BudgetPage from "./pages/BudgetPage.jsx";
import CategoriesPage from "./pages/CategoriesPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import TransactionsPage from "./pages/TransactionsPage.jsx";
import WorkspaceLayout from "./components/WorkspaceLayout.jsx";

function App() {
  // State here is shared by the login routes and protected workspace routes.
  // Reading local storage on first render restores a signed-in session after refresh.
  const [token, setToken] = useState(
    () => localStorage.getItem("financeToken") || "",
  );
  const logout = () => {
    localStorage.removeItem("financeToken");
    setToken("");
  };

  return (
    <BrowserRouter>
      {/* Routes turn the URL into a page component; the nested routes share the workspace layout. */}
      <Routes>
        <Route
          path="/login"
          element={
            token ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AuthPage mode="login" onAuthenticated={setToken} />
            )
          }
        />
        <Route
          path="/register"
          element={
            token ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AuthPage mode="register" onAuthenticated={setToken} />
            )
          }
        />
        <Route
          element={
            token ? (
              <WorkspaceLayout onLogout={logout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage token={token} />} />
          <Route
            path="/transactions"
            element={<TransactionsPage token={token} />}
          />
          <Route path="/budgets" element={<BudgetPage token={token} />} />
          <Route
            path="/categories"
            element={<CategoriesPage token={token} />}
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
