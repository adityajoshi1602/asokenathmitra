import { useState } from "react";
import { Eye, Plus, Star, Trash2, Edit2 } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  createEditionAdmin,
  deleteEditionAdmin,
  listEditionsAdmin,
  setCurrentEditionAdmin,
  updateEditionAdmin,
} from "../../services/adminApi";

const EMPTY_FORM = {
  edition_year: new Date().getFullYear() + 1,
  edition_number: 4,
  slug: "",
  title: "",
  dates_text: "",
  start_date: "",
  end_date: "",
  hero_description: "",
  contact_email: "For queries, contact aalok.misra[at]ph[dot]iitr[dot]ac[dot]in.",
  credits: "Designed by Ayush Ashray Nishad, Rajnish Kumar Jha and Shivam Singh Aswal",
  is_current: false,
  is_published: false,
};

export default function AdminEditionsPage() {
  const { data: editions = [], loading, error, reload } = useAsyncData(() => listEditionsAdmin(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewEdition, setPreviewEdition] = useState(null);

  const openCreate = () => {
    setEditing(null);
    const maxYear = editions.reduce((m, e) => Math.max(m, e.edition_year), 2027);
    const maxNum = editions.reduce((m, e) => Math.max(m, e.edition_number), 3);
    setForm({
      ...EMPTY_FORM,
      edition_year: maxYear + 1,
      edition_number: maxNum + 1,
      slug: String(maxYear + 1),
      title: `${maxYear + 1} A. N. Mitra Memorial Lecture Series`,
    });
    setModalOpen(true);
  };

  const openEdit = (ed) => {
    setEditing(ed);
    setForm({
      edition_year: ed.edition_year,
      edition_number: ed.edition_number,
      slug: ed.slug || String(ed.edition_year),
      title: ed.title || "",
      dates_text: ed.dates_text || "",
      start_date: ed.start_date || "",
      end_date: ed.end_date || "",
      hero_description: ed.hero_description || "",
      contact_email: ed.contact_email || "",
      credits: ed.credits || "",
      is_current: Boolean(ed.is_current),
      is_published: Boolean(ed.is_published),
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
        await updateEditionAdmin(editing.id, payload);
        setToast({ type: "success", message: `Edition ${editing.edition_year} updated.` });
      } else {
        await createEditionAdmin(payload);
        setToast({ type: "success", message: `Edition ${payload.edition_year} created.` });
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (ed) => {
    try {
      await updateEditionAdmin(ed.id, { ...ed, is_published: !ed.is_published });
      setToast({
        type: "success",
        message: `Edition ${ed.edition_year} ${!ed.is_published ? "published" : "unpublished"}.`,
      });
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handleSetCurrent = async (ed) => {
    try {
      await setCurrentEditionAdmin(ed);
      setToast({ type: "success", message: `Edition ${ed.edition_year} set as current.` });
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteEditionAdmin(deleteTarget);
      setToast({ type: "success", message: `Edition ${deleteTarget.edition_year} deleted.` });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Edition Management">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3>Conference Editions ({editions?.length || 0})</h3>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Edition
          </button>
        </div>

        {loading && <p>Loading editions...</p>}
        {error && <p style={{ color: "#b71c1c" }}>{error}</p>}

        {!loading && !error && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>No.</th>
                  <th>Title</th>
                  <th>Dates</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {editions.map((ed) => (
                  <tr key={ed.id}>
                    <td><strong>{ed.edition_year}</strong></td>
                    <td>{ed.edition_number}</td>
                    <td>{ed.title}</td>
                    <td>{ed.dates_text || `${ed.start_date || ""} – ${ed.end_date || ""}`}</td>
                    <td>
                      <span className={`admin-badge ${ed.is_published ? "published" : "draft"}`}>
                        {ed.is_published ? "Published" : "Draft"}
                      </span>{" "}
                      {ed.is_current && <span className="admin-badge current">Current</span>}
                    </td>
                    <td>
                      <div className="admin-actions-cell">
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => openEdit(ed)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => handleTogglePublish(ed)}>
                          {ed.is_published ? "Unpublish" : "Publish"}
                        </button>
                        {!ed.is_current && (
                          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => handleSetCurrent(ed)}>
                            <Star size={14} /> Set Current
                          </button>
                        )}
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewEdition(ed)}>
                          <Eye size={14} /> Preview
                        </button>
                        <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeleteTarget(ed)}>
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

      {modalOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>{editing ? `Edit Edition ${editing.edition_year}` : "Add New Edition"}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={(e) => handleSave(e, null)}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Edition Year *</label>
                  <input
                    type="number"
                    className="admin-input"
                    required
                    disabled={Boolean(editing)}
                    value={form.edition_year}
                    onChange={(e) => setForm({ ...form, edition_year: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Edition Number *</label>
                  <input
                    type="number"
                    className="admin-input"
                    required
                    value={form.edition_number}
                    onChange={(e) => setForm({ ...form, edition_number: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Slug *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Dates Text</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="April 14-15, 2028"
                    value={form.dates_text}
                    onChange={(e) => setForm({ ...form, dates_text: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Start Date</label>
                  <input
                    type="date"
                    className="admin-input"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>End Date</label>
                  <input
                    type="date"
                    className="admin-input"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Title *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Hero Description</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    value={form.hero_description}
                    onChange={(e) => setForm({ ...form, hero_description: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Contact Email Text</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.contact_email}
                    onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <input
                      type="checkbox"
                      checked={form.is_published}
                      onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                    />
                    Published
                  </label>
                </div>
                <div className="admin-field">
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <input
                      type="checkbox"
                      checked={form.is_current}
                      onChange={(e) => setForm({ ...form, is_current: e.target.checked })}
                    />
                    Current Active Edition
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.25rem", flexWrap: "wrap" }}>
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

      {previewEdition && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Preview: Edition {previewEdition.edition_year}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewEdition(null)}>
                Close
              </button>
            </div>
            <div style={{ background: "#4d6f69", color: "#fff", padding: "1.5rem", borderRadius: 10 }}>
              <span className={`admin-badge ${previewEdition.is_published ? "published" : "draft"}`}>
                {previewEdition.is_published ? "Published" : "Draft Preview (not public)"}
              </span>
              <h2 style={{ fontFamily: "Lora, serif", color: "rgb(233, 190, 0)", marginTop: "0.75rem" }}>
                {previewEdition.title}
              </h2>
              <p>{previewEdition.hero_description || "No description provided."}</p>
              <p><strong>Dates:</strong> {previewEdition.dates_text}</p>
            </div>
            {previewEdition.is_published && (
              <div style={{ marginTop: "1rem", textAlign: "right" }}>
                <a href={`/editions/${previewEdition.edition_year}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-primary">
                  Open Public Page
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Edition"
        message={`Delete edition ${deleteTarget?.edition_year}? This is blocked if any sessions, lectures, or participants are linked to it.`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
