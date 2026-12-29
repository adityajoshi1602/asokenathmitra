import { useMemo, useState } from "react";
import { Copy, FileText, Trash2, Upload } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { AdminToast, ConfirmDialog } from "../../components/AdminFeedback";
import { useAsyncData } from "../../hooks/useAsyncData";
import {
  deleteAssetAdmin,
  listAssetsAdmin,
  listSpeakersAdmin,
  updateAssetAssociationAdmin,
  updateSpeakerAdmin,
  uploadImageToImageKit,
} from "../../services/adminApi";

export default function AdminMediaPage() {
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [assets, speakers] = await Promise.all([listAssetsAdmin(), listSpeakersAdmin()]);
    return { assets, speakers };
  }, []);

  const assets = data?.assets || [];
  const speakers = data?.speakers || [];

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("images");
  const [uploadCategory, setUploadCategory] = useState("speaker_photo");
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedSpeakerId, setSelectedSpeakerId] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      const isImg = Boolean(a.imagekit_url);
      if (categoryFilter === "images" && !isImg) return false;
      if (categoryFilter === "documents" && isImg) return false;
      if (categoryFilter !== "all" && categoryFilter !== "images" && categoryFilter !== "documents") {
        if (a.category !== categoryFilter) return false;
      }
      if (q) {
        const hay = `${a.filename} ${a.relative_path} ${a.associated_records || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, search, categoryFilter]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadImageToImageKit({
        file,
        category: uploadCategory,
        editionFolder: "admin-uploads",
      });
      setToast({ type: "success", message: `Uploaded "${file.name}" to ImageKit.` });
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = async (url) => {
    await navigator.clipboard.writeText(url);
    setToast({ type: "success", message: "ImageKit URL copied to clipboard." });
  };

  const handleAssignToSpeaker = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedSpeakerId) return;
    setSaving(true);
    try {
      const sp = speakers.find((s) => s.id === selectedSpeakerId);
      if (sp) {
        await updateSpeakerAdmin(sp.id, {
          ...sp,
          imagekit_url: assignTarget.imagekit_url,
          image_filename: assignTarget.filename,
        });
        await updateAssetAssociationAdmin(assignTarget.id, {
          associated_records: sp.name,
          category: assignTarget.category,
          is_public: assignTarget.is_public,
        });
        setToast({ type: "success", message: `Associated "${assignTarget.filename}" with ${sp.name}.` });
      }
      setAssignTarget(null);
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
      await deleteAssetAdmin(deleteTarget);
      setToast({ type: "success", message: `Deleted "${deleteTarget.filename}".` });
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Media Library (ImageKit & Documents)">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3>Assets ({filtered.length} / {assets.length})</h3>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <select
              className="admin-select"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
            >
              <option value="speaker_photo">Speaker Photo</option>
              <option value="poster">Poster</option>
              <option value="background">Background</option>
              <option value="image">General Image</option>
            </select>
            <label className="admin-btn admin-btn-primary" style={{ cursor: "pointer" }}>
              <Upload size={16} />
              <span>{uploading ? "Uploading..." : "Upload Image to ImageKit"}</span>
              <input type="file" accept="image/*" hidden disabled={uploading} onChange={handleUpload} />
            </label>
          </div>
        </div>

        <div className="admin-toolbar">
          <input
            type="text"
            className="admin-input"
            placeholder="Search filename, path, or speaker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 240 }}
          />
          <select
            className="admin-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="images">ImageKit Images</option>
            <option value="documents">PDFs, Slides &amp; Fonts</option>
            <option value="speaker_photo">Speaker Photos</option>
            <option value="poster">Posters</option>
            <option value="background">Backgrounds</option>
            <option value="all">All Assets</option>
          </select>
        </div>

        {loading && <p>Loading media assets...</p>}
        {error && <p style={{ color: "#b71c1c" }}>{error}</p>}

        {!loading && !error && (
          <div className="admin-media-grid">
            {filtered.slice(0, 80).map((asset) => (
              <div key={asset.id} className="admin-media-card">
                <div className="admin-media-thumb">
                  {asset.imagekit_url ? (
                    <img src={asset.imagekit_url} alt={asset.filename} loading="lazy" />
                  ) : (
                    <FileText size={38} color="#666" />
                  )}
                </div>
                <div className="admin-media-meta">
                  <strong style={{ wordBreak: "break-all" }}>{asset.filename}</strong>
                  <span style={{ color: "#666" }}>
                    {asset.category} • {Math.round((asset.size_bytes || 0) / 1024)} KB
                  </span>
                  {asset.associated_records && (
                    <span style={{ color: "#1c091d" }}>Linked: {asset.associated_records}</span>
                  )}
                  <div style={{ display: "flex", gap: "0.35rem", marginTop: "auto", flexWrap: "wrap", paddingTop: "0.4rem" }}>
                    {asset.imagekit_url && (
                      <>
                        <button
                          type="button"
                          className="admin-btn admin-btn-outline admin-btn-sm"
                          onClick={() => copyUrl(asset.imagekit_url)}
                        >
                          <Copy size={13} /> Copy URL
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn-outline admin-btn-sm"
                          onClick={() => {
                            setAssignTarget(asset);
                            setSelectedSpeakerId("");
                          }}
                        >
                          Link Speaker
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-sm"
                      onClick={() => setDeleteTarget(asset)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {assignTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal" style={{ maxWidth: 480 }}>
            <div className="admin-modal-header">
              <h3>Associate Image with Speaker</h3>
              <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => setAssignTarget(null)}>
                Close
              </button>
            </div>
            <form onSubmit={handleAssignToSpeaker}>
              <p style={{ marginTop: 0 }}>Image: <strong>{assignTarget.filename}</strong></p>
              <div className="admin-field">
                <label>Select Speaker</label>
                <select
                  className="admin-select"
                  required
                  value={selectedSpeakerId}
                  onChange={(e) => setSelectedSpeakerId(e.target.value)}
                >
                  <option value="">Choose a speaker...</option>
                  {speakers.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({(sp.editions || []).join(", ")})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1.25rem" }}>
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setAssignTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Associate Image"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media Asset"
        message={`Delete "${deleteTarget?.filename}" from the database${deleteTarget?.imagekit_file_id ? " and ImageKit" : ""}?`}
        confirmLabel="Delete"
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </AdminLayout>
  );
}
