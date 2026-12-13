import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import { useCallback, useEffect, useRef, useState } from "react";
import StatsBar from "./components/StatsBar";
import IncidentForm from "./components/IncidentForm";
import IncidentTable from "./components/IncidentTable";
import TimelineModal from "./components/TimelineModal";
import { capitalize } from "./utils/formatters";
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

function Dashboard() {
  const { user, logout } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    severity: "",
    service: "",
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
            search: filters.search.trim() || undefined,
            status: filters.status || undefined,
            severity: filters.severity || undefined,
            service: filters.service.trim() || undefined,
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
    const delay = filters.search || filters.service ? 300 : 0;
    const timer = setTimeout(() => {
      loadDashboard();
    }, delay);

    return () => clearTimeout(timer);
  }, [loadDashboard, filters.search, filters.service]);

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
            <p className="page-title"> <h4>OVERVIEW</h4></p>
            <p className="page-subtitle">
              <h2>Monitor, manage, and resolve service incidents.</h2>
            </p>
          </div>
        </section>

        <StatsBar stats={stats} />

        <section className="incident-section">
          <div className="section-heading">
            <div>
              <h2>All incidents</h2>
              <p><h3>Track and manage reported issues across your services.</h3></p>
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
                <option value={status} key={status}>{capitalize(status)}</option>
              ))}
            </select>

            <select name="severity" value={filters.severity} onChange={handleFilterChange} aria-label="Filter by severity">
              <option value="">All severities</option>
              {["critical", "high", "medium", "low"].map((severity) => (
                <option value={severity} key={severity}>{capitalize(severity)}</option>
              ))}
            </select>

            <input
              className="service-filter-input"
              name="service"
              value={filters.service}
              onChange={handleFilterChange}
              placeholder="Service (e.g. Redis)"
              aria-label="Filter by service"
            />

            <select name="sort" value={filters.sort} onChange={handleFilterChange} aria-label="Sort incidents">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          {pageError && <div className="page-error" role="alert">{pageError}</div>}

          <IncidentTable
            incidents={incidents}
            loading={loading}
            statuses={statuses}
            onStatusChange={handleStatusChange}
            onSelectTimeline={setSelectedIncident}
            onEdit={openEditForm}
            onDelete={handleDelete}
          />
        </section>
      </main>

      {formOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="form-title">
            <div className="modal-heading">
              <div>
                <p className="page-title"><h4>INCIDENT MANAGEMENT</h4></p>
                <h2 id="form-title">{editingIncident ? "Edit Incident" : "Create Incident"}</h2>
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

      <TimelineModal
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
      />
    </div>
  );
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
