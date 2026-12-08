import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { STATUSES } from "../middleware/validate.js";

// Compared against when the username doesn't exist, so response time doesn't reveal it.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function login(req, res) {
  try {
    const username = req.body.username.toLowerCase();
    const result = await pool.query(
      "select id, username, password_hash from admins where username = $1",
      [username]
    );
    const admin = result.rows[0];
    const ok = await bcrypt.compare(req.body.password, admin ? admin.password_hash : DUMMY_HASH);

    if (!admin || !ok) {
      return res.status(401).json({ error: "Incorrect username or password" });
    }

    const token = jwt.sign(
      { sub: admin.id, username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );
    res.json({ token, username: admin.username });
  } catch (err) {
    console.error("Login failed:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}

export async function listEnquiries(req, res) {
  try {
    const where = [];
    const params = [];

    const status = String(req.query.status || "");
    if (STATUSES.includes(status)) {
      params.push(status);
      where.push(`status = $${params.length}`);
    }

    const q = String(req.query.q || "").trim().slice(0, 100);
    if (q) {
      params.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
      const n = params.length;
      where.push(`(parent_name ilike $${n} or phone ilike $${n} or message ilike $${n})`);
    }

    const sql = `
      select id, parent_name, phone, child_age, message, status, notes, created_at
      from enquiries
      ${where.length ? "where " + where.join(" and ") : ""}
      order by created_at desc
      limit 500`;

    const [rows, countRows] = await Promise.all([
      pool.query(sql, params),
      pool.query("select status, count(*)::int as n from enquiries group by status"),
    ]);

    const counts = { new: 0, contacted: 0, enrolled: 0, not_interested: 0 };
    countRows.rows.forEach((r) => (counts[r.status] = r.n));

    res.json({
      enquiries: rows.rows.map((r) => ({
        id: r.id,
        parentName: r.parent_name,
        phone: r.phone,
        childAge: r.child_age,
        message: r.message,
        status: r.status,
        notes: r.notes,
        createdAt: r.created_at,
      })),
      counts,
    });
  } catch (err) {
    console.error("List enquiries failed:", err.message);
    res.status(500).json({ error: "Could not load enquiries." });
  }
}

export async function updateEnquiry(req, res) {
  try {
    const { status, notes } = req.body;
    const sets = [];
    const params = [];

    if (status !== undefined) {
      params.push(status);
      sets.push(`status = $${params.length}`);
    }
    if (notes !== undefined) {
      params.push(notes);
      sets.push(`notes = $${params.length}`);
    }
    if (!sets.length) return res.status(400).json({ error: "Nothing to update" });

    sets.push("updated_at = now()");
    params.push(req.params.id);

    const result = await pool.query(
      `update enquiries set ${sets.join(", ")} where id = $${params.length} returning id`,
      params
    );
    if (!result.rowCount) return res.status(404).json({ error: "Enquiry not found" });

    res.json({ ok: true });
  } catch (err) {
    console.error("Update enquiry failed:", err.message);
    res.status(500).json({ error: "Could not save changes." });
  }
}

export async function deleteEnquiry(req, res) {
  try {
    const result = await pool.query("delete from enquiries where id = $1", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Enquiry not found" });
    res.json({ ok: true });
  } catch (err) {
    console.error("Delete enquiry failed:", err.message);
    res.status(500).json({ error: "Could not delete the enquiry." });
  }
}

// Quote a CSV cell. `guard` stops spreadsheet formulas typed into free-text fields.
function cell(value, guard = true) {
  let s = value == null ? "" : String(value);
  if (guard && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function exportEnquiries(req, res) {
  try {
    const result = await pool.query(
      `select created_at, parent_name, phone, child_age, message, status, notes
       from enquiries order by created_at desc`
    );

    const header = ["Received", "Parent name", "Phone", "Child age", "Message", "Status", "Notes"];
    const lines = [
      header.join(","),
      ...result.rows.map((r) =>
        [
          cell(r.created_at.toISOString(), false),
          cell(r.parent_name),
          cell(r.phone, false),
          cell(r.child_age),
          cell(r.message),
          cell(r.status, false),
          cell(r.notes),
        ].join(",")
      ),
    ];

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="enquiries-${date}.csv"`);
    res.send("\uFEFF" + lines.join("\r\n")); // BOM so Excel reads it correctly
  } catch (err) {
    console.error("Export failed:", err.message);
    res.status(500).json({ error: "Could not export enquiries." });
  }
}