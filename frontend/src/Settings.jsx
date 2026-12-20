
import { useState } from "react";
import { Settings as SettingsIcon, Bell, IndianRupee, Users } from "lucide-react";

export default function Settings() {
  const [currency, setCurrency] = useState("INR");
  const [split, setSplit] = useState("Equal");
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="settings-page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">PREFERENCES</div>
          <h1>Settings</h1>
          <p>Manage your Tripmate app preferences.</p>
        </div>
        <SettingsIcon size={28} />
      </div>

      <section className="panel settings-section">
        <h3><IndianRupee size={19} /> Currency</h3>
        <p>Choose the currency used to display expenses.</p>
        <select value={currency} onChange={e => setCurrency(e.target.value)}>
          <option value="INR">Indian Rupee (₹)</option>
        </select>
      </section>

      <section className="panel settings-section">
        <h3><Users size={19} /> Default expense split</h3>
        <p>Choose your preferred expense splitting method.</p>
        <select value={split} onChange={e => setSplit(e.target.value)}>
          <option value="Equal">Split equally</option>
          <option value="Custom">Custom split</option>
        </select>
      </section>

      <section className="panel settings-section">
        <h3><Bell size={19} /> Notifications</h3>
        <p>Enable or disable app notification preferences.</p>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={notifications}
            onChange={e => setNotifications(e.target.checked)}
          />
          Enable notifications
        </label>
      </section>

      <section className="panel settings-section">
        <h3>About Tripmate</h3>
        <p>Travel together. Track expenses. Settle smarter.</p>
        <span className="settings-version">Tripmate · Version 1.0</span>
      </section>
    </div>
  );
}
