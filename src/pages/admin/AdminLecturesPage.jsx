import { useEffect, useMemo, useState } from "react";
import { Edit2, Eye, Plus, Trash2 } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  createLectureAdmin,
  deleteLectureAdmin,
  listEditionsAdmin,
  listLecturesAdmin,
  listSessionsAdmin,
  listSpeakersAdmin,
  updateLectureAdmin,
} from "../../services/adminApi";

const EMPTY_FORM = {
  edition_year: 2027,
  day_number: 1,
  sort_order: 1,
  session_id: "",
  speaker_id: "",
  speaker_name: "",
  title: "To be announced",
  date_time_raw: "",
  abstract: "",
  zoom_link: "",
  youtube_link: "",
  lecture_file_path: "",
  is_published: true,
};

export default function AdminLecturesPage() {
  const { data: baseData } = useAsyncData(async () => {
    const [editions, speakers] = await Promise.all([listEditionsAdmin(), listSpeakersAdmin()]);
    return { editions, speakers };
  }, []);

  const editions = baseData?.editions || [];
  const allSpeakers = baseData?.speakers || [];
  const [selectedEdition, setSelectedEdition] = useState("");

  useEffect(() => {
    if (!selectedEdition && editions.length) {
      const current = editions.find((e) => e.is_current) || editions[0];
      setSelectedEdition(String(current.edition_year));
    }
  }, [editions, selectedEdition]);

  const { data: edData, loading, error, reload } = useAsyncData(async () => {
    if (!selectedEdition) return { lectures: [], sessions: [] };
    const [lectures, sessions] = await Promise.all([
      listLecturesAdmin(selectedEdition),
      listSessionsAdmin(selectedEdition),
    ]);
    return { lectures, sessions };
  }, [selectedEdition]);

  const lectures = edData?.lectures || [];
  const editionSessions = edData?.sessions || [];

  // Strictly filter speakers by the selected edition
  const editionSpeakers = useMemo(() => {
    const yr = Number(selectedEdition);
    return allSpeakers.filter((sp) => (sp.editions || []).includes(yr));
  }, [allSpeakers, selectedEdition]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewLecture, setPreviewLecture] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      edition_year: Number(selectedEdition) || 2027,
      sort_order: lectures.length + 1,
    });
    setModalOpen(true);
  };

  const openEdit = (lec) => {
    setEditing(lec);
    setForm({
      edition_year: lec.edition_year,
      day_number: lec.day_number,
      sort_order: lec.sort_order ?? 0,
      session_id: lec.session_id || "",
      speaker_id: lec.speaker_id || "",
      speaker_name: lec.speaker_name || "",
      title: lec.title || "",
      date_time_raw: lec.date_time_raw || "",
      abstract: lec.abstract || "",
      zoom_link: lec.zoom_link || "",
      youtube_link: lec.youtube_link || "",
      lecture_file_path: lec.lecture_file_path || "",
      is_published: Boolean(lec.is_published),
    });
    setModalOpen(true);
  };

  const handleSpeakerSelect = (speakerId) => {
    const sp = editionSpeakers.find((s) => s.speaker_id === speakerId);
    setForm((prev) => ({
      ...prev,
      speaker_id: speakerId,
      speaker_name: sp ? sp.name : prev.speaker_name,
    }));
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
        await updateLectureAdmin(editing.id, payload);
        setToast({ type: "success", message: `Lecture "${payload.title}" updated.` });
      } else {
        await createLectureAdmin(payload);
        setToast({ type: "success", message: `Lecture "${payload.title}" created.` });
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
      await deleteLectureAdmin(deleteTarget.id);
      setToast({ type: "success", message: "Lecture deleted." });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Lecture Management">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3>Lectures ({lectures.length})</h3>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Lecture
          </button>
        </div>

        <div className="admin-toolbar">
          <label style={{ fontWeight: "bold" }}>Edition:</label>
          <select
            className="admin-select"
            value={selectedEdition}
            onChange={(e) => setSelectedEdition(e.target.value)}
          >
            {editions.map((ed) => (
              <option key={ed.edition_year} value={ed.edition_year}>
                {ed.edition_year} — {ed.title}
              </option>
            ))}
          </select>
        </div>

        {loading && <p>Loading lectures...</p>}
        {error && <p style={{ color: "#b71c1c" }}>{error}</p>}

        {!loading && !error && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Day / Order</th>
                  <th>Speaker</th>
                  <th>Title</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {lectures.map((lec) => (
                  <tr key={lec.id}>
                    <td>Day {lec.day_number} (#{lec.sort_order})</td>
                    <td>{lec.speaker_name || "—"}</td>
                    <td>{lec.title || "TBA"}</td>
                    <td>{lec.date_time_raw || "—"}</td>
                    <td>
                      <span className={`admin-badge ${lec.is_published ? "published" : "draft"}`}>
                        {lec.is_published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions-cell">
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => openEdit(lec)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewLecture(lec)}>
                          <Eye size={14} /> Preview
                        </button>
                        <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeleteTarget(lec)}>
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
              <h3>{editing ? "Edit Lecture" : `Add Lecture (${selectedEdition})`}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={(e) => handleSave(e, null)}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Edition</label>
                  <input type="number" className="admin-input" disabled value={form.edition_year} />
                </div>
                <div className="admin-field">
                  <label>Day Number</label>
                  <select
                    className="admin-select"
                    value={form.day_number}
                    onChange={(e) => setForm({ ...form, day_number: Number(e.target.value) })}
                  >
                    <option value={1}>Day 1</option>
                    <option value={2}>Day 2</option>
                  </select>
                </div>
                <div className="admin-field">
                  <label>Session ({selectedEdition} only)</label>
                  <select
                    className="admin-select"
                    value={form.session_id}
                    onChange={(e) => setForm({ ...form, session_id: e.target.value })}
                  >
                    <option value="">(None / Opening)</option>
                    {editionSessions.map((s) => (
                      <option key={s.session_id} value={s.session_id}>
                        Day {s.day_number}: {s.session_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field">
                  <label>Speaker ({selectedEdition} only)</label>
                  <select
                    className="admin-select"
                    value={form.speaker_id}
                    onChange={(e) => handleSpeakerSelect(e.target.value)}
                  >
                    <option value="">(Unlinked / Custom Name)</option>
                    {editionSpeakers.map((sp) => (
                      <option key={sp.speaker_id} value={sp.speaker_id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-field">
                  <label>Display Speaker Name</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.speaker_name}
                    onChange={(e) => setForm({ ...form, speaker_name: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Sort Order</label>
                  <input
                    type="number"
                    className="admin-input"
                    min={0}
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Lecture Title (leave TBA if upcoming)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Date &amp; Time String</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="14 April 2027, 9:00 AM - 10:10 AM IST"
                    value={form.date_time_raw}
                    onChange={(e) => setForm({ ...form, date_time_raw: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Abstract</label>
                  <textarea
                    rows={4}
                    className="admin-textarea"
                    value={form.abstract}
                    onChange={(e) => setForm({ ...form, abstract: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Zoom / Meeting Link</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={form.zoom_link}
                    onChange={(e) => setForm({ ...form, zoom_link: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>YouTube Recording Link</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={form.youtube_link}
                    onChange={(e) => setForm({ ...form, youtube_link: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Presentation / Document URL or Path</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="2026/static/Talk-files/..."
                    value={form.lecture_file_path}
                    onChange={(e) => setForm({ ...form, lecture_file_path: e.target.value })}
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

      {previewLecture && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Preview Lecture</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewLecture(null)}>
                Close
              </button>
            </div>
            <div style={{ background: "rgb(5, 100, 95)", color: "rgb(255, 249, 199)", padding: "1.25rem", borderRadius: 10 }}>
              <h4 style={{ fontFamily: "Lora, serif", color: "rgb(241, 205, 0)", marginTop: 0 }}>
                {previewLecture.speaker_name || "Speaker"}
              </h4>
              <p><strong>Title:</strong> {previewLecture.title || "To be announced"}</p>
              <p><strong>Time:</strong> {previewLecture.date_time_raw || "TBA"}</p>
              <p><strong>Abstract:</strong> {previewLecture.abstract || "To be announced"}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lecture"
        message={`Delete lecture "${deleteTarget?.title || deleteTarget?.lecture_id}"?`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
