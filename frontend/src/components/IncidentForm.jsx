import { useState } from "react";

const emptyForm = {
  title: "",
  description: "",
  severity: "medium",
  owner: "",
  service: "",
};

function getInitialFormState(editingIncident) {
  if (!editingIncident) {
    return emptyForm;
  }

  return {
    title: editingIncident.title || "",
    description: editingIncident.description || "",
    severity: editingIncident.severity || "medium",
    owner: editingIncident.owner || "",
    service: editingIncident.service || "",
  };
}

function IncidentForm({ editingIncident, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(() => getInitialFormState(editingIncident));
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.title.trim() || !form.description.trim()) {
      setError("Title and description are required.");
      return;
    }

    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        severity: form.severity,
        owner: form.owner.trim(),
        service: form.service.trim(),
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save this incident. Please try again."
      );
    }
  };

  return (
    <form className="incident-form" onSubmit={handleSubmit}>
      {error && <div className="form-error" role="alert">{error}</div>}

      <label>
        <span>
          Title <span className="required">*</span>
        </span>
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="e.g. Authentication service unavailable"
          maxLength={120}
          required
        />
      </label>

      <label>
        <span>
          Description <span className="required">*</span>
        </span>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Describe the issue and its impact..."
          rows={4}
          required
        />
      </label>

      <div className="form-row">
        <label>
          Severity
          <select name="severity" value={form.severity} onChange={handleChange}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </label>

        <label>
          Service
          <input
            name="service"
            value={form.service}
            onChange={handleChange}
            placeholder="e.g. Auth-API"
          />
        </label>
      </div>

      <label>
        Owner
        <input
          name="owner"
          value={form.owner}
          onChange={handleChange}
          placeholder="Assign an owner"
        />
      </label>

      <div className="form-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? "Saving..." : editingIncident ? "Save changes" : "Create incident"}
        </button>
      </div>
    </form>
  );
}

export default IncidentForm;
