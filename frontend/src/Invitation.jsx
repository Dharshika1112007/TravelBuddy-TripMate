
import { useEffect, useState } from "react";
import { Mail, Check, X, RefreshCw, MapPin, CalendarDays } from "lucide-react";

function Invitations() {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  async function loadInvitations() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/invitations", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load invitations.");
      }

      setInvitations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateInvitation(id, action) {
    setUpdating(id);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/invitations/${id}/${action}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update invitation.");
      }

      setMessage(
        action === "accept"
          ? "Invitation accepted successfully!"
          : "Invitation rejected successfully."
      );

      await loadInvitations();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating("");
    }
  }

  useEffect(() => {
    loadInvitations();
  }, []);

  const pending = invitations.filter((item) => item.status === "pending");
  const accepted = invitations.filter((item) => item.status === "accepted");
  const rejected = invitations.filter((item) => item.status === "rejected");

  function InvitationCard({ invitation }) {
    const trip = invitation.tripId;

    return (
      <div className="panel" style={{ padding: "22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <h3>{trip?.tripName || "Trip invitation"}</h3>
            <p><MapPin size={15} style={{ verticalAlign: "middle" }} /> {trip?.destination || "Destination unavailable"}</p>
            <p>Invited by: <strong>{invitation.invitedBy?.name || "A friend"}</strong></p>
            {trip?.startDate && (
              <p>
                <CalendarDays size={15} style={{ verticalAlign: "middle" }} />{" "}
                {new Date(trip.startDate).toLocaleDateString("en-IN")}
                {trip.endDate && ` – ${new Date(trip.endDate).toLocaleDateString("en-IN")}`}
              </p>
            )}
          </div>

          <span style={{
            alignSelf: "flex-start",
            padding: "6px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: "600",
            background: invitation.status === "accepted" ? "#dcfce7" : invitation.status === "rejected" ? "#fee2e2" : "#fef3c7",
            color: invitation.status === "accepted" ? "#166534" : invitation.status === "rejected" ? "#991b1b" : "#92400e"
          }}>
            {invitation.status.toUpperCase()}
          </span>
        </div>

        {invitation.status === "pending" && (
          <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
            <button
              className="primary-button"
              disabled={updating === invitation._id}
              onClick={() => updateInvitation(invitation._id, "accept")}
            >
              <Check size={16} /> Accept
            </button>

            <button
              className="primary-button"
              style={{ background: "#dc2626" }}
              disabled={updating === invitation._id}
              onClick={() => updateInvitation(invitation._id, "reject")}
            >
              <X size={16} /> Reject
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="welcome-row" style={{ display: "block" }}>
      <div className="eyebrow">TRIP CONNECTIONS</div>
      <h1>Your invitations <span>✉</span></h1>
      <p>Manage invitations to join trips with friends.</p>

      <button className="primary-button" onClick={loadInvitations} style={{ marginTop: "20px" }}>
        <RefreshCw size={17} /> Refresh
      </button>

      {message && <div className="panel" style={{ marginTop: "20px" }}>{message}</div>}
      {error && <div className="panel" style={{ marginTop: "20px", color: "#dc2626" }}>{error}</div>}

      {loading ? (
        <div className="panel" style={{ marginTop: "20px" }}>Loading invitations...</div>
      ) : invitations.length === 0 ? (
        <div className="panel" style={{ marginTop: "20px" }}>
          <Mail size={30} />
          <h3>No invitations yet</h3>
          <p>When someone invites you to a trip, it will appear here.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "24px", marginTop: "24px" }}>
          {[
            { title: "Pending invitations", items: pending },
            { title: "Accepted invitations", items: accepted },
            { title: "Rejected invitations", items: rejected }
          ].map((section) => (
            <section key={section.title}>
              <h2 style={{ fontSize: "18px", marginBottom: "12px" }}>
                {section.title} ({section.items.length})
              </h2>

              {section.items.length === 0 ? (
                <p>No {section.title.toLowerCase()}.</p>
              ) : (
                <div style={{ display: "grid", gap: "12px" }}>
                  {section.items.map((invitation) => (
                    <InvitationCard key={invitation._id} invitation={invitation} />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default Invitations;
