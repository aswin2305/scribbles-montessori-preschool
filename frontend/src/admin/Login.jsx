import { useState } from "react";
import { useAuth } from "./AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(form.username.trim(), form.password);
    } catch (err) {
      setError(err.response?.data?.error || "Could not log in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-wrap">
      <form className="adm-login" onSubmit={submit}>
        <img src="/images/logo.png" alt="" className="adm-logo"
          onError={(e) => (e.currentTarget.style.display = "none")} />
        <h1>Admin login</h1>
        <p className="adm-muted">Scribbles Montessori Pre School</p>

        <label htmlFor="username">Username</label>
        <input id="username" name="username" className="form-control" autoComplete="username"
          required value={form.username} onChange={update} />

        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="form-control"
          autoComplete="current-password" required value={form.password} onChange={update} />

        {error && <p className="text-danger mt-3 mb-0">{error}</p>}
        <button type="submit" className="btn-sage w-100 mt-3" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
    </div>
  );
}