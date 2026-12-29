import { useMemo, useState } from "react";
import { Edit2, Eye, Plus, Trash2, Upload } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  createSpeakerAdmin,
  deleteSpeakerAdmin,
  listEditionsAdmin,
  listSpeakersAdmin,
  slugify,
  updateSpeakerAdmin,
  uploadImageToImageKit,
} from "../../services/adminApi";

const EMPTY_FORM = {
  speaker_id: "",
  name: "",
  profile_url: "",
  bio: "",
  image_filename: "",
  imagekit_url: "",
  editions: [2027],
  is_published: true,
};

export default function AdminSpeakersPage() {
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [speakers, editions] = await Promise.all([listSpeakersAdmin(), listEditionsAdmin()]);
    return { speakers, editions };
  }, []);

  const speakers = data?.speakers || [];
  const editions = data?.editions || [];

  const [editionFilter, setEditionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [bioFilter, setBioFilter] = useState("all");
  const [photoFilter, setPhotoFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewSpeaker, setPreviewSpeaker] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return speakers.filter((sp) => {
      if (editionFilter !== "all" && !(sp.editions || []).includes(Number(editionFilter))) {
        return false;
      }
      if (q && !sp.name.toLowerCase().includes(q) && !(sp.bio || "").toLowerCase().includes(q)) {
        return false;
      }
      const hasBio = Boolean(sp.bio && sp.bio.trim().length > 0);
      if (bioFilter === "has" && !hasBio) return false;
      if (bioFilter === "missing" && hasBio) return false;

      const hasPhoto = Boolean(sp.imagekit_url);
      if (photoFilter === "has" && !hasPhoto) return false;
      if (photoFilter === "missing" && hasPhoto) return false;
      return true;
    });
  }, [speakers, editionFilter, search, bioFilter, photoFilter]);

  const openCreate = () => {
    const defaultYear = editions.find((e) => e.is_current)?.edition_year || editions[0]?.edition_year || 2027;
    setEditing(null);
    setForm({ ...EMPTY_FORM, editions: [defaultYear] });
    setModalOpen(true);
  };

  const openEdit = (sp) => {
    setEditing(sp);
    setForm({
      speaker_id: sp.speaker_id,
      name: sp.name || "",
      profile_url: sp.profile_url || "",
      bio: sp.bio || "",
      image_filename: sp.image_filename || "",
      imagekit_url: sp.imagekit_url || "",
      editions: sp.editions || [],
      is_published: Boolean(sp.is_published),
    });
    setModalOpen(true);
  };

  const toggleEdition = (yr) => {
    setForm((prev) => {
      const exists = prev.editions.includes(yr);
      return {
        ...prev,
        editions: exists ? prev.editions.filter((y) => y !== yr) : [...prev.editions, yr].sort(),
      };
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadImageToImageKit({
        file,
        category: "speaker_photo",
        editionFolder: form.editions[0] || "admin-uploads",
        associatedRecords: form.name || form.speaker_id,
      });
      setForm((prev) => ({
        ...prev,
        imagekit_url: asset.imagekit_url,
        image_filename: asset.filename,
      }));
      setToast({ type: "success", message: "Photograph uploaded to ImageKit." });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e, publishOverride = null) => {
    e.preventDefault();
    if (!form.editions.length) {
      setToast({ type: "error", message: "Select at least one edition for the speaker." });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        speaker_id: form.speaker_id || slugify(form.name),
        is_published: publishOverride !== null ? publishOverride : form.is_published,
      };
      if (editing) {
        await updateSpeakerAdmin(editing.id, payload);
        setToast({ type: "success", message: `Speaker "${payload.name}" updated.` });
      } else {
        await createSpeakerAdmin(payload);
        setToast({ type: "success", message: `Speaker "${payload.name}" created.` });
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
      await deleteSpeakerAdmin(deleteTarget.id);
      setToast({ type: "success", message: `Speaker "${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Speaker Management">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3>Speakers ({filtered.length} / {speakers.length})</h3>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Speaker
          </button>
        </div>

        <div className="admin-toolbar">
          <input
            type="text"
            className="admin-input"
            placeholder="Search name or bio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 220 }}
          />
          <select className="admin-select" value={editionFilter} onChange={(e) => setEditionFilter(e.target.value)}>
            <option value="all">All Editions</option>
            {editions.map((ed) => (
              <option key={ed.edition_year} value={ed.edition_year}>
                {ed.edition_year}
              </option>
            ))}
          </select>
          <select className="admin-select" value={bioFilter} onChange={(e) => setBioFilter(e.target.value)}>
            <option value="all">All Bios</option>
            <option value="has">Has Biography (Dropdown Eligible)</option>
            <option value="missing">Missing Biography</option>
          </select>
          <select className="admin-select" value={photoFilter} onChange={(e) => setPhotoFilter(e.target.value)}>
            <option value="all">All Photos</option>
            <option value="has">Has Photo</option>
            <option value="missing">Missing Photo</option>
          </select>
        </div>

        {loading && <p>Loading speakers...</p>}
        {error && <p style={{ color: "#b71c1c" }}>{error}</p>}

        {!loading && !error && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Editions</th>
                  <th>Bio</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sp) => (
                  <tr key={sp.id}>
                    <td>
                      {sp.imagekit_url ? (
                        <img
                          src={sp.imagekit_url}
                          alt={sp.name}
                          style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover" }}
                        />
                      ) : (
                        <span style={{ color: "#888", fontSize: "0.8rem" }}>None</span>
                      )}
                    </td>
                    <td><strong>{sp.name}</strong></td>
                    <td>{(sp.editions || []).join(", ") || "—"}</td>
                    <td>{sp.bio?.trim() ? "Yes" : <span style={{ color: "#999" }}>Missing</span>}</td>
                    <td>
                      <span className={`admin-badge ${sp.is_published ? "published" : "draft"}`}>
                        {sp.is_published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions-cell">
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => openEdit(sp)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewSpeaker(sp)}>
                          <Eye size={14} /> Preview
                        </button>
                        <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeleteTarget(sp)}>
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
              <h3>{editing ? `Edit Speaker: ${editing.name}` : "Add Speaker"}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setModalOpen(false)}>
                Close
              </button>
            </div>
            <form onSubmit={(e) => handleSave(e, null)}>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Speaker Name *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                        speaker_id: editing ? form.speaker_id : slugify(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>Speaker Slug ID *</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    disabled={Boolean(editing)}
                    value={form.speaker_id}
                    onChange={(e) => setForm({ ...form, speaker_id: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Editions *</label>
                  <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                    {editions.map((ed) => (
                      <label key={ed.edition_year} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontWeight: "normal" }}>
                        <input
                          type="checkbox"
                          checked={form.editions.includes(ed.edition_year)}
                          onChange={() => toggleEdition(ed.edition_year)}
                        />
                        {ed.edition_year}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="admin-field full">
                  <label>Profile / Website URL</label>
                  <input
                    type="url"
                    className="admin-input"
                    placeholder="https://..."
                    value={form.profile_url}
                    onChange={(e) => setForm({ ...form, profile_url: e.target.value })}
                  />
                </div>
                <div className="admin-field full">
                  <label>Photograph (ImageKit Upload)</label>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
                    {form.imagekit_url && (
                      <img
                        src={form.imagekit_url}
                        alt="Preview"
                        style={{ width: 68, height: 68, borderRadius: "50%", objectFit: "cover", border: "1px solid #ccc" }}
                      />
                    )}
                    <label className="admin-btn admin-btn-outline" style={{ cursor: "pointer" }}>
                      <Upload size={16} />
                      <span>{uploading ? "Uploading..." : "Upload / Replace Photo"}</span>
                      <input type="file" accept="image/*" hidden disabled={uploading} onChange={handlePhotoUpload} />
                    </label>
                  </div>
                  <input
                    type="url"
                    className="admin-input"
                    placeholder="ImageKit URL"
                    value={form.imagekit_url}
                    onChange={(e) => setForm({ ...form, imagekit_url: e.target.value })}
                    style={{ marginTop: "0.5rem" }}
                  />
                </div>
                <div className="admin-field full">
                  <label>Biography (Required for Schedule Dropdown eligibility)</label>
                  <textarea
                    rows={5}
                    className="admin-textarea"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.25rem", flexWrap: "wrap" }}>
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="admin-btn admin-btn-outline" disabled={saving || uploading} onClick={(e) => handleSave(e, false)}>
                  Save as Draft
                </button>
                <button type="button" className="admin-btn admin-btn-secondary" disabled={saving || uploading} onClick={(e) => handleSave(e, true)}>
                  Save &amp; Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewSpeaker && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Preview: {previewSpeaker.name}</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setPreviewSpeaker(null)}>
                Close
              </button>
            </div>
            <div style={{ background: "#141414", color: "#fff", padding: "1.5rem", borderRadius: 10 }}>
              {previewSpeaker.imagekit_url && (
                <img
                  src={previewSpeaker.imagekit_url}
                  alt={previewSpeaker.name}
                  style={{ height: 180, objectFit: "cover", borderRadius: 8, display: "block", margin: "0 auto 1rem auto" }}
                />
              )}
              <h3 style={{ fontFamily: "Lora, serif", color: "rgb(233, 190, 0)" }}>{previewSpeaker.name}</h3>
              <p style={{ whiteSpace: "pre-line", color: "rgb(255, 249, 199)" }}>
                {previewSpeaker.bio || "No biography provided."}
              </p>
            </div>
            {previewSpeaker.is_published && previewSpeaker.editions?.[0] && (
              <div style={{ marginTop: "1rem", textAlign: "right" }}>
                <a
                  href={`/editions/${previewSpeaker.editions[0]}/speakers/${previewSpeaker.speaker_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="admin-btn admin-btn-primary"
                >
                  Open Public Profile
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Speaker"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
