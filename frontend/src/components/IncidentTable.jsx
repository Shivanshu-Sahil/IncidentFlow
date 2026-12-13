import { capitalize, formatDate } from "../utils/formatters";

function IncidentTable({
  incidents,
  loading,
  statuses,
  onStatusChange,
  onSelectTimeline,
  onEdit,
  onDelete,
}) {
  return (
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
                  <span className="service-badge">
                    {incident.service || "General"}
                  </span>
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
                    onChange={(event) =>
                      onStatusChange(incident, event.target.value)
                    }
                    aria-label={`Change status for ${incident.title}`}
                  >
                    {statuses.map((status) => (
                      <option value={status} key={status}>
                        {capitalize(status)}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{incident.owner || "Unassigned"}</td>
                <td className="date-cell">{formatDate(incident.createdAt)}</td>
                <td>
                  <div className="row-actions">
                    <button
                      className="text-button"
                      onClick={() => onSelectTimeline(incident)}
                    >
                      Timeline
                    </button>
                    <button
                      className="text-button"
                      onClick={() => onEdit(incident)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-button danger-text"
                      onClick={() => onDelete(incident)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default IncidentTable;
