
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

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

function convertToPaise(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [rupees, paise = ""] = value.split(".");
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

export default function SettleUp() {
  const [trips, setTrips] = useState([]);
  const [tripId, setTripId] = useState("");
  const [balances, setBalances] = useState(null);
  const [history, setHistory] = useState([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [payeeUpi, setPayeeUpi] = useState("");

  const selectedPayment = balances?.settlements?.find(
    payment => payment.from === from && payment.to === to
  );

  const upiLink = selectedPayment && payeeUpi.trim()
    ? `upi://pay?${new URLSearchParams({
        pa: payeeUpi.trim(),
        pn: to,
        am: (selectedPayment.amountPaise / 100).toFixed(2),
        cu: "INR",
        tn: "Arunachal Trip Settlement"
      }).toString()}`
    : "";

  useEffect(() => {
    async function fetchTrips() {
      try {
        const response = await fetch(`${API}/api/trips`, {
          headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load trips.");
        }

        setTrips(data);
        if (data.length > 0) setTripId(data[0]._id);
      } catch (error) {
        setMessage(error.message);
      }
    }

    fetchTrips();
  }, []);

  useEffect(() => {
    if (tripId) {
      loadSettlementData();
    } else {
      setBalances(null);
      setHistory([]);
    }
  }, [tripId]);

  async function loadSettlementData() {
    try {
      const headers = getAuthHeaders();

      const [balanceRes, historyRes] = await Promise.all([
        fetch(`${API}/api/trips/${tripId}/balances`, { headers }),
        fetch(`${API}/api/trips/${tripId}/settlements`, { headers })
      ]);

      const balanceData = await balanceRes.json();
      const historyData = await historyRes.json();

      if (!balanceRes.ok) {
        throw new Error(balanceData.message || "Unable to load balances.");
      }

      if (!historyRes.ok) {
        throw new Error(historyData.message || "Unable to load repayment history.");
      }

      setBalances(balanceData);
      setHistory(
        Array.isArray(historyData)
          ? historyData
          : historyData.settlements || []
      );

      if (balanceData.settlements?.length > 0) {
        setFrom(balanceData.settlements[0].from);
        setTo(balanceData.settlements[0].to);
      } else {
        setFrom("");
        setTo("");
      }
    } catch (error) {
      setMessage(error.message || "Unable to load settlement details.");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const amountPaise = convertToPaise(amount);

    if (!amountPaise) {
      setMessage("Enter a valid amount.");
      return;
    }

    if (!tripId || !from || !to || from === to) {
      setMessage("Select a valid payer and receiver.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API}/api/trips/${tripId}/settlements`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders()
          },
          body: JSON.stringify({ from, to, amountPaise })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to record payment.");
      }

      setMessage("Repayment recorded successfully!");
      setAmount("");
      await loadSettlementData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="settle-page">
      <div className="page-heading">
        <div>
          <h1>Settle Up</h1>
          <p>Record repayments and track outstanding balances.</p>
        </div>
      </div>

      <div className="settle-trip-selector">
        <label>Select Trip</label>
        <select value={tripId} onChange={e => setTripId(e.target.value)}>
          {trips.map(trip => (
            <option key={trip._id} value={trip._id}>
              {trip.tripName} - {trip.destination}
            </option>
          ))}
        </select>
      </div>

      {balances && (
        <>
          <div className="settle-summary">
            <div>
              <span>Total Trip Expenditure</span>
              <h2>{formatRupees(balances.totalSpentPaise)}</h2>
            </div>
            <div>
              <span>Outstanding Transfers</span>
              <h2>{balances.settlements?.length || 0}</h2>
            </div>
          </div>

          <section className="settle-section">
            <h2>Pending Payments</h2>

            {balances.settlements?.length ? (
              balances.settlements.map((payment, index) => (
                <div className="settle-payment" key={index}>
                  <div>
                    <strong>{payment.from}</strong>
                    <span> pays </span>
                    <strong>{payment.to}</strong>
                  </div>
                  <h3>{formatRupees(payment.amountPaise)}</h3>
                </div>
              ))
            ) : (
              <p>All balances are settled. Great job!</p>
            )}
          </section>

          <section className="settle-section">
            <h2>UPI Payment</h2>
            <p>Generate a payment link or scan the QR code.</p>

            <label>Receiver's UPI ID</label>
            <input
              type="text"
              value={payeeUpi}
              onChange={e => setPayeeUpi(e.target.value)}
              placeholder="example@okaxis"
            />

            {upiLink && (
              <div className="upi-payment-box">
                <QRCodeSVG
                  value={String(upiLink)}
                  size={190}
                  level="M"
                  includeMargin={true}
                />
                <h3>{formatRupees(selectedPayment.amountPaise)}</h3>
                <p>Pay {to}</p>
                <a href={upiLink} className="upi-pay-button">
                  Pay using UPI
                </a>
              </div>
            )}
          </section>

          <section className="settle-section">
            <h2>Record a Repayment</h2>

            {balances.settlements?.length ? (
              <form className="settle-form" onSubmit={handleSubmit}>
                <label>Paid By</label>
                <select value={from} onChange={e => setFrom(e.target.value)}>
                  {[...new Set(balances.settlements.map(p => p.from))].map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>

                <label>Paid To</label>
                <select value={to} onChange={e => setTo(e.target.value)}>
                  {[...new Set(balances.settlements.map(p => p.to))].map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>

                <label>Amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="Enter repayment amount"
                  required
                />

                <button type="submit" disabled={loading}>
                  {loading ? "Recording..." : "Record Payment"}
                </button>
              </form>
            ) : (
              <p>No pending payments to record.</p>
            )}

            {message && <p className="settle-message">{message}</p>}
          </section>

          <section className="settle-section">
            <h2>Repayment History</h2>

            {history.length ? (
              history.map(payment => (
                <div className="settle-payment" key={payment._id}>
                  <div>
                    <strong>{payment.from}</strong>
                    <span> paid </span>
                    <strong>{payment.to}</strong>
                    <p>{new Date(payment.paidAt).toLocaleString("en-IN")}</p>
                  </div>
                  <h3>{formatRupees(payment.amountPaise)}</h3>
                </div>
              ))
            ) : (
              <p>No repayments recorded yet.</p>
            )}
          </section>
        </>
      )}

      {message && !balances && (
        <p className="settle-message">{message}</p>
      )}
    </div>
  );
}
