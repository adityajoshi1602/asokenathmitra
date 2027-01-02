import { supabase } from "./supabase";

function assertClient() {
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }
  return supabase;
}

export function slugify(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ==========================================
// AUTHENTICATION & ADMIN VERIFICATION
// ==========================================

export async function signInAdmin(email, password) {
  const client = assertClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;

  const { data: isAdmin, error: rpcErr } = await client.rpc("is_admin");
  if (rpcErr || !isAdmin) {
    await client.auth.signOut();
    throw new Error("Access denied: This account is not registered as an administrator.");
  }

  const { data: adminRow } = await client
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  return { user: data.user, session: data.session, admin: adminRow };
}

export async function signOutAdmin() {
  const client = assertClient();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function getAdminSessionStatus() {
  const client = assertClient();
  const { data: { session }, error } = await client.auth.getSession();
  if (error || !session) {
    return { authenticated: false, isAdmin: false, user: null, admin: null, session: null };
  }

  const { data: isAdmin, error: rpcErr } = await client.rpc("is_admin");
  if (rpcErr || !isAdmin) {
    return { authenticated: true, isAdmin: false, user: session.user, admin: null, session };
  }

  const { data: adminRow } = await client
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", session.user.id)
    .maybeSingle();

  return {
    authenticated: true,
    isAdmin: true,
    user: session.user,
    admin: adminRow || { user_id: session.user.id, email: session.user.email, role: "admin" },
    session,
  };
}

// ==========================================
// OVERVIEW STATS
// ==========================================

export async function fetchAdminOverview() {
  const client = assertClient();
  const [
    editionsRes,
    speakersRes,
    sessionsRes,
    lecturesRes,
    participantsRes,
    assetsRes,
  ] = await Promise.all([
    client.from("editions").select("*").order("edition_year", { ascending: false }),
    client.from("speakers").select("id, speaker_id, name, imagekit_url, editions, is_published, created_at").order("created_at", { ascending: false }),
    client.from("sessions").select("id, edition_year, is_published"),
    client.from("lectures").select("id, lecture_id, edition_year, title, speaker_name, is_published, updated_at").order("updated_at", { ascending: false }),
    client.from("participants").select("id, edition_year"),
    client.from("assets").select("id", { count: "exact", head: true }),
  ]);

  for (const r of [editionsRes, speakersRes, sessionsRes, lecturesRes, participantsRes, assetsRes]) {
    if (r.error) throw r.error;
  }

  const editions = editionsRes.data || [];
  const speakers = speakersRes.data || [];
  const sessions = sessionsRes.data || [];
  const lectures = lecturesRes.data || [];
  const participants = participantsRes.data || [];

  const participantsByEdition = {};
  for (const ed of editions) {
    participantsByEdition[ed.edition_year] = 0;
  }
  for (const p of participants) {
    participantsByEdition[p.edition_year] = (participantsByEdition[p.edition_year] || 0) + 1;
  }

  return {
    counts: {
      totalEditions: editions.length,
      publishedEditions: editions.filter((e) => e.is_published).length,
      totalSpeakers: speakers.length,
      totalSessions: sessions.length,
      totalLectures: lectures.length,
      totalParticipants: participants.length,
      totalAssets: assetsRes.count || 0,
    },
    participantsByEdition,
    recentSpeakers: speakers.slice(0, 6),
    recentLectures: lectures.slice(0, 6),
    editions,
  };
}

// ==========================================
// EDITIONS CRUD
// ==========================================

export async function listEditionsAdmin() {
  const client = assertClient();
  const { data, error } = await client
    .from("editions")
    .select("*")
    .order("edition_year", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createEditionAdmin(payload) {
  const client = assertClient();
  const year = Number(payload.edition_year);
  if (!Number.isInteger(year) || year < 2023) {
    throw new Error("Edition year must be an integer >= 2023.");
  }

  if (payload.is_current) {
    await client.from("editions").update({ is_current: false }).eq("is_current", true);
  }

  const row = {
    edition_year: year,
    edition_number: Number(payload.edition_number),
    slug: payload.slug?.trim() || String(year),
    title: payload.title.trim(),
    dates_text: payload.dates_text?.trim() || null,
    start_date: payload.start_date || null,
    end_date: payload.end_date || null,
    is_current: Boolean(payload.is_current),
    is_published: Boolean(payload.is_published),
    legacy_url_prefix: payload.legacy_url_prefix?.trim() || `/editions/${year}`,
    hero_description: payload.hero_description?.trim() || null,
    contact_email: payload.contact_email?.trim() || null,
    credits: payload.credits?.trim() || null,
  };

  const { data, error } = await client.from("editions").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateEditionAdmin(id, payload) {
  const client = assertClient();
  if (payload.is_current) {
    await client.from("editions").update({ is_current: false }).neq("id", id).eq("is_current", true);
  }

  const updates = {
    edition_number: Number(payload.edition_number),
    slug: payload.slug?.trim(),
    title: payload.title.trim(),
    dates_text: payload.dates_text?.trim() || null,
    start_date: payload.start_date || null,
    end_date: payload.end_date || null,
    is_current: Boolean(payload.is_current),
    is_published: Boolean(payload.is_published),
    hero_description: payload.hero_description?.trim() || null,
    contact_email: payload.contact_email?.trim() || null,
    credits: payload.credits?.trim() || null,
  };

  const { data, error } = await client.from("editions").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function setCurrentEditionAdmin(edition) {
  const client = assertClient();
  const { error: clearErr } = await client.from("editions").update({ is_current: false }).neq("id", edition.id).eq("is_current", true);
  if (clearErr) throw clearErr;

  const { data, error } = await client.from("editions").update({ is_current: true }).eq("id", edition.id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteEditionAdmin(edition) {
  const client = assertClient();
  if (edition.is_current) {
    throw new Error("Cannot delete the current active edition. Set another edition as current first.");
  }
  const [sessRes, lecRes, partRes] = await Promise.all([
    client.from("sessions").select("id", { count: "exact", head: true }).eq("edition_year", edition.edition_year),
    client.from("lectures").select("id", { count: "exact", head: true }).eq("edition_year", edition.edition_year),
    client.from("participants").select("id", { count: "exact", head: true }).eq("edition_year", edition.edition_year),
  ]);
  const linked = (sessRes.count || 0) + (lecRes.count || 0) + (partRes.count || 0);
  if (linked > 0) {
    throw new Error(
      `Cannot delete edition ${edition.edition_year}: it has ${sessRes.count || 0} sessions, ${lecRes.count || 0} lectures, and ${partRes.count || 0} participants.`
    );
  }
  const { error } = await client.from("editions").delete().eq("id", edition.id);
  if (error) throw error;
}

// ==========================================
// SPEAKERS CRUD
// ==========================================

export async function listSpeakersAdmin() {
  const client = assertClient();
  const { data, error } = await client
    .from("speakers")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createSpeakerAdmin(payload) {
  const client = assertClient();
  const speakerId = payload.speaker_id?.trim() || slugify(payload.name);
  if (!speakerId) throw new Error("Speaker name / ID is required.");

  const row = {
    speaker_id: speakerId,
    name: payload.name.trim(),
    profile_url: payload.profile_url?.trim() || null,
    bio: payload.bio?.trim() || null,
    image_filename: payload.image_filename?.trim() || null,
    original_image_path: payload.original_image_path?.trim() || null,
    imagekit_url: payload.imagekit_url?.trim() || null,
    editions: Array.isArray(payload.editions) ? payload.editions.map(Number) : [],
    flags: Array.isArray(payload.flags) ? payload.flags : [],
    is_published: Boolean(payload.is_published),
  };

  const { data, error } = await client.from("speakers").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateSpeakerAdmin(id, payload) {
  const client = assertClient();
  const updates = {
    name: payload.name.trim(),
    profile_url: payload.profile_url?.trim() || null,
    bio: payload.bio?.trim() || null,
    image_filename: payload.image_filename?.trim() || null,
    imagekit_url: payload.imagekit_url?.trim() || null,
    editions: Array.isArray(payload.editions) ? payload.editions.map(Number) : [],
    is_published: Boolean(payload.is_published),
  };

  const { data, error } = await client.from("speakers").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSpeakerAdmin(id) {
  const client = assertClient();
  const { error } = await client.from("speakers").delete().eq("id", id);
  if (error) throw error;
}

// ==========================================
// SESSIONS CRUD
// ==========================================

export async function listSessionsAdmin(editionYear = null) {
  const client = assertClient();
  let query = client
    .from("sessions")
    .select("*")
    .order("edition_year", { ascending: false })
    .order("day_number", { ascending: true });
  if (editionYear) {
    query = query.eq("edition_year", Number(editionYear));
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).sort((a, b) => {
    if (a.edition_year !== b.edition_year) return b.edition_year - a.edition_year;
    if (a.day_number !== b.day_number) return a.day_number - b.day_number;
    return (a.session_name || a.session_id || "").localeCompare(
      b.session_name || b.session_id || "",
      undefined,
      { numeric: true, sensitivity: "base" }
    );
  });
}

export async function createSessionAdmin(payload) {
  const client = assertClient();
  const year = Number(payload.edition_year);
  const day = Number(payload.day_number);
  const sessionId =
    payload.session_id?.trim() ||
    `${year}-day${day}-${slugify(payload.session_name) || Date.now()}`;

  const row = {
    session_id: sessionId,
    edition_year: year,
    day_number: day,
    day_label: payload.day_label?.trim() || `Day-${day}`,
    session_name: payload.session_name.trim(),
    time_range: payload.time_range?.trim() || null,
    chair_name: payload.chair_name?.trim() || null,
    chair_url: payload.chair_url?.trim() || null,
    is_published: Boolean(payload.is_published),
  };

  const { data, error } = await client.from("sessions").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateSessionAdmin(id, payload) {
  const client = assertClient();
  const updates = {
    edition_year: Number(payload.edition_year),
    day_number: Number(payload.day_number),
    day_label: payload.day_label?.trim() || `Day-${payload.day_number}`,
    session_name: payload.session_name.trim(),
    time_range: payload.time_range?.trim() || null,
    chair_name: payload.chair_name?.trim() || null,
    chair_url: payload.chair_url?.trim() || null,
    is_published: Boolean(payload.is_published),
  };

  const { data, error } = await client.from("sessions").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSessionAdmin(id) {
  const client = assertClient();
  const { error } = await client.from("sessions").delete().eq("id", id);
  if (error) throw error;
}

// ==========================================
// LECTURES CRUD
// ==========================================

export async function listLecturesAdmin(editionYear = null) {
  const client = assertClient();
  let query = client
    .from("lectures")
    .select("*")
    .order("edition_year", { ascending: false })
    .order("day_number", { ascending: true })
    .order("sort_order", { ascending: true });
  if (editionYear) {
    query = query.eq("edition_year", Number(editionYear));
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createLectureAdmin(payload) {
  const client = assertClient();
  const year = Number(payload.edition_year);
  const day = Number(payload.day_number);
  const sortOrder = Number(payload.sort_order) || 0;
  const spSlug = slugify(payload.speaker_id || payload.speaker_name || "talk");
  const lectureId =
    payload.lecture_id?.trim() ||
    `${year}-day${day}-${String(sortOrder).padStart(2, "0")}-${spSlug}-${Date.now().toString().slice(-4)}`;

  const row = {
    lecture_id: lectureId,
    edition_year: year,
    session_id: payload.session_id || null,
    speaker_id: payload.speaker_id || null,
    day_number: day,
    sort_order: sortOrder,
    speaker_name: payload.speaker_name?.trim() || null,
    speaker_profile_url: payload.speaker_profile_url?.trim() || null,
    title: payload.title?.trim() || "To be announced",
    date_time_raw: payload.date_time_raw?.trim() || null,
    abstract: payload.abstract?.trim() || null,
    zoom_link: payload.zoom_link?.trim() || null,
    youtube_link: payload.youtube_link?.trim() || null,
    lecture_file_path: payload.lecture_file_path?.trim() || null,
    is_published: Boolean(payload.is_published),
    source: "admin-cms",
  };

  const { data, error } = await client.from("lectures").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateLectureAdmin(id, payload) {
  const client = assertClient();
  const updates = {
    edition_year: Number(payload.edition_year),
    session_id: payload.session_id || null,
    speaker_id: payload.speaker_id || null,
    day_number: Number(payload.day_number),
    sort_order: Number(payload.sort_order) || 0,
    speaker_name: payload.speaker_name?.trim() || null,
    speaker_profile_url: payload.speaker_profile_url?.trim() || null,
    title: payload.title?.trim() || "To be announced",
    date_time_raw: payload.date_time_raw?.trim() || null,
    abstract: payload.abstract?.trim() || null,
    zoom_link: payload.zoom_link?.trim() || null,
    youtube_link: payload.youtube_link?.trim() || null,
    lecture_file_path: payload.lecture_file_path?.trim() || null,
    is_published: Boolean(payload.is_published),
  };

  const { data, error } = await client.from("lectures").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteLectureAdmin(id) {
  const client = assertClient();
  const { error } = await client.from("lectures").delete().eq("id", id);
  if (error) throw error;
}

// ==========================================
// PARTICIPANTS CRUD (Admin Full Access)
// ==========================================

export async function listParticipantsAdmin(editionYear = null) {
  const client = assertClient();
  let query = client
    .from("participants")
    .select("*")
    .order("created_at", { ascending: false });
  if (editionYear && editionYear !== "all") {
    query = query.eq("edition_year", Number(editionYear));
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createParticipantAdmin(payload) {
  const client = assertClient();
  const row = {
    edition_year: Number(payload.edition_year),
    registered_at: payload.registered_at?.trim() || new Date().toLocaleDateString("en-US"),
    name: payload.name.trim(),
    email: payload.email?.trim() || null,
    position: payload.position?.trim() || null,
    institute: payload.institute?.trim() || null,
    domain: payload.domain?.trim() || null,
    source: payload.source?.trim() || "admin",
    comments: payload.comments?.trim() || null,
  };
  const { data, error } = await client.from("participants").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateParticipantAdmin(id, payload) {
  const client = assertClient();
  const updates = {
    edition_year: Number(payload.edition_year),
    name: payload.name.trim(),
    email: payload.email?.trim() || null,
    position: payload.position?.trim() || null,
    institute: payload.institute?.trim() || null,
    domain: payload.domain?.trim() || null,
    source: payload.source?.trim() || null,
    comments: payload.comments?.trim() || null,
  };
  const { data, error } = await client.from("participants").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteParticipantAdmin(id) {
  const client = assertClient();
  const { error } = await client.from("participants").delete().eq("id", id);
  if (error) throw error;
}

// ==========================================
// MEDIA LIBRARY & SECURE IMAGEKIT UPLOAD
// ==========================================

export async function listAssetsAdmin() {
  const client = assertClient();
  const { data, error } = await client
    .from("assets")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

async function getImageKitUploadAuth(accessToken) {
  // Try local Vite server-side auth middleware first; fallback to Supabase Edge Function
  const localRes = await fetch("/api/imagekit-auth", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  }).catch(() => null);

  if (localRes && localRes.ok) {
    return localRes.json();
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
  const edgeRes = await fetch(`${supabaseUrl}/functions/v1/imagekit-auth`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });

  if (!edgeRes.ok) {
    const err = await edgeRes.json().catch(() => ({}));
    throw new Error(err.error || "ImageKit upload authentication failed.");
  }
  return edgeRes.json();
}

async function sha256FileBrowser(file) {
  const buffer = await file.arrayBuffer();
  const hashBuf = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function uploadImageToImageKit({ file, category = "speaker_photo", editionFolder = "admin-uploads", associatedRecords = "" }) {
  const client = assertClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session?.access_token) {
    throw new Error("Admin session expired. Please log in again.");
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files (JPG, PNG, WEBP, GIF) can be uploaded to ImageKit.");
  }

  const auth = await getImageKitUploadAuth(session.access_token);
  const folder = `/anmitra/${category}`;

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name);
  form.append("publicKey", auth.publicKey);
  form.append("signature", auth.signature);
  form.append("expire", String(auth.expire));
  form.append("token", auth.token);
  form.append("folder", folder);
  form.append("useUniqueFileName", "true");

  const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.json().catch(() => ({}));
    throw new Error(err.message || `ImageKit upload failed (${uploadRes.status})`);
  }

  const uploaded = await uploadRes.json();
  const sha256 = await sha256FileBrowser(file);
  const ext = `.${(file.name.split(".").pop() || "png").toLowerCase()}`;
  const relPath = `uploads/${Date.now()}-${file.name}`;

  const { data: assetRow, error: dbErr } = await client
    .from("assets")
    .insert({
      relative_path: relPath,
      filename: file.name,
      extension: ext,
      category,
      edition_folder: String(editionFolder),
      size_bytes: file.size,
      sha256,
      associated_records: associatedRecords || null,
      imagekit_url: uploaded.url,
      imagekit_file_id: uploaded.fileId,
      upload_status: "uploaded",
      is_public: true,
    })
    .select()
    .single();

  if (dbErr) throw dbErr;
  return assetRow;
}

export async function updateAssetAssociationAdmin(id, updates) {
  const client = assertClient();
  const { data, error } = await client
    .from("assets")
    .update({
      associated_records: updates.associated_records ?? null,
      category: updates.category,
      is_public: Boolean(updates.is_public),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAssetAdmin(asset) {
  const client = assertClient();
  const { data: { session } } = await client.auth.getSession();

  if (asset.imagekit_file_id && session?.access_token) {
    await fetch(`/api/imagekit-file/${encodeURIComponent(asset.imagekit_file_id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${session.access_token}` },
    }).catch(() => {});
  }

  const { error } = await client.from("assets").delete().eq("id", asset.id);
  if (error) throw error;
}
