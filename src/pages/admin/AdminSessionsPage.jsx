import { useEffect, useMemo, useState } from "react";
import { Edit2, Eye, Plus, Trash2 } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  createSessionAdmin,
  deleteSessionAdmin,
  listEditionsAdmin,
  listSessionsAdmin,
  updateSessionAdmin,
} from "../../services/adminApi";

const EMPTY_FORM = {
  edition_year: 2027,
  day_number: 1,
  day_label: "Day-1: April 14, 2027",
  session_name: "",
  time_range: "",
  chair_name: "",
  chair_url: "",
  is_published: true,
};

export default function AdminSessionsPage() {
  const { data: editions = [] } = useAsyncData(() => listEditionsAdmin(), []);
  const [selectedEdition, setSelectedEdition] = useState("");

  useEffect(() => {
    if (!selectedEdition && editions?.length) {
      const current = editions.find((e) => e.is_current) || editions[0];
      setSelectedEdition(String(current.edition_year));
    }
  }, [editions, selectedEdition]);

  const { data: sessions = [], loading, error, reload } = useAsyncData(
    () => (selectedEdition ? listSessionsAdmin(selectedEdition) : Promise.resolve([])),
    [selectedEdition]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const byDay = useMemo(() => {
    const day1 = (sessions || []).filter((s) => s.day_number === 1);
    const day2 = (sessions || []).filter((s) => s.day_number === 2);
    const other = (sessions || []).filter((s) => s.day_number !== 1 && s.day_number !== 2);
    return { day1, day2, other };
  }, [sessions]);

  const openCreate = (day = 1) => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      edition_year: Number(selectedEdition) || 2027,
      day_number: day,
      day_label: `Day-${day}: April ${day === 1 ? "14" : "15"}, ${selectedEdition || 2027}`,
    });
    setModalOpen(true);
  };

  const openEdit = (sess) => {
    setEditing(sess);
    setForm({
      edition_year: sess.edition_year,
      day_number: sess.day_number,
      day_label: sess.day_label || "",
      session_name: sess.session_name || "",
      time_range: sess.time_range || "",
      chair_name: sess.chair_name || "",
      chair_url: sess.chair_url || "",
      is_published: Boolean(sess.is_published),
    });
    setModalOpen(true);
  };

  const handleSave = async (e, publishOverride = null) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        is_published: publishOverride !== null ? publishOverride : form.is_published,
      };
      if (editing) {
        await updateSessionAdmin(editing.id, payload);
        setToast({ type: "success", message: `Session "${payload.session_name}" updated.` });
      } else {
        await createSessionAdmin(payload);
        setToast({ type: "success", message: `Session "${payload.session_name}" created.` });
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
      await deleteSessionAdmin(deleteTarget.id);
      setToast({ type: "success", message: `Session "${deleteTarget.session_name}" deleted.` });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const renderGroup = (title, items, dayNum) => (
    <div className="admin-card">
      <div className="admin-card-header">
        <h3>{title} ({items.length})</h3>
        <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => openCreate(dayNum)}>
          <Plus size={14} /> Add Day-{dayNum} Session
        </button>
      </div>
      {items.length === 0 ? (
        <p style={{ color: "#666", margin: 0 }}>No sessions in Day-{dayNum} for {selectedEdition}.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Timings</th>
                <th>Chair</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sess) => (
                <tr key={sess.id}>
                  <td><strong>{sess.session_name}</strong></td>
                  <td>{sess.time_range || "—"}</td>
                  <td>{sess.chair_name || "—"}</td>
                  <td>
                    <span className={`admin-badge ${sess.is_published ? "published" : "draft"}`}>
                      {sess.is_published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions-cell">
                      <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => openEdit(sess)}>
                        <Edit2 size={14} /> Edit
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeleteTarget(sess)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <AdminLayout title="Sessions & Schedule Management">
      <div className="admin-card">
        <div className="admin-toolbar" style={{ marginBottom: 0, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <label style={{ fontWeight: "bold" }}>Select Edition:</label>
            <select
              className="admin-select"
              value={selectedEdition}
              onChange={(e) => setSelectedEdition(e.target.value)}
            >
              {editions?.map((ed) => (
                <option key={ed.edition_year} value={ed.edition_year}>
                  {ed.edition_year} — {ed.title}
                </option>
              ))}
            </select>
          </div>
          {selectedEdition && (
            <a
              href={`/editions/${selectedEdition}/schedule`}
              target="_blank"
              rel="noreferrer"
              className="admin-btn admin-btn-outline"
            >
              <Eye size={16} /> Preview {selectedEdition} Schedule
            </a>
          )}
        </div>
      </div>

      {loading && <div className="admin-card">Loading sessions...</div>}
      {error && <div className="admin-card" style={{ color: "#b71c1c" }}>{error}</div>}

      {!loading && !error && (
        <>
          {renderGroup(`Day 1 Sessions (${selectedEdition})`, byDay.day1, 1)}
          {renderGroup(`Day 2 Sessions (${selectedEdition})`, byDay.day2, 2)}
          {byDay.other.length > 0 && renderGroup("Other Days", byDay.other, 3)}
        </>
      )}

      {modalOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>{editing ? "Edit Session" : "Add Session"}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={(e) => handleSave(e, null)}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Edition Year *</label>
                  <input type="number" className="admin-input" disabled value={form.edition_year} />
                </div>
                <div className="admin-field">
                  <label>Day Number *</label>
                  <select
                    className="admin-select"
                    value={form.day_number}
                    onChange={(e) => setForm({ ...form, day_number: Number(e.target.value) })}
                  >
                    <option value={1}>Day 1</option>
                    <option value={2}>Day 2</option>
                    <option value={3}>Day 3</option>
                  </select>
                </div>
                <div className="admin-field full">
                  <label>Day Label / Date Heading</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.day_label}
                    onChange={(e) => setForm({ ...form, day_label: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Session Name *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={form.session_name}
                    onChange={(e) => setForm({ ...form, session_name: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Time Range</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="9:00 AM - 10:10 AM IST (UTC +05:30)"
                    value={form.time_range}
                    onChange={(e) => setForm({ ...form, time_range: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Chair Name</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.chair_name}
                    onChange={(e) => setForm({ ...form, chair_name: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Chair Profile URL</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={form.chair_url}
                    onChange={(e) => setForm({ ...form, chair_url: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.25rem" }}>
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="admin-btn admin-btn-outline" disabled={saving} onClick={(e) => handleSave(e, false)}>
                  Save as Draft
                </button>
                <button type="button" className="admin-btn admin-btn-secondary" disabled={saving} onClick={(e) => handleSave(e, true)}>
                  Save &amp; Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Session"
        message={`Delete session "${deleteTarget?.session_name}"? Lectures assigned to it will become unassigned.`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
