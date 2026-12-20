
import { useState } from "react";
import { Plus, Trash2, Users, MapPin } from "lucide-react";
import "./CreateTrip.css";

function CreateTrip() {
  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [friendName, setFriendName] = useState("");
  const [friends, setFriends] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function addFriend() {
    const name = friendName.trim();

    if (!name) {
      setError("Enter a friend's name.");
      return;
    }

    if (friends.some(friend => friend.toLowerCase() === name.toLowerCase())) {
      setError("This friend has already been added.");
      return;
    }

    setFriends([...friends, name]);
    setFriendName("");
    setError("");
  }

  function removeFriend(index) {
    setFriends(friends.filter((_, i) => i !== index));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!tripName.trim() || !destination.trim()) {
      setError("Enter the trip name and destination.");
      return;
    }

    if (friends.length < 2) {
      setError("Add at least two friends to create a trip.");
      return;
    }

    if (startDate && endDate && endDate < startDate) {
      setError("End date cannot be before the start date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          tripName: tripName.trim(),
          destination: destination.trim(),
          startDate,
          endDate,
          friends
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create trip.");
      }

      alert("Trip created and saved successfully!");

      setTripName("");
      setDestination("");
      setStartDate("");
      setEndDate("");
      setFriendName("");
      setFriends([]);
    } catch (error) {
      setError(error.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="create-trip-page">
      <div className="create-trip-heading">
        <div>
          <p className="create-trip-eyebrow">TRIP MANAGEMENT</p>
          <h1>Create a new trip</h1>
          <p>Plan your journey and add everyone joining you.</p>
        </div>

        <div className="create-trip-icon">
          <MapPin size={25} />
        </div>
      </div>

      <form className="create-trip-form" onSubmit={handleSubmit}>
        <section className="trip-form-section">
          <div className="trip-section-heading">
            <MapPin size={19} />
            <div>
              <h2>Trip details</h2>
              <p>Give your trip a name and destination.</p>
            </div>
          </div>

          <div className="trip-form-grid">
            <label>
              Trip name
              <input
                value={tripName}
                onChange={event => setTripName(event.target.value)}
                placeholder="e.g. Arunachal Adventure"
                required
              />
            </label>

            <label>
              Destination
              <input
                value={destination}
                onChange={event => setDestination(event.target.value)}
                placeholder="e.g. Arunachal Pradesh"
                required
              />
            </label>

            <label>
              Start date
              <input
                type="date"
                value={startDate}
                onChange={event => setStartDate(event.target.value)}
              />
            </label>

            <label>
              End date
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={event => setEndDate(event.target.value)}
              />
            </label>
          </div>
        </section>

        <section className="trip-form-section">
          <div className="trip-section-heading">
            <Users size={19} />
            <div>
              <h2>Who's joining?</h2>
              <p>Add all friends participating in this trip.</p>
            </div>
          </div>

          <div className="friend-input-row">
            <input
              value={friendName}
              onChange={event => setFriendName(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addFriend();
                }
              }}
              placeholder="Enter friend's name"
            />

            <button type="button" onClick={addFriend}>
              <Plus size={18} />
              Add friend
            </button>
          </div>

          <div className="friend-list">
            {friends.length === 0 ? (
              <p className="empty-friends">
                No friends added yet. Add your first friend above.
              </p>
            ) : (
              friends.map((friend, index) => (
                <div className="friend-item" key={`${friend}-${index}`}>
                  <div className="friend-avatar">
                    {friend.charAt(0).toUpperCase()}
                  </div>

                  <span>{friend}</span>

                  <button
                    type="button"
                    onClick={() => removeFriend(index)}
                    aria-label={`Remove ${friend}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))
            )}
          </div>

          <p className="friend-count">
            {friends.length} {friends.length === 1 ? "friend" : "friends"} added
          </p>
        </section>

        {error && <p className="trip-form-error">{error}</p>}

        <button
          className="create-trip-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "Creating trip..." : "Create trip"}
          {!loading && <Plus size={18} />}
        </button>
      </form>
    </div>
  );
}

export default CreateTrip;
