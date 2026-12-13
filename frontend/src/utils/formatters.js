export function formatDate(value) {
  if (!value) return "Unknown date";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function capitalize(value = "") {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
