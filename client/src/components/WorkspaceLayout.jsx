import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Icon from "./Icon.jsx";

// These routes drive both the sidebar links and the active page title.
const navigation = [
  { to: "/dashboard", label: "Overview", icon: "grid" },
  { to: "/transactions", label: "Transactions", icon: "transactions" },
  { to: "/budgets", label: "Budget planner", icon: "budget" },
  { to: "/categories", label: "Categories", icon: "categories" },
];

function WorkspaceLayout({ onLogout }) {
  // Router hooks read the current URL and let buttons navigate without refreshing the page.
  const location = useLocation();
  const navigate = useNavigate();
  const activePage =
    navigation.find((item) => item.to === location.pathname)?.label ||
    "Overview";
  const isOverview = location.pathname === "/dashboard";
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand" to="/dashboard" aria-label="Ledgerly overview">
          <span className="brand-symbol">
            <Icon name="wallet" size={21} />
          </span>
          <span className="brand-name">
            ledgerly<span>.</span>
          </span>
        </Link>
        <div className="workspace-chip">
          <span className="workspace-avatar">P</span>
          <span>
            <strong>Personal finances</strong>
            <small>Finance overview</small>
          </span>
          <span className="workspace-dots">•••</span>
        </div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              end
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link${isActive ? " active" : ""}`
              }
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.to === "/transactions" && (
                <span className="nav-arrow">↗</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-mark">
              <Icon name="spark" size={17} />
            </span>
            <strong>Stay in control</strong>
            <p>Review your spending regularly and keep your goals in sight.</p>
            <Link to="/budgets">
              Review budget <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          <div className="sidebar-user">
            <span className="user-avatar">LS</span>
            <span className="sidebar-user-copy">
              <strong>Ledgerly user</strong>
              <small>Personal account</small>
            </span>
            <button
              type="button"
              className="icon-button logout-icon"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-title">
            <span>WORKSPACE / {activePage.toUpperCase()}</span>
            <strong>{activePage}</strong>
          </div>
          <div className="topbar-actions">
            <div className="topbar-date">
              <Icon name="calendar" size={16} />
              <span>
                {new Date().toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
            <span className="topbar-divider" />
            <span className="avatar-small">LS</span>
            <span className="topbar-user-name">Ledgerly user</span>
            <button
              className="button button-primary topbar-add"
              type="button"
              onClick={() => navigate("/transactions?new=1")}
            >
              <Icon name="plus" size={16} />
              New transaction
            </button>
          </div>
        </header>
        <main
          className={`content-area${isOverview ? " overview-content" : ""}`}
        >
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <span>Ledgerly Personal Finance</span>
          <span>Clear numbers. Better decisions.</span>
        </footer>
      </div>
    </div>
  );
}

export default WorkspaceLayout;
