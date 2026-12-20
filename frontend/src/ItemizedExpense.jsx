
import { useEffect, useState } from "react";

function convertToPaise(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [rupees, paise = ""] = value.split(".");
  return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
}

function formatRupees(paise) {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });
}

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem("token")}`
  };
}

export default function ItemizedExpense() {
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [friends, setFriends] = useState([]);
  const [title, setTitle] = useState("Restaurant Dinner");
  const [payer, setPayer] = useState("");
  const [items, setItems] = useState([
    { name: "Thukpa", amount: "600", gstRate: "5", assignedTo: [] }
  ]);
  const [expenses, setExpenses] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadTrips() {
      try {
        const response = await fetch("https://travelbuddy-tripmate.onrender.com/api/trips", {
          headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) throw new Error("Could not load trips.");

        setTrips(data);

        if (data.length) {
          setSelectedTrip(data[0]._id);
        }
      } catch {
        setMessage("Could not load trips.");
      }
    }

    loadTrips();
  }, []);

  useEffect(() => {
    const trip = trips.find(item => item._id === selectedTrip);

    if (trip) {
      setFriends(trip.friends);
      setPayer(trip.friends[0] || "");
      setItems(current =>
        current.map(item => ({
          ...item,
          assignedTo: item.assignedTo.length
            ? item.assignedTo.filter(friend => trip.friends.includes(friend))
            : trip.friends
        }))
      );
    } else {
      setFriends([]);
    }
  }, [selectedTrip, trips]);

  async function loadExpenses() {
    if (!selectedTrip) {
      setExpenses([]);
      return;
    }

    try {
      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/trips/${selectedTrip}/expenses`,
        {
          headers: getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error("Could not load expense history.");

      setExpenses(data.filter(expense => expense.splitType === "itemized"));
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, [selectedTrip]);

  function updateItem(index, field, value) {
    setItems(current =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addItem() {
    setItems(current => [
      ...current,
      { name: "", amount: "", gstRate: "0", assignedTo: friends }
    ]);
  }

  function removeItem(index) {
    setItems(current => current.filter((_, i) => i !== index));
  }

  function toggleFriend(index, friend) {
    setItems(current =>
      current.map((item, i) => {
        if (i !== index) return item;

        const assignedTo = item.assignedTo.includes(friend)
          ? item.assignedTo.filter(name => name !== friend)
          : [...item.assignedTo, friend];

        return { ...item, assignedTo };
      })
    );
  }

  const estimatedTotal = items.reduce((total, item) => {
    const base = convertToPaise(item.amount || "");
    if (base === null) return total;

    const tax = Math.round(base * Number(item.gstRate || 0) / 100);
    return total + base + tax;
  }, 0);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!selectedTrip || !title.trim() || !payer) {
      setMessage("Please select a trip, title and payer.");
      return;
    }

    const preparedItems = items.map(item => ({
      name: item.name.trim(),
      baseAmountPaise: convertToPaise(item.amount),
      gstRate: Number(item.gstRate),
      assignedTo: item.assignedTo
    }));

    if (preparedItems.some(item =>
      !item.name ||
      item.baseAmountPaise === null ||
      item.baseAmountPaise <= 0 ||
      !Number.isFinite(item.gstRate) ||
      item.gstRate < 0 ||
      item.gstRate > 100 ||
      item.assignedTo.length === 0
    )) {
      setMessage("Check each item, amount, GST rate and assigned friends.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `https://travelbuddy-tripmate.onrender.com/api/trips/${selectedTrip}/itemized-expenses`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
          },
          body: JSON.stringify({ title, payer, items: preparedItems })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save bill.");
      }

      setMessage("Restaurant bill saved successfully!");

      setItems([
        { name: "", amount: "", gstRate: "0", assignedTo: friends }
      ]);

      await loadExpenses();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="itemized-page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">SMART BILL SPLITTING</div>
          <h1>Restaurant bill ✦</h1>
          <p>Add items, apply GST and assign them to friends.</p>
        </div>
      </div>

      <form className="panel itemized-form" onSubmit={handleSubmit}>
        <label>Trip</label>
        <select
          value={selectedTrip}
          onChange={e => setSelectedTrip(e.target.value)}
        >
          <option value="">Select trip</option>
          {trips.map(trip => (
            <option key={trip._id} value={trip._id}>
              {trip.tripName} — {trip.destination}
            </option>
          ))}
        </select>

        <label>Bill title</label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />

        <label>Who paid the bill?</label>
        <select
          value={payer}
          onChange={e => setPayer(e.target.value)}
          required
        >
          {friends.map(friend => (
            <option key={friend} value={friend}>{friend}</option>
          ))}
        </select>

        <h3>Bill items</h3>

        {items.map((item, index) => (
          <div className="itemized-item" key={index}>
            <div className="item-fields">
              <div>
                <label>Item name</label>
                <input
                  value={item.name}
                  onChange={e => updateItem(index, "name", e.target.value)}
                  placeholder="e.g. Thukpa"
                  required
                />
              </div>

              <div>
                <label>Base amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={item.amount}
                  onChange={e => updateItem(index, "amount", e.target.value)}
                  placeholder="600"
                  required
                />
              </div>

              <div>
                <label>GST (%)</label>
                <select
                  value={item.gstRate}
                  onChange={e => updateItem(index, "gstRate", e.target.value)}
                >
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </div>
            </div>

            <label>Assign this item to:</label>

            <div className="friend-checkboxes">
              {friends.map(friend => (
                <label key={friend}>
                  <input
                    type="checkbox"
                    checked={item.assignedTo.includes(friend)}
                    onChange={() => toggleFriend(index, friend)}
                  />
                  {friend}
                </label>
              ))}
            </div>

            <button
              type="button"
              className="remove-item"
              onClick={() => removeItem(index)}
            >
              Remove item
            </button>
          </div>
        ))}

        <button
          type="button"
          className="secondary-button"
          onClick={addItem}
        >
          + Add another item
        </button>

        <div className="itemized-total">
          <span>Estimated bill total (including GST)</span>
          <strong>{formatRupees(estimatedTotal)}</strong>
        </div>

        {message && <p>{message}</p>}

        <button
          type="submit"
          className="primary-button"
          disabled={loading || !friends.length}
        >
          {loading ? "Saving..." : "Save restaurant bill"}
        </button>
      </form>

      <section className="panel saved-bills">
        <div className="welcome-row">
          <div>
            <div className="eyebrow">SAVED RECORDS</div>
            <h2>Saved Restaurant Bills</h2>
            <p>Previously saved itemized bills for this trip.</p>
          </div>
          <strong>{expenses.length} bills</strong>
        </div>

        {!selectedTrip ? (
          <p>Select a trip to view saved bills.</p>
        ) : expenses.length === 0 ? (
          <p>No saved restaurant bills for this trip yet.</p>
        ) : (
          expenses.map(expense => (
            <div className="saved-bill-card" key={expense._id}>
              <div className="saved-bill-header">
                <div>
                  <h3>{expense.title}</h3>
                  <p>Food · Paid by {expense.payer}</p>
                </div>
                <strong>{formatRupees(expense.amountPaise)}</strong>
              </div>

              <div className="saved-bill-items">
                <h4>Item breakdown</h4>

                {expense.items.map(item => (
                  <div className="saved-bill-item" key={item._id || item.name}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        Base: {formatRupees(item.baseAmountPaise)} · GST: {item.gstRate}%
                      </p>
                      <p>
                        Assigned to: {item.assignedTo.join(", ")}
                      </p>
                    </div>
                    <div>
                      <strong>{formatRupees(item.totalPaise)}</strong>
                      <p>Tax: {formatRupees(item.taxPaise)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="saved-bill-shares">
                <h4>Friend-wise shares</h4>

                {expense.splits.map(split => (
                  <div className="saved-share-row" key={split._id || split.friendName}>
                    <span>{split.friendName}</span>
                    <strong>{formatRupees(split.sharePaise)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
