import Icon from "./Icon.jsx";

function CategoryList({
  title,
  subtitle,
  type,
  categories,
  loading,
  onEdit,
  onDelete,
}) {
  return (
    <section className="panel category-list-panel">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span
          className={`type-pill ${type === "INCOME" ? "type-income" : "type-expense"}`}
        >
          {type === "INCOME" ? "Inflow" : "Outflow"}
        </span>
      </div>
      {loading ? (
        <div className="list-skeleton" />
      ) : categories.length ? (
        <div className="managed-category-list">
          {categories.map((category) => (
            <div className="managed-category-row" key={category.id}>
              <span
                className={`category-symbol ${type === "INCOME" ? "category-symbol-income" : "category-symbol-expense"}`}
              >
                <Icon
                  name={type === "INCOME" ? "arrowDown" : "arrowUp"}
                  size={16}
                />
              </span>
              <span className="managed-category-name">
                <strong>{category.name}</strong>
                <small>{type === "INCOME" ? "Income source" : "Expense"}</small>
              </span>
              <div className="table-actions">
                <button
                  type="button"
                  className="icon-button action-edit"
                  onClick={() => onEdit(category)}
                  title="Edit category"
                  aria-label={`Edit ${category.name}`}
                >
                  <Icon name="edit" size={16} />
                </button>
                <button
                  type="button"
                  className="icon-button action-delete"
                  onClick={() => onDelete(category)}
                  title="Delete category"
                  aria-label={`Delete ${category.name}`}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="small-empty">
          No {type.toLowerCase()} categories yet.
        </div>
      )}
    </section>
  );
}

export default CategoryList;
