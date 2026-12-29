import { useMemo, useState } from "react";
import { Download, Edit2, Eye, Plus, Trash2 } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  createParticipantAdmin,
  deleteParticipantAdmin,
  listEditionsAdmin,
  listParticipantsAdmin,
  updateParticipantAdmin,
} from "../../services/adminApi";

const PAGE_SIZE = 25;

const EMPTY_FORM = {
  edition_year: 2027,
  name: "",
  email: "",
  position: "student",
  institute: "",
  domain: "",
  source: "admin",
  comments: "",
};

export default function AdminParticipantsPage() {
  const [editionFilter, setEditionFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [participants, editions] = await Promise.all([
      listParticipantsAdmin(editionFilter),
      listEditionsAdmin(),
    ]);
    return { participants, editions };
  }, [editionFilter]);

  const participants = data?.participants || [];
  const editions = data?.editions || [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (positionFilter !== "all") {
        const pos = (p.position || "").toLowerCase();
        if (positionFilter === "other") {
          if (pos === "student" || pos === "faculty" || pos === "postdoc") return false;
        } else if (pos !== positionFilter) {
          return false;
        }
      }
      if (q) {
        const hay = `${p.name || ""} ${p.email || ""} ${p.institute || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [participants, positionFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const openCreate = () => {
    const curYear = editions.find((e) => e.is_current)?.edition_year || 2027;
    setEditing(null);
    setForm({ ...EMPTY_FORM, edition_year: curYear });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      edition_year: p.edition_year,
      name: p.name || "",
      email: p.email || "",
      position: p.position || "",
      institute: p.institute || "",
      domain: p.domain || "",
      source: p.source || "",
      comments: p.comments || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateParticipantAdmin(editing.id, form);
        setToast({ type: "success", message: `Participant "${form.name}" updated.` });
      } else {
        await createParticipantAdmin(form);
        setToast({ type: "success", message: `Participant "${form.name}" added.` });
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteParticipantAdmin(deleteTarget.id);
      setToast({ type: "success", message: `Participant "${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = ["Edition", "Registered At", "Name", "Email", "Position", "Institute", "Source", "Comments"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...filtered.map((p) =>
        [
          p.edition_year,
          p.registered_at || p.created_at,
          p.name,
          p.email,
          p.position,
          p.institute,
          p.source,
          p.comments,
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `participants-${editionFilter}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Participant Management">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3>Participants ({filtered.length})</h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="admin-btn admin-btn-outline" onClick={exportCsv}>
              <Download size={16} /> Export CSV
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Participant
            </button>
          </div>
        </div>

        <div className="admin-toolbar">
          <input
            type="text"
            className="admin-input"
            placeholder="Search name, email, or institute..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ minWidth: 240 }}
          />
          <select
            className="admin-select"
            value={editionFilter}
            onChange={(e) => {
              setEditionFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Editions</option>
            {editions.map((ed) => (
              <option key={ed.edition_year} value={ed.edition_year}>
                {ed.edition_year}
              </option>
            ))}
          </select>
          <select
            className="admin-select"
            value={positionFilter}
            onChange={(e) => {
              setPositionFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Positions</option>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="postdoc">Postdoc</option>
            <option value="other">Other</option>
          </select>
        </div>

        {loading && <p>Loading participants...</p>}
        {error && <p style={{ color: "#b71c1c" }}>{error}</p>}

        {!loading && !error && (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Position</th>
                    <th>Institute</th>
                    <th>Edition</th>
                    <th>Registered</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.email || "—"}</td>
                      <td>{p.position || "—"}</td>
                      <td>{p.institute || "—"}</td>
                      <td>{p.edition_year}</td>
                      <td>{p.registered_at || new Date(p.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="admin-actions-cell">
                          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setViewTarget(p)}>
                            <Eye size={14} />
                          </button>
                          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => openEdit(p)}>
                            <Edit2 size={14} />
                          </button>
                          <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeleteTarget(p)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", color: "#555" }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline admin-btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline admin-btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>{editing ? "Edit Participant" : "Add Participant"}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Edition *</label>
                  <select
                    className="admin-select"
                    value={form.edition_year}
                    onChange={(e) => setForm({ ...form, edition_year: Number(e.target.value) })}
                  >
                    {editions.map((ed) => (
                      <option key={ed.edition_year} value={ed.edition_year}>
                        {ed.edition_year}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field">
                  <label>Name *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Email</label>
                  <input
                    type="email"
                    className="admin-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Position</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Institute</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.institute}
                    onChange={(e) => setForm({ ...form, institute: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Source</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Comments</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    value={form.comments}
                    onChange={(e) => setForm({ ...form, comments: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.25rem" }}>
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Participant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: 500 }}>
            <div className="admin-modal-header">
              <h3>Participant Details</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setViewTarget(null)}>
                Close
              </button>
            </div>
            <p><strong>Name:</strong> {viewTarget.name}</p>
            <p><strong>Email:</strong> {viewTarget.email || "—"}</p>
            <p><strong>Position:</strong> {viewTarget.position || "—"}</p>
            <p><strong>Institute:</strong> {viewTarget.institute || "—"}</p>
            <p><strong>Edition:</strong> {viewTarget.edition_year}</p>
            <p><strong>Registered At:</strong> {viewTarget.registered_at || viewTarget.created_at}</p>
            <p><strong>Source:</strong> {viewTarget.source || "—"}</p>
            <p><strong>Comments:</strong> {viewTarget.comments || "—"}</p>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Participant"
        message={`Delete registration record for "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
