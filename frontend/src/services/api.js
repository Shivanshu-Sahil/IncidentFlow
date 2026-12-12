import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getIncidents = async (params = {}) => {
  const response = await api.get("/incidents", { params });
  return response.data;
};

export const getIncidentStats = async () => {
  const response = await api.get("/incidents/stats");
  return response.data;
};

export const createIncident = async (incidentData) => {
  const response = await api.post("/incidents", incidentData);
  return response.data;
};

export const updateIncident = async (id, incidentData) => {
  const response = await api.put(`/incidents/${id}`, incidentData);
  return response.data;
};

export const updateIncidentStatus = async (id, status) => {
  const response = await api.patch(`/incidents/${id}/status`, { status });
  return response.data;
};

export const deleteIncident = async (id) => {
  const response = await api.delete(`/incidents/${id}`);
  return response.data;
};
