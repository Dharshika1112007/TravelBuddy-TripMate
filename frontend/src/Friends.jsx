
import { useEffect, useState } from "react";
import { Users, Wallet } from "lucide-react";

const API = "https://travelbuddy-tripmate.onrender.com";

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem("token")}`
  };
}

function formatRupees(paise = 0) {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });
}

export default function Friends() {
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState("");
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTrips() {
      try {
        const response = await fetch(`${API}/api/trips`, {
          headers: getAuthHeaders()
        });

        if (!response.ok) throw new Error("Could not load trips.");

        const data = await response.json();
        setTrips(data);

        if (data.length > 0) {
          setTripId(data[0]._id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    }

    loadTrips();
  }, []);

  useEffect(() => {
    if (!tripId) {
      setBalances(null);
      return;
    }

    async function loadBalances() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API}/api/trips/${tripId}/balances`,
          { headers: getAuthHeaders() }
        );

        if (!response.ok) throw new Error("Could not load friends.");

        const data = await response.json();
        setBalances(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBalances();
  }, [tripId]);

  return (
    <div className="friends-page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">TRIP MEMBERS</div>
          <h1>Your Friends</h1>
          <p>View your trip members and their expense contributions.</p>
        </div>
        <div className="friends-heading-icon">
          <Users size={25} />
        </div>
      </div>

      <section className="panel trip-selector-panel">
        <div>
          <h3>Select a trip</h3>
          <p>Choose a trip to view its members.</p>
        </div>

        <select
          value={tripId}
          onChange={e => setTripId(e.target.value)}
        >
          <option value="">Select a trip</option>
          {trips.map(trip => (
            <option key={trip._id} value={trip._id}>
              {trip.tripName} — {trip.destination}
            </option>
          ))}
        </select>
      </section>

      {loading ? (
        <div className="panel dashboard-message">Loading friends...</div>
      ) : error ? (
        <div className="panel dashboard-message">{error}</div>
      ) : !tripId ? (
        <div className="panel dashboard-message">
          <h3>No trips found</h3>
          <p>Create a trip to see its friends here.</p>
        </div>
      ) : balances ? (
        <>
          <div className="friends-summary">
            <div className="panel">
              <Users size={21} />
              <span>Total friends</span>
              <h2>{balances.friends.length}</h2>
            </div>
            <div className="panel">
              <Wallet size={21} />
              <span>Trip expenditure</span>
              <h2>{formatRupees(balances.totalSpentPaise)}</h2>
            </div>
          </div>

          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Trip members</h3>
                <p>{balances.tripName} · {balances.destination}</p>
              </div>
            </div>

            <div className="friends-grid">
              {balances.friends.map(friend => (
                <div className="friend-card" key={friend.friendName}>
                  <div className="friend-card-top">
                    <div className="friend-avatar">
                      {friend.friendName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3>{friend.friendName}</h3>
                      <span>Trip participant</span>
                    </div>
                  </div>

                  <div className="friend-detail">
                    <span>Amount paid</span>
                    <strong>{formatRupees(friend.paidPaise)}</strong>
                  </div>

                  <div className="friend-detail">
                    <span>Actual share</span>
                    <strong>{formatRupees(friend.sharePaise)}</strong>
                  </div>

                  <div className="friend-net">
                    <span>Net balance</span>
                    <strong className={
                      friend.netPaise > 0
                        ? "positive-balance"
                        : friend.netPaise < 0
                        ? "negative-balance"
                        : "settled"
                    }>
                      {friend.netPaise > 0 ? "+" : ""}
                      {formatRupees(friend.netPaise)}
                    </strong>
                  </div>

                  <div className={`friend-status ${
                    friend.netPaise > 0
                      ? "receive"
                      : friend.netPaise < 0
                      ? "owe"
                      : "settled"
                  }`}>
                    {friend.netPaise > 0
                      ? "Gets money"
                      : friend.netPaise < 0
                      ? "Owes money"
                      : "Settled"}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
