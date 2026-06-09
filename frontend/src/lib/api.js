import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

// Subjects
export const listSubjects = () => api.get("/subjects").then(r => r.data);
export const createSubject = (s) => api.post("/subjects", s).then(r => r.data);
export const updateSubject = (id, patch) => api.patch(`/subjects/${id}`, patch).then(r => r.data);
export const deleteSubject = (id) => api.delete(`/subjects/${id}`).then(r => r.data);

// Study logs
export const listLogs = (params = {}) => api.get("/study-logs", { params }).then(r => r.data);
export const createLog = (log) => api.post("/study-logs", log).then(r => r.data);
export const deleteLog = (id) => api.delete(`/study-logs/${id}`).then(r => r.data);

// PYQs
export const getPYQ = (subjectId) => api.get(`/pyqs/${subjectId}`).then(r => r.data);
export const updatePYQ = (subjectId, payload) => api.put(`/pyqs/${subjectId}`, payload).then(r => r.data);

// Revisions
export const listRevisions = (subjectId) => api.get("/revisions", { params: subjectId ? { subject_id: subjectId } : {} }).then(r => r.data);
export const createRevision = (rev) => api.post("/revisions", rev).then(r => r.data);
export const deleteRevision = (id) => api.delete(`/revisions/${id}`).then(r => r.data);

// Mocks
export const listMocks = () => api.get("/mock-tests").then(r => r.data);
export const createMock = (m) => api.post("/mock-tests", m).then(r => r.data);
export const deleteMock = (id) => api.delete(`/mock-tests/${id}`).then(r => r.data);

// Settings
export const getSettings = () => api.get("/settings").then(r => r.data);
export const updateSettings = (patch) => api.put("/settings", patch).then(r => r.data);

// Dashboard
export const getDashboard = () => api.get("/dashboard").then(r => r.data);

// Backup
export const getBackup = () => api.get("/backup").then(r => r.data);
export const restoreBackup = (data) => api.post("/restore", data).then(r => r.data);
