
import { useState, useEffect } from "react";
import {
  LayoutDashboard, Map, Receipt, Users, ArrowLeftRight,
  Settings, Plus, Search, Bell, ArrowUpRight,
  ArrowDownRight, Wallet, Plane
} from "lucide-react";
import "./App.css";
import CreateTrip from "./CreateTrip";
import MyTrips from "./MyTrips";
import Expenses from "./Expenses";
import ItemizedExpense from "./ItemizedExpense";
import SettleUp from "./SettleUp";
import Friends from "./Friends";
import SettingsPage from "./Settings";
import Auth from "./components/Auth";
import Invitations from "./Invitation";

function formatRupees(paise = 0) {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });
}

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Create Trip", icon: Plus },
  { name: "My Trips", icon: Map },
  { name: "Invitations", icon: Bell },
  { name: "Expenses", icon: Receipt },
  { name: "Friends", icon: Users },
  { name: "Settle Up", icon: ArrowLeftRight },
  { name: "Restaurant Bill", icon: Receipt }
];

function Sidebar({ active, setActive, onLogout, user }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Plane size={21} /></div>
        <div>
          <h2>tripmate<span>.</span></h2>
          <p>TRAVEL TOGETHER</p>
        </div>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="navigation">
        {navItems.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={`nav-item ${active === name ? "active" : ""}`}
            onClick={() => setActive(name)}
          >
            <Icon size={19} />
            <span>{name}</span>
            {name === "Settle Up" && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="workspace-label">PREFERENCES</div>

        <button
          className={`nav-item ${active === "Settings" ? "active" : ""}`}
          onClick={() => setActive("Settings")}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div className="profile">
          <div className="avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="profile-info">
            <strong>{user?.name || "My Account"}</strong>
            <span>{user?.email || "Trip explorer"}</span>
          </div>
          <button
            onClick={onLogout}
            style={{
              border: "none",
              background: "transparent",
              color: "#dc2626",
              cursor: "pointer",
              fontWeight: "600"
            }}
          >
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
}

function StatCard({ title, amount, note, icon: Icon, color, trend }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h2>{amount}</h2>
      <div className="stat-note">
        {trend && (
          <span className="trend">
            <ArrowUpRight size={14} /> {trend}
          </span>
        )}
        <span>{note}</span>
      </div>
    </div>
  );
}

function Dashboard({ onCreateTrip, token }) {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [balanceData, setBalanceData] = useState(null);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTrips() {
      try {
        const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/trips", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error("Could not load trips.");
        }

        const data = await response.json();
        setTrips(data);

        if (data.length > 0) {
          setSelectedTrip(data[0]._id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    }

    loadTrips();
  }, [token]);

  useEffect(() => {
    if (!selectedTrip) {
      setBalanceData(null);
      setRecentExpenses([]);
      return;
    }

    async function loadTripData() {
      setLoading(true);
      setError("");

      try {
        const [balanceResponse, expenseResponse] = await Promise.all([
          fetch(`https://travelbuddy-tripmate.onrender.com/api/trips/${selectedTrip}/balances`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }),
          fetch(`https://travelbuddy-tripmate.onrender.com/api/trips/${selectedTrip}/expenses`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          })
        ]);

        if (!balanceResponse.ok || !expenseResponse.ok) {
          throw new Error("Could not load trip details.");
        }

        const balance = await balanceResponse.json();
        const expenses = await expenseResponse.json();

        setBalanceData(balance);
        setRecentExpenses(expenses);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadTripData();
  }, [selectedTrip, token]);

  const totalOwed = balanceData
    ? balanceData.friends.reduce(
        (total, friend) => total + Math.max(0, -friend.netPaise),
        0
      )
    : 0;

  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">TRIP OVERVIEW</div>
          <h1>Your trip dashboard <span>✦</span></h1>
          <p>Track spending, balances and settlements.</p>
        </div>
        <button className="primary-button" onClick={onCreateTrip}>
          <Plus size={18} /> Create new trip
        </button>
      </div>

      <section className="panel trip-selector-panel">
        <div>
          <h3>Select a trip</h3>
          <p>Choose which trip's finances you want to view.</p>
        </div>
        <select
          value={selectedTrip}
          onChange={(e) => setSelectedTrip(e.target.value)}
        >
          <option value="">Select a trip</option>
          {trips.map((trip) => (
            <option key={trip._id} value={trip._id}>
              {trip.tripName} — {trip.destination}
            </option>
          ))}
        </select>
      </section>

      {loading ? (
        <div className="panel dashboard-message">Loading trip data...</div>
      ) : error ? (
        <div className="panel dashboard-message">{error}</div>
      ) : !selectedTrip ? (
        <div className="panel dashboard-message">
          <h3>No trips found</h3>
          <p>Create your first trip to see its balance dashboard.</p>
          <button className="primary-button" onClick={onCreateTrip}>
            <Plus size={18} /> Create a trip
          </button>
        </div>
      ) : balanceData ? (
        <>
          <section className="stats-grid">
            <StatCard
              title="Total expenditure"
              amount={formatRupees(balanceData.totalSpentPaise)}
              note="Total cost of this trip"
              icon={Wallet}
              color="green"
            />
            <StatCard
              title="Friends"
              amount={balanceData.friends.length}
              note="Trip participants"
              icon={Users}
              color="blue"
            />
            <StatCard
              title="Expenses"
              amount={recentExpenses.length}
              note="Recorded expenses"
              icon={Receipt}
              color="purple"
            />
            <StatCard
              title="Outstanding"
              amount={formatRupees(totalOwed)}
              note="Pending settlement amount"
              icon={ArrowDownRight}
              color="orange"
            />
          </section>

          <section className="panel balance-panel">
            <div className="panel-heading">
              <div>
                <h3>Friend balances</h3>
                <p>{balanceData.tripName} · {balanceData.destination}</p>
              </div>
            </div>

            <div className="balance-table-wrap">
              <table className="balance-table">
                <thead>
                  <tr>
                    <th>Friend</th>
                    <th>Paid</th>
                    <th>Actual share</th>
                    <th>Net balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {balanceData.friends.map((friend) => (
                    <tr key={friend.friendName}>
                      <td><strong>{friend.friendName}</strong></td>
                      <td>{formatRupees(friend.paidPaise)}</td>
                      <td>{formatRupees(friend.sharePaise)}</td>
                      <td className={friend.netPaise >= 0 ? "positive-balance" : "negative-balance"}>
                        {friend.netPaise > 0 ? "+" : ""}
                        {formatRupees(friend.netPaise)}
                      </td>
                      <td>
                        <span className={`balance-status ${friend.netPaise > 0 ? "receive" : friend.netPaise < 0 ? "owe" : "settled"}`}>
                          {friend.netPaise > 0
                            ? "Gets money"
                            : friend.netPaise < 0
                            ? "Owes money"
                            : "Settled"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel settlement-panel">
            <div className="panel-heading">
              <div>
                <h3>Minimum-transfer settlement</h3>
                <p>The simplest way to settle this trip.</p>
              </div>
            </div>

            {balanceData.settlements.length === 0 ? (
              <p className="dashboard-message">
                Everyone is settled. No payments are needed.
              </p>
            ) : (
              balanceData.settlements.map((settlement, index) => (
                <div className="settlement-row" key={index}>
                  <div>
                    <strong>{settlement.from}</strong>
                    <span> pays </span>
                    <strong>{settlement.to}</strong>
                  </div>
                  <strong className="settlement-amount">
                    {formatRupees(settlement.amountPaise)}
                  </strong>
                </div>
              ))
            )}
          </section>

          <section className="panel transactions-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent expenses</h3>
                <p>Expenses recorded for this trip.</p>
              </div>
            </div>

            {recentExpenses.length === 0 ? (
              <p className="dashboard-message">No expenses recorded yet.</p>
            ) : (
              <div className="expense-list">
                {recentExpenses.map((expense) => (
                  <div className="expense-row" key={expense._id}>
                    <div className="expense-icon green">
                      <Receipt size={19} />
                    </div>
                    <div className="expense-info">
                      <strong>{expense.title}</strong>
                      <span>{expense.category} · Paid by {expense.payer}</span>
                    </div>
                    <strong className="expense-amount">
                      {formatRupees(expense.amountPaise)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}

function App() {
  const [active, setActive] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!savedToken || !savedUser) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      return null;
    }

    return savedToken;
  });

  const filteredNavItems = navItems.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }

    async function loadNotifications() {
      try {
        const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/invitations", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) return;

        const data = await response.json();

        if (Array.isArray(data)) {
          setNotifications(data.filter((item) => item.status === "pending"));
        }
      } catch (error) {
        console.error("Notification loading failed:", error);
      }
    }

    loadNotifications();
  }, [token, active]);

  const handleAuthSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setToken(localStorage.getItem("token"));
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setToken(null);
    setActive("Dashboard");
    setNotifications([]);
    setShowProfile(false);
  };

  const openPage = (page) => {
    setActive(page);
    setSearch("");
    setShowSearchResults(false);
    setShowNotifications(false);
    setShowProfile(false);
  };

  if (!user || !token) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="app-layout">
      <Sidebar
        active={active}
        setActive={openPage}
        onLogout={handleLogout}
        user={user}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {active}
          </div>

          <div className="topbar-actions">
            <div className="search-container">
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search pages..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowSearchResults(true);
                    setShowNotifications(false);
                    setShowProfile(false);
                  }}
                  onFocus={() => setShowSearchResults(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setSearch("");
                      setShowSearchResults(false);
                    }

                    if (e.key === "Enter" && filteredNavItems.length > 0) {
                      openPage(filteredNavItems[0].name);
                    }
                  }}
                />
                <kbd>⌘ K</kbd>
              </div>

              {showSearchResults && search.trim() && (
                <div className="search-results">
                  {filteredNavItems.length > 0 ? (
                    filteredNavItems.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.name}
                          onClick={() => openPage(item.name)}
                        >
                          <Icon size={16} />
                          <span>{item.name}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p>No matching pages found.</p>
                  )}
                </div>
              )}
            </div>

            <div className="notification-container">
              <button
                className="notification-button"
                aria-label="Notifications"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfile(false);
                  setShowSearchResults(false);
                }}
              >
                <Bell size={19} />
                {notifications.length > 0 && <i />}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <h3>Notifications</h3>

                  {notifications.length === 0 ? (
                    <p className="notification-empty">
                      No new notifications.
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <div className="notification-item" key={item._id}>
                        <strong>Trip invitation</strong>
                        <p>
                          {item.invitedBy?.name || "Someone"} invited you to
                          join {item.tripId?.tripName || "a trip"}.
                        </p>
                        <button onClick={() => openPage("Invitations")}>
                          View invitation
                        </button>
                      </div>
                    ))
                  )}

                  <button
                    className="notification-view-all"
                    onClick={() => openPage("Invitations")}
                  >
                    View all invitations
                  </button>
                </div>
              )}
            </div>

            <div className="profile-menu-container">
              <button
                className="top-avatar"
                onClick={() => {
                  setShowProfile(!showProfile);
                  setShowNotifications(false);
                  setShowSearchResults(false);
                }}
              >
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </button>

              {showProfile && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-info">
                    <strong>{user?.name || "My Account"}</strong>
                    <span>{user?.email || ""}</span>
                  </div>

                  <button onClick={() => openPage("Settings")}>
                    <Settings size={16} /> Settings
                  </button>

                  <button
                    className="profile-logout"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          {active === "Dashboard" ? (
            <Dashboard
              onCreateTrip={() => openPage("Create Trip")}
              token={token}
            />
          ) : active === "Create Trip" ? (
            <CreateTrip />
          ) : active === "My Trips" ? (
            <MyTrips />
          ) : active === "Invitations" ? (
            <Invitations />
          ) : active === "Expenses" ? (
            <Expenses />
          ) : active === "Restaurant Bill" ? (
            <ItemizedExpense />
          ) : active === "Settle Up" ? (
            <SettleUp />
          ) : active === "Friends" ? (
            <Friends />
          ) : active === "Settings" ? (
            <SettingsPage />
          ) : (
            <div className="coming-soon">
              <div className="coming-icon"><Plane size={28} /></div>
              <h2>{active}</h2>
              <p>This section is part of our upcoming development modules.</p>
              <button
                className="primary-button"
                onClick={() => openPage("Dashboard")}
              >
                Back to dashboard
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
