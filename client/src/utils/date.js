// Keep form dates in the local calendar format that HTML date inputs expect.
const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

// Display API date strings consistently, while safely handling missing or invalid dates.
const formatDate = (
  value,
  options = { month: "short", day: "numeric", year: "numeric" },
) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, options);
};

const monthName = (year, month) =>
  new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "short",
  });

export { todayInput, formatDate, monthName };
