import { useEffect, useState } from "react";
import CategoryList from "../components/CategoryList.jsx";
import Icon from "../components/Icon.jsx";
import PageHeading from "../components/PageHeading.jsx";
import { apiFetch } from "../services/apiService.js";

// Starter data gives a new ledger useful defaults; users can edit or add more categories later.
const STARTER_CATEGORIES = [
  { name: "Salary", type: "INCOME" },
  { name: "Other income", type: "INCOME" },
  { name: "Housing", type: "EXPENSE" },
  { name: "Groceries", type: "EXPENSE" },
  { name: "Transportation", type: "EXPENSE" },
  { name: "Utilities", type: "EXPENSE" },
  { name: "Healthcare", type: "EXPENSE" },
  { name: "Entertainment", type: "EXPENSE" },
];

function CategoriesPage({ token }) {
  const [categories, setCategories] = useState([]);
  // One form object holds either a new category draft or the existing category being edited.
  const [form, setForm] = useState({ id: "", name: "", type: "EXPENSE" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingStarterCategories, setCreatingStarterCategories] =
    useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    // Every create, edit, and delete operation finishes by reloading this shared server list.
    try {
      const result = await apiFetch("/categories", token);
      setCategories(result || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, [token]);

  async function createStarterCategories() {
    if (categories.length || creatingStarterCategories) return;
    setCreatingStarterCategories(true);
    setError("");
    setNotice("");
    try {
      const results = await Promise.allSettled(
        STARTER_CATEGORIES.map((category) =>
          apiFetch("/categories", token, {
            method: "POST",
            body: JSON.stringify(category),
          }),
        ),
      );
      const created = results.filter(
        (result) => result.status === "fulfilled",
      ).length;
      await refresh();
      if (created === STARTER_CATEGORIES.length)
        setNotice(
          "Starter personal finance categories created. You can rename or add to them at any time.",
        );
      else if (created > 0)
        setNotice(
          `${created} starter categories created. Review the list and add any missing categories.`,
        );
      else
        setError(
          "Starter categories could not be created. Check the API connection and try again.",
        );
    } finally {
      setCreatingStarterCategories(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = { name: form.name.trim(), type: form.type };
      if (form.id)
        await apiFetch(`/categories/${form.id}`, token, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      else
        await apiFetch("/categories", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      setNotice(form.id ? "Category updated." : "Category created.");
      setForm({ id: "", name: "", type: "EXPENSE" });
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to save category.");
    } finally {
      setSaving(false);
    }
  }
  async function deleteCategory(category) {
    if (
      !window.confirm(
        `Delete “${category.name}”? Categories with transactions or budgets may not be deletable.`,
      )
    )
      return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/categories/${category.id}`, token, { method: "DELETE" });
      setNotice(`${category.name} deleted.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete category.");
    }
  }
  const incomeCategories = categories.filter(
    (category) => category.type === "INCOME",
  );
  const expenseCategories = categories.filter(
    (category) => category.type === "EXPENSE",
  );

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="LEDGER STRUCTURE"
        title="Categories"
        description="Give every transaction a consistent place in your personal ledger."
        actions={
          !loading && categories.length === 0 && !error ? (
            <button
              type="button"
              className="button button-secondary"
              onClick={createStarterCategories}
              disabled={creatingStarterCategories}
            >
              <Icon name="spark" size={16} />
              {creatingStarterCategories
                ? "Creating…"
                : "Add starter categories"}
            </button>
          ) : null
        }
      />
      {notice && (
        <div className="success-alert" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="inline-alert page-alert" role="alert">
          {error}
        </div>
      )}
      <div className="category-management-grid">
        <section className="panel category-editor">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">CUSTOMIZE YOUR LEDGER</span>
              <h2>{form.id ? "Edit category" : "Create a category"}</h2>
              <p>Use categories to understand your income and spending.</p>
            </div>
            <span className="panel-heading-icon">
              <Icon name="categories" size={19} />
            </span>
          </div>
          <form className="category-form" onSubmit={handleSubmit}>
            <label>
              Category name
              <input
                type="text"
                maxLength="60"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="e.g. Subscriptions"
                required
              />
            </label>
            <label>
              Category type
              <select
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value })
                }
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
              </select>
            </label>
            <p className="field-help">
              A category’s type should match the kind of transaction it
              describes.
            </p>
            <div className="form-actions">
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setForm({ id: "", name: "", type: "EXPENSE" })}
              >
                Reset
              </button>
              <button
                className="button button-primary"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving…"
                  : form.id
                    ? "Save category"
                    : "Create category"}
              </button>
            </div>
          </form>
        </section>
        <section className="panel category-guide">
          <span className="eyebrow">A PRACTICAL STARTING POINT</span>
          <h2>Set up a useful chart of categories</h2>
          <p>
            A little structure goes a long way. Keep names consistent and
            specific enough to make reports useful.
          </p>
          <div className="guide-list">
            <div>
              <span className="guide-dot guide-income" />
              <span>
                <strong>Income</strong>
                <small>Client payments, product sales, consulting</small>
              </span>
            </div>
            <div>
              <span className="guide-dot guide-expense" />
              <span>
                <strong>Operating costs</strong>
                <small>Payroll, rent, software, marketing, travel</small>
              </span>
            </div>
            <div>
              <span className="guide-dot guide-neutral" />
              <span>
                <strong>Review monthly</strong>
                <small>
                  Merge duplicates and archive unused categories carefully
                </small>
              </span>
            </div>
          </div>
        </section>
      </div>
      <div className="category-columns">
        <CategoryList
          title="Income categories"
          subtitle={`${incomeCategories.length} categories`}
          type="INCOME"
          categories={incomeCategories}
          loading={loading}
          onEdit={(category) => {
            setForm({
              id: category.id,
              name: category.name,
              type: category.type,
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={deleteCategory}
        />
        <CategoryList
          title="Expense categories"
          subtitle={`${expenseCategories.length} categories`}
          type="EXPENSE"
          categories={expenseCategories}
          loading={loading}
          onEdit={(category) => {
            setForm({
              id: category.id,
              name: category.name,
              type: category.type,
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={deleteCategory}
        />
      </div>
    </div>
  );
}

export default CategoriesPage;
