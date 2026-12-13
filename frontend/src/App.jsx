import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import { useCallback, useEffect, useRef, useState } from "react";
import StatsBar from "./components/StatsBar";
import IncidentForm from "./components/IncidentForm";
import {
  createIncident,
  deleteIncident,
  getIncidentStats,
  getIncidents,
  updateIncident,
  updateIncidentStatus,
} from "./services/api";
import "./App.css";

const initialStats = {
  total: 0,
  statusBreakdown: { open: 0, investigating: 0, resolved: 0 },
  severityBreakdown: { low: 0, medium: 0, high: 0, critical: 0 },
};

const statuses = ["open", "investigating", "resolved"];

function formatDate(value) {
  if (!value) return "Unknown date";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Dashboard() {
  const { user, logout } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    severity: "",
    sort: "newest",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const requestSequence = useRef(0);

  const loadDashboard = useCallback(async () => {
    // Assign a unique ID to every dashboard request.
    const requestId = ++requestSequence.current;

    setLoading(true);
    setPageError("");

    try {
        const params = {
            search: filters.search || undefined,
            status: filters.status || undefined,
            severity: filters.severity || undefined,
            sort: filters.sort || undefined,
        };

        const [incidentData, statsData] = await Promise.all([
            getIncidents(params),
            getIncidentStats(),
        ]);

        // Ignore responses from older requests.
        if (requestId !== requestSequence.current) {
            return;
        }

        setIncidents(incidentData.incidents || []);
        setStats(statsData || initialStats);

    } catch (error) {

        // Only display errors from the latest request.
        if (requestId === requestSequence.current) {
            setPageError(
                error.response?.data?.message ||
                "Could not load incidents. Check that the backend is running."
            );
        }

    } finally {

        // Only the latest request can control the loading state.
        if (requestId === requestSequence.current) {
            setLoading(false);
        }
    }
}, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, filters.search ? 300 : 0);

    return () => clearTimeout(timer);
  }, [loadDashboard, filters.search]);

  // Invalidate pending requests when the component unmounts.
  useEffect(() => {
    const sequence = requestSequence;
    return () => {
        sequence.current++;
    };
  }, []);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const openCreateForm = () => {
    setEditingIncident(null);
    setFormOpen(true);
  };

  const openEditForm = (incident) => {
    setEditingIncident(incident);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingIncident(null);
  };

  const handleFormSubmit = async (formData) => {
    setSaving(true);
    try {
      if (editingIncident) {
        await updateIncident(editingIncident._id, formData);
      } else {
        await createIncident(formData);
      }

      closeForm();
      await loadDashboard();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (incident, newStatus) => {
    try {
      await updateIncidentStatus(incident._id, newStatus);
      await loadDashboard();
    } catch (error) {
      setPageError(
        error.response?.data?.message || "Unable to update incident status."
      );
    }
  };

  const handleDelete = async (incident) => {
    const confirmed = window.confirm(
      `Delete "${incident.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteIncident(incident._id);
      if (selectedIncident?._id === incident._id) {
        setSelectedIncident(null);
      }
      await loadDashboard();
    } catch (error) {
      setPageError(
        error.response?.data?.message || "Unable to delete this incident."
      );
    }
  };

  const timelineEntries = selectedIncident?.activityLog
    ? [...selectedIncident.activityLog].sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      )
    : [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="IncidentFlow home">
          <span className="brand-mark">I</span>
          <span>Incident<span className="brand-light">Flow</span></span>
        </a>

    <div className="topbar-right">
      <span className="system-status"> 
        <span /> System workspace
      </span>

    <span className="user-email">
        {user?.email}
    </span>

    <button className="button button-secondary" onClick={logout}>
        Logout
    </button>

    <button className="button button-primary" onClick={openCreateForm} >
        <span aria-hidden="true">＋</span> New Incident
    </button>
    </div>
    </header>

      <main className="main-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">OPERATIONS / OVERVIEW</p>
            <h1>Incident dashboard</h1>
            <p className="page-subtitle">
              Monitor, manage, and resolve service incidents.
            </p>
          </div>
        </section>

        <StatsBar stats={stats} />

        <section className="incident-section">
          <div className="section-heading">
            <div>
              <h2>All incidents</h2>
              <p>Track and manage reported issues across your services.</p>
            </div>
            <span className="result-count">{incidents.length} shown</span>
          </div>

          <div className="filter-bar">
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Search incidents..."
                aria-label="Search incidents"
              />
            </label>

            <select name="status" value={filters.status} onChange={handleFilterChange} aria-label="Filter by status">
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option value={status} key={status}>{statusLabel(status)}</option>
              ))}
            </select>

            <select name="severity" value={filters.severity} onChange={handleFilterChange} aria-label="Filter by severity">
              <option value="">All severities</option>
              {["critical", "high", "medium", "low"].map((severity) => (
                <option value={severity} key={severity}>{capitalize(severity)}</option>
              ))}
            </select>

            <select name="sort" value={filters.sort} onChange={handleFilterChange} aria-label="Sort incidents">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          {pageError && <div className="page-error" role="alert">{pageError}</div>}

          <div className="table-wrap">
            {loading ? (
              <div className="state-message">Loading incidents...</div>
            ) : incidents.length === 0 ? (
              <div className="state-message">
                <strong>No incidents found</strong>
                <span>Try changing your filters or create a new incident.</span>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Owner</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((incident) => (
                    <tr key={incident._id}>
                      <td>
                        <div className="incident-title">{incident.title}</div>
                        <span className="service-badge">{incident.service || "General"}</span>
                      </td>
                      <td>
                        <span className={`badge severity-${incident.severity}`}>
                          {capitalize(incident.severity)}
                        </span>
                      </td>
                      <td>
                        <select
                          className={`status-select status-${incident.status}`}
                          value={incident.status}
                          onChange={(event) => handleStatusChange(incident, event.target.value)}
                          aria-label={`Change status for ${incident.title}`}
                        >
                          {statuses.map((status) => (
                            <option value={status} key={status}>{statusLabel(status)}</option>
                          ))}
                        </select>
                      </td>
                      <td>{incident.owner || "Unassigned"}</td>
                      <td className="date-cell">{formatDate(incident.createdAt)}</td>
                      <td>
                        <div className="row-actions">
                          <button className="text-button" onClick={() => setSelectedIncident(incident)}>Timeline</button>
                          <button className="text-button" onClick={() => openEditForm(incident)}>Edit</button>
                          <button className="text-button danger-text" onClick={() => handleDelete(incident)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      {formOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="form-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">INCIDENT MANAGEMENT</p>
                <h2 id="form-title">{editingIncident ? "Edit incident" : "Create incident"}</h2>
              </div>
              <button className="icon-button" onClick={closeForm} aria-label="Close">×</button>
            </div>
            <IncidentForm
              key={editingIncident?._id || "new"}
              editingIncident={editingIncident}
              onSubmit={handleFormSubmit}
              onCancel={closeForm}
              saving={saving}
            />
          </section>
        </div>
      )}

      {selectedIncident && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedIncident(null);
        }}>
          <section className="modal-card timeline-modal" role="dialog" aria-modal="true" aria-labelledby="timeline-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">INCIDENT ACTIVITY</p>
                <h2 id="timeline-title">Incident timeline</h2>
              </div>
              <button className="icon-button" onClick={() => setSelectedIncident(null)} aria-label="Close">×</button>
            </div>

            <h3 className="timeline-incident-title">{selectedIncident.title}</h3>
            <p className="timeline-description">{selectedIncident.description}</p>

            <h3 className="timeline-label">Activity history</h3>
            {timelineEntries.length === 0 ? (
              <p className="muted-text">No activity has been recorded yet.</p>
            ) : (
              <ol className="timeline-list">
                {timelineEntries.map((entry) => (
                  <li key={entry._id || `${entry.action}-${entry.timestamp}`}>
                    <span className="timeline-dot" />
                    <div>
                      <strong>{entry.action}</strong>
                      <time>{formatDate(entry.timestamp)}</time>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function capitalize(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function statusLabel(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
