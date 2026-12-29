import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import AdminLayout from "../../layouts/AdminLayout";
import { useAsyncData } from "../../hooks/useAsyncData";
import { fetchAdminOverview } from "../../services/adminApi";

export default function AdminOverviewPage() {
  const { data, loading, error, reload } = useAsyncData(() => fetchAdminOverview(), []);

  return (
    <AdminLayout title="Dashboard Overview">
      {loading && <div className="admin-card">Loading live statistics from Supabase...</div>}
      {error && (
        <div className="admin-card" style={{ borderColor: "#c62828", color: "#b71c1c" }}>
          {error}{" "}
          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="admin-stats-grid">
            <div className="admin-stat-box">
              <div className="label">Total Editions</div>
              <div className="value">{data.counts.totalEditions}</div>
            </div>
            <div className="admin-stat-box">
              <div className="label">Published Editions</div>
              <div className="value">{data.counts.publishedEditions}</div>
            </div>
            <div className="admin-stat-box">
              <div className="label">Total Speakers</div>
              <div className="value">{data.counts.totalSpeakers}</div>
            </div>
            <div className="admin-stat-box">
              <div className="label">Total Sessions</div>
              <div className="value">{data.counts.totalSessions}</div>
            </div>
            <div className="admin-stat-box">
              <div className="label">Total Lectures</div>
              <div className="value">{data.counts.totalLectures}</div>
            </div>
            <div className="admin-stat-box">
              <div className="label">Total Participants</div>
              <div className="value">{data.counts.totalParticipants}</div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Quick Actions</h3>
            </div>
            <div className="admin-toolbar" style={{ marginBottom: 0 }}>
              <Link to="/admin/editions" className="admin-btn admin-btn-primary">
                <Plus size={16} /> Manage Editions
              </Link>
              <Link to="/admin/speakers" className="admin-btn admin-btn-secondary">
                <Plus size={16} /> Manage Speakers
              </Link>
              <Link to="/admin/sessions" className="admin-btn admin-btn-outline">
                <Plus size={16} /> Manage Sessions
              </Link>
              <Link to="/admin/lectures" className="admin-btn admin-btn-outline">
                <Plus size={16} /> Manage Lectures
              </Link>
              <Link to="/admin/media" className="admin-btn admin-btn-outline">
                <Plus size={16} /> Upload Media
              </Link>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Edition-wise Participants</h3>
            </div>
            <div className="admin-stats-grid" style={{ marginBottom: 0 }}>
              {data.editions.map((ed) => (
                <div key={ed.edition_year} className="admin-stat-box">
                  <div className="label">
                    {ed.edition_year} {ed.is_current ? "(Current)" : ""}
                  </div>
                  <div className="value">{data.participantsByEdition[ed.edition_year] ?? 0}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
            <div className="admin-card">
              <div className="admin-card-header">
                <h3>Recently Added Speakers</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Editions</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentSpeakers.map((sp) => (
                      <tr key={sp.id}>
                        <td>{sp.name}</td>
                        <td>{(sp.editions || []).join(", ") || "—"}</td>
                        <td>
                          <span className={`admin-badge ${sp.is_published ? "published" : "draft"}`}>
                            {sp.is_published ? "Published" : "Draft"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3>Recently Updated Lectures</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Speaker</th>
                      <th>Edition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentLectures.map((lec) => (
                      <tr key={lec.id}>
                        <td>{lec.title || "TBA"}</td>
                        <td>{lec.speaker_name || "—"}</td>
                        <td>{lec.edition_year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
