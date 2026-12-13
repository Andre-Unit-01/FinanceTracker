import Icon from "./Icon.jsx";

function EmptyState({ icon = "grid", title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon name={icon} size={23} />
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export default EmptyState;
