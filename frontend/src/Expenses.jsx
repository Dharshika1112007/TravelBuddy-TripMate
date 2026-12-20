
import { useEffect, useState } from "react";
import {
  Receipt, Plus, Users, Wallet, CalendarDays, RefreshCw
} from "lucide-react";

function Expenses() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Food");
  const [payer, setPayer] = useState("");
  const [amount, setAmount] = useState("");
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
  });

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    const trip = trips.find((item) => item._id === selectedTrip);

    if (trip) {
      setPayer(trip.friends[0] || "");
      setParticipants(trip.friends);
      fetchExpenses(selectedTrip);
    } else {
      setExpenses([]);
      setPayer("");
      setParticipants([]);
    }
  }, [selectedTrip, trips]);

  const fetchTrips = async () => {
    try {
      const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/trips", {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error("Could not load trips.");
      }

      const data = await response.json();
      setTrips(data);

      if (data.length > 0) {
        setSelectedTrip((current) =>
          data.some((trip) => trip._id === current)
            ? current
            : data[0]._id
        );
      }
    } catch (err) {
      setError("Unable to load trips. Check your login and backend.");
    }
  };

  const fetchExpenses = async (tripId) => {
    try {
      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/trips/${tripId}/expenses`,
        {
          headers: getAuthHeaders()
        }
      );

      if (!response.ok) {
        throw new Error("Could not load expenses.");
      }

      const data = await response.json();
      setExpenses(data);
    } catch (err) {
      setError("Unable to load expense history.");
    }
  };

  const toggleParticipant = (friend) => {
    setParticipants((current) =>
      current.includes(friend)
        ? current.filter((name) => name !== friend)
        : [...current, friend]
    );
  };

  const convertToPaise = (value) => {
    if (!/^\d+(\.\d{1,2})?$/.test(value)) {
      return null;
    }

    const [rupees, paise = ""] = value.split(".");
    const total = Number(rupees) * 100 + Number(paise.padEnd(2, "0"));

    return Number.isSafeInteger(total) ? total : null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const amountPaise = convertToPaise(amount);

    if (!selectedTrip) {
      setError("Please select a trip.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter an expense name.");
      return;
    }

    if (amountPaise === null || amountPaise <= 0) {
      setError("Enter a valid amount with up to two decimal places.");
      return;
    }

    if (!payer) {
      setError("Please select who paid.");
      return;
    }

    if (participants.length === 0) {
      setError("Select at least one participant.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/trips/${selectedTrip}/expenses`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
          },
          body: JSON.stringify({
            title: title.trim(),
            category,
            payer,
            amountPaise,
            participants
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save expense.");
      }

      setSuccess("Expense saved successfully!");
      setTitle("");
      setAmount("");
      await fetchExpenses(selectedTrip);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedTripData = trips.find(
    (trip) => trip._id === selectedTrip
  );

  return (
    <div className="expenses-page">
      <div className="expenses-header">
        <div>
          <h1>Expenses</h1>
          <p>Track every bill and keep your trip spending organized.</p>
        </div>
      </div>

      {trips.length > 0 && (
        <div className="expense-trip-selector">
          <label>Select trip</label>
          <select
            value={selectedTrip}
            onChange={(e) => setSelectedTrip(e.target.value)}
          >
            {trips.map((trip) => (
              <option key={trip._id} value={trip._id}>
                {trip.tripName} — {trip.destination}
              </option>
            ))}
          </select>
        </div>
      )}

      {trips.length === 0 ? (
        <div className="expense-empty">
          <Receipt size={35} />
          <h3>No trips available</h3>
          <p>Create a trip before adding expenses.</p>
        </div>
      ) : (
        <div className="expenses-content">
          <form className="expense-form panel" onSubmit={handleSubmit}>
            <div className="expense-form-heading">
              <div className="expense-heading-icon">
                <Plus size={21} />
              </div>
              <div>
                <h3>Add an expense</h3>
                <p>Enter the bill details below.</p>
              </div>
            </div>

            <div className="expense-field">
              <label>Expense name</label>
              <input
                type="text"
                placeholder="e.g. Restaurant dinner"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="expense-field">
              <label>Amount (₹)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="expense-field">
              <label>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Food">Food</option>
                <option value="Transport">Transport</option>
                <option value="Stay">Stay</option>
                <option value="Shopping">Shopping</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="expense-field">
              <label>Who paid?</label>
              <select
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
              >
                {selectedTripData?.friends.map((friend) => (
                  <option key={friend} value={friend}>
                    {friend}
                  </option>
                ))}
              </select>
            </div>

            <div className="expense-field">
              <label>Who shares this expense?</label>
              <p className="expense-helper">
                Select all friends who should share the bill.
              </p>

              <div className="participant-options">
                {selectedTripData?.friends.map((friend) => (
                  <label className="participant-option" key={friend}>
                    <input
                      type="checkbox"
                      checked={participants.includes(friend)}
                      onChange={() => toggleParticipant(friend)}
                    />
                    <span>{friend}</span>
                  </label>
                ))}
              </div>
            </div>

            {error && <p className="expense-error">{error}</p>}
            {success && <p className="expense-success">{success}</p>}

            <button
              type="submit"
              className="primary-button expense-submit"
              disabled={loading}
            >
              <Plus size={18} />
              {loading ? "Saving..." : "Save expense"}
            </button>
          </form>

          <div className="expense-history panel">
            <div className="expense-history-heading">
              <div>
                <h3>Expense history</h3>
                <p>Saved expenses for this trip.</p>
              </div>
              <button
                className="expense-refresh"
                type="button"
                onClick={() => fetchExpenses(selectedTrip)}
              >
                <RefreshCw size={17} />
              </button>
            </div>

            {expenses.length === 0 ? (
              <div className="expense-empty">
                <Receipt size={30} />
                <p>No expenses added yet.</p>
              </div>
            ) : (
              <div className="saved-expense-list">
                {expenses.map((expense) => (
                  <div className="saved-expense" key={expense._id}>
                    <div className="saved-expense-icon">
                      <Wallet size={19} />
                    </div>

                    <div className="saved-expense-info">
                      <strong>{expense.title}</strong>
                      <span>
                        {expense.category} · Paid by {expense.payer}
                      </span>
                      <span>
                        <Users size={13} />{" "}
                        {expense.participants.join(", ")}
                      </span>
                      <span>
                        <CalendarDays size={13} />{" "}
                        {new Date(expense.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>

                    <strong className="saved-expense-amount">
                      ₹{(expense.amountPaise / 100).toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;
