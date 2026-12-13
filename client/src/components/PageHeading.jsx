function PageHeading({ eyebrow, title, description, actions }) {
  // Presentational props let each page keep the same heading structure without duplicating markup.
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="page-heading-actions">{actions}</div>}
    </div>
  );
}

export default PageHeading;
