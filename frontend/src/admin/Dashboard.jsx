import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./AuthContext.jsx";

const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["enrolled", "Enrolled"],
  ["not_interested", "Not interested"],
];

const formatDate = (d) =>
  new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function EnquiryCard({ item, onUpdate, onDelete }) {
  const [notes, setNotes] = useState(item.notes);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [msg, setMsg] = useState("");

  const run = async (fn, okText) => {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      if (okText) setMsg(okText);
    } catch (err) {
      setMsg(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`adm-card status-${item.status}`}>
      <header className="adm-card-head">
        <div>
          <h3>{item.parentName}</h3>
          <p className="adm-muted">{formatDate(item.createdAt)}</p>
        </div>
        <select
          className="form-select adm-status"
          value={item.status}
          disabled={busy}
          onChange={(e) => run(() => onUpdate(item.id, { status: e.target.value }))}
          aria-label="Status"
        >
          {STATUSES.map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </select>
      </header>

      <p className="mb-1">
        <strong>Phone:</strong> <a href={`tel:${item.phone}`}>{item.phone}</a>
      </p>
      <p className="mb-1"><strong>Child's age:</strong> {item.childAge}</p>
      {item.message && <p className="adm-message">{item.message}</p>}

      <label className="adm-label" htmlFor={`notes-${item.id}`}>Notes</label>
      <textarea
        id={`notes-${item.id}`}
        className="form-control"
        rows="2"
        maxLength={2000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="e.g. Called on Monday, visiting on Saturday"
      />

      <div className="adm-actions">
        <button
          className="btn-sage adm-small"
          disabled={busy || notes === item.notes}
          onClick={() => run(() => onUpdate(item.id, { notes }), "Saved")}
        >
          Save notes
        </button>

        {confirming ? (
          <span className="adm-confirm">
            Delete this enquiry?
            <button className="adm-danger adm-small" disabled={busy}
              onClick={() => run(() => onDelete(item.id))}>Yes, delete</button>
            <button className="btn-outline-sage adm-small" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </span>
        ) : (
          <button className="adm-link-danger" onClick={() => setConfirming(true)}>Delete</button>
        )}
        {msg && <span className="adm-msg">{msg}</span>}
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { api, logout, username } = useAuth();
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ new: 0, contacted: 0, enrolled: 0, not_interested: 0 });
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/api/admin/enquiries", {
        params: { status: status || undefined, q: query || undefined },
      });
      setItems(res.data.enquiries);
      setCounts(res.data.counts);
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(err.response?.data?.error || "Could not load enquiries. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [api, status, query]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (id, patch) => {
    await api.patch(`/api/admin/enquiries/${id}`, patch);
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    if (patch.status) load();
  };

  const remove = async (id) => {
    await api.delete(`/api/admin/enquiries/${id}`);
    setItems((list) => list.filter((i) => i.id !== id));
    load();
  };

  const exportCsv = async () => {
    try {
      const res = await api.get("/api/admin/enquiries/export", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not export. Please try again.");
    }
  };

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="adm-page">
      <header className="adm-top">
        <div>
          <h1>Enquiries</h1>
          <p className="adm-muted">Signed in as {username}</p>
        </div>
        <button className="btn-outline-sage adm-small" onClick={logout}>Log out</button>
      </header>

      <div className="adm-stats">
        <div className="adm-stat adm-stat-new"><strong>{counts.new}</strong><span>New</span></div>
        <div className="adm-stat"><strong>{counts.contacted}</strong><span>Contacted</span></div>
        <div className="adm-stat"><strong>{counts.enrolled}</strong><span>Enrolled</span></div>
        <div className="adm-stat"><strong>{total}</strong><span>Total</span></div>
      </div>

      <div className="adm-toolbar">
        <input
          className="form-control"
          type="search"
          placeholder="Search name, phone or message"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </select>
        <button className="btn-sage adm-small" onClick={exportCsv}>Export CSV</button>
      </div>

      {error && <p className="text-danger">{error}</p>}
      {loading && <p className="adm-muted">Loading enquiries...</p>}
      {!loading && !error && items.length === 0 && (
        <p className="adm-muted">No enquiries found.</p>
      )}

      <div className="adm-list">
        {items.map((item) => (
          <EnquiryCard key={item.id} item={item} onUpdate={update} onDelete={remove} />
        ))}
      </div>
    </div>
  );
}