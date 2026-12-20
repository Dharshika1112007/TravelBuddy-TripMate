
import { useEffect, useState } from "react";
import { MapPin, CalendarDays, Users, RefreshCw, Mail } from "lucide-react";

function MyTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [emails, setEmails] = useState({});
  const [messages, setMessages] = useState({});
  const [sending, setSending] = useState({});

  const fetchTrips = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/trips", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to fetch trips");
      }

      const data = await response.json();
      setTrips(data);
    } catch (err) {
      setError("Unable to load trips. Please check your login and backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const sendInvitation = async (tripId) => {
    const email = (emails[tripId] || "").trim();

    if (!email) {
      setMessages((prev) => ({
        ...prev,
        [tripId]: "Please enter an email address."
      }));
      return;
    }

    try {
      setSending((prev) => ({ ...prev, [tripId]: true }));
      setMessages((prev) => ({ ...prev, [tripId]: "" }));

      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/trips/${tripId}/invitations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ email })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not send invitation.");
      }

      setMessages((prev) => ({
        ...prev,
        [tripId]: "Invitation sent successfully!"
      }));

      setEmails((prev) => ({ ...prev, [tripId]: "" }));
    } catch (err) {
      setMessages((prev) => ({
        ...prev,
        [tripId]: err.message
      }));
    } finally {
      setSending((prev) => ({ ...prev, [tripId]: false }));
    }
  };

  return (
    <div className="my-trips-page">
      <div className="my-trips-header">
        <div>
          <h1>My Trips</h1>
          <p>All your saved adventures in one place.</p>
        </div>
        <button className="refresh-trips-btn" onClick={fetchTrips}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {loading && <p className="trips-message">Loading your trips...</p>}

      {error && <p className="trips-error">{error}</p>}

      {!loading && !error && trips.length === 0 && (
        <div className="empty-trips">
          <MapPin size={35} />
          <h3>No trips yet</h3>
          <p>Create your first trip to see it here.</p>
        </div>
      )}

      {!loading && !error && trips.length > 0 && (
        <div className="my-trips-grid">
          {trips.map((trip) => (
            <div className="my-trip-card" key={trip._id}>
              <div className="my-trip-card-top">
                <div className="trip-icon">
                  <MapPin size={22} />
                </div>
                <span className="trip-status">Saved</span>
              </div>

              <h2>{trip.tripName}</h2>
              <p className="trip-destination">{trip.destination}</p>

              <div className="trip-detail">
                <CalendarDays size={17} />
                <span>
                  {trip.startDate
                    ? new Date(trip.startDate).toLocaleDateString("en-IN")
                    : "Not set"}{" "}
                  –{" "}
                  {trip.endDate
                    ? new Date(trip.endDate).toLocaleDateString("en-IN")
                    : "Not set"}
                </span>
              </div>

              <div className="trip-detail">
                <Users size={17} />
                <span>{trip.friends.length} friends</span>
              </div>

              <div className="trip-friends">
                {trip.friends.map((friend, index) => (
                  <span key={index} className="friend-chip">
                    {friend}
                  </span>
                ))}
              </div>

              <div style={{ marginTop: "20px", borderTop: "1px solid #e5e7eb", paddingTop: "16px" }}>
                <h3 style={{ fontSize: "15px", marginBottom: "10px" }}>
                  <Mail size={16} style={{ verticalAlign: "middle", marginRight: "6px" }} />
                  Invite a friend
                </h3>

                <input
                  type="email"
                  placeholder="Enter registered email"
                  value={emails[trip._id] || ""}
                  onChange={(e) =>
                    setEmails((prev) => ({
                      ...prev,
                      [trip._id]: e.target.value
                    }))
                  }
                  style={{
                    width: "100%",
                    padding: "11px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    marginBottom: "10px",
                    boxSizing: "border-box"
                  }}
                />

                <button
                  className="primary-button"
                  onClick={() => sendInvitation(trip._id)}
                  disabled={sending[trip._id]}
                >
                  {sending[trip._id] ? "Sending..." : "Send Invitation"}
                </button>

                {messages[trip._id] && (
                  <p style={{ marginTop: "10px", fontSize: "13px" }}>
                    {messages[trip._id]}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTrips;
