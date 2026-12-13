import { formatDate } from "../utils/formatters";

function TimelineModal({ incident, onClose }) {
  if (!incident) {
    return null;
  }

  const timelineEntries = incident.activityLog
    ? [...incident.activityLog].sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      )
    : [];

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal-card timeline-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="timeline-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">INCIDENT ACTIVITY</p>
            <h2 id="timeline-title">Incident Timeline</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <h3 className="timeline-incident-title">{incident.title}</h3>
        <p className="timeline-description">{incident.description}</p>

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
  );
}

export default TimelineModal;
