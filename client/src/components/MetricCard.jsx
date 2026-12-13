import Icon from "./Icon.jsx";

function MetricCard({ icon, label, value, caption, tone, loading, progress }) {
  // A small reusable presentational component receives data through props and owns only its card markup.
  return (
    <section className="metric-card">
      <div className={`metric-icon metric-icon-${tone}`}>
        <Icon name={icon} size={19} />
      </div>
      <span className="metric-label">{label}</span>
      {loading ? (
        <div className="metric-skeleton" />
      ) : (
        <>
          <strong className="metric-value">{value}</strong>
          <div className="metric-caption">{caption}</div>
          {progress !== undefined && (
            <div className="metric-progress">
              <span style={{ width: `${progress}%` }} />
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default MetricCard;
