import api from "./axios";

// ── Journal CRUD ──────────────────────────────────────────────────────────────

export const fetchJournals = async () => {
  const journals = [];
  let page = 1;
  while (true) {
    const { data } = await api.get("/journals/", {params: {page}});
    journals.push(...(Array.isArray(data) ? data : data.results ?? []));
    if (Array.isArray(data) || !data.next) return journals;
    page += 1;
  }
};

export const createJournal = async (payload) => {
  const { data } = await api.post("/journals/", payload);
  return data;
};

export const updateJournal = async (id, payload) => {
  const { data } = await api.patch(`/journals/${id}/`, payload);
  return data;
};

export const deleteJournal = async (id) => {
  await api.delete(`/journals/${id}/`);
};

// Backward-compat aliases so JournalContext (and any legacy imports) continue to work
export const fetchWorkspaces = fetchJournals;
export const createWorkspace = createJournal;
export const updateWorkspace = updateJournal;
export const deleteWorkspace = deleteJournal;

// ── Catalog CRUD ──────────────────────────────────────────────────────────────
// Called by useJournalCatalog when USE_MOCK is false.
// catalogType: "assets" | "emotion-tags" | "mistake-tags" | "setup-tags"

export const fetchCatalog = async (journalId, catalogType) => {
  const { data } = await api.get(`/journals/${journalId}/${catalogType}/`);
  return data;
};

export const createCatalogItem = async (journalId, catalogType, payload) => {
  const { data } = await api.post(`/journals/${journalId}/${catalogType}/`, payload);
  return data;
};

export const updateCatalogItem = async (journalId, catalogType, itemId, payload) => {
  const { data } = await api.patch(`/journals/${journalId}/${catalogType}/${itemId}/`, payload);
  return data;
};

export const deleteCatalogItem = async (journalId, catalogType, itemId) => {
  await api.delete(`/journals/${journalId}/${catalogType}/${itemId}/`);
};

// ── Synthetic Data ────────────────────────────────────────────────────────────

export const fetchSyntheticDataStatus = async (journalId) => {
  const { data } = await api.get(`/journals/${journalId}/synthetic-data/`);
  return data;
};

export const enableSyntheticData = async (journalId) => {
  const { data } = await api.post(`/journals/${journalId}/synthetic-data/`);
  return data;
};

export const disableSyntheticData = async (journalId) => {
  const { data } = await api.delete(`/journals/${journalId}/synthetic-data/`);
  return data;
};

// ── MT5 Import ────────────────────────────────────────────────────────────────

export const importMT5 = async (journalId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  // Axios sets Content-Type: multipart/form-data with boundary automatically
  const { data } = await api.post(`/journals/${journalId}/imports/mt5/`, formData);
  return data;
};
