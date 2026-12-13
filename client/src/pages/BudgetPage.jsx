import { useEffect, useState } from "react";
import Icon from "../components/Icon.jsx";
import PageHeading from "../components/PageHeading.jsx";
import { apiFetch } from "../services/apiService.js";
import {
  getSuggestedBudgetAmount,
  getSuggestedSavingsTarget,
} from "../services/budgetService.js";
import { formatDate } from "../utils/date.js";
import { formatMoney } from "../utils/formatting.js";

function BudgetPage({ token }) {
  // The selected month determines both the API requests and all monthly form values.
  const [planner, setPlanner] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedDate, setSelectedDate] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [monthlyForm, setMonthlyForm] = useState({
    incomeTarget: "",
    savingsTarget: "",
  });
  const [categoryForm, setCategoryForm] = useState({
    id: "",
    categoryId: "",
    amount: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth() + 1;
  const label = selectedDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  async function refresh() {
    setLoading(true);
    try {
      // These requests serve the two needs of the page: calculated plan data and available categories.
      const [plannerData, categoryData] = await Promise.all([
        apiFetch(`/budgets/planner?year=${year}&month=${month}`, token),
        apiFetch("/categories", token),
      ]);
      setPlanner(plannerData);
      setCategories(categoryData || []);
      setMonthlyForm({
        incomeTarget: plannerData.incomeTarget ?? "",
        savingsTarget: plannerData.savingsTarget ?? "",
      });
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to load budget planner.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, [token, year, month]);

  async function saveMonthly(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch("/budgets/monthly", token, {
        method: "PUT",
        body: JSON.stringify({
          incomeTarget: Number(monthlyForm.incomeTarget || 0),
          savingsTarget: Number(monthlyForm.savingsTarget || 0),
          month,
          year,
        }),
      });
      setNotice("Monthly targets saved.");
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to save monthly targets.");
    } finally {
      setBusy(false);
    }
  }
  async function saveCategory(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        categoryId: categoryForm.categoryId,
        month,
        year,
        amount: Number(categoryForm.amount),
      };
      if (categoryForm.id)
        await apiFetch(`/budgets/${categoryForm.id}`, token, {
          method: "PATCH",
          body: JSON.stringify({ amount: payload.amount }),
        });
      else
        await apiFetch("/budgets", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      setCategoryForm({ id: "", categoryId: "", amount: "" });
      setNotice("Category budget saved.");
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to save category budget.");
    } finally {
      setBusy(false);
    }
  }
  async function removeBudget(id) {
    if (!window.confirm("Remove this category budget?")) return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/budgets/${id}`, token, { method: "DELETE" });
      setNotice("Category budget removed.");
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to remove budget.");
    }
  }
  async function suggestBudget() {
    if (!planner) return;
    // Domain suggestions come from budgetService; apiFetch saves the returned amounts through the API.
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const income = Number(
        monthlyForm.incomeTarget || planner.totalIncome || 0,
      );
      if (income <= 0) {
        setError(
          "Enter an income target or record income before suggesting allocations.",
        );
        setBusy(false);
        return;
      }
      await Promise.all(
        planner.categories.map((item) => {
          const amount = getSuggestedBudgetAmount(item.category, income);
          if (amount === null) return Promise.resolve();
          if (item.id)
            return apiFetch(`/budgets/${item.id}`, token, {
              method: "PATCH",
              body: JSON.stringify({ amount }),
            });
          return apiFetch("/budgets", token, {
            method: "POST",
            body: JSON.stringify({
              categoryId: item.categoryId,
              month,
              year,
              amount,
            }),
          });
        }),
      );
      const savingsTarget = getSuggestedSavingsTarget(income);
      const nextMonthlyForm = { incomeTarget: income, savingsTarget };
      setMonthlyForm(nextMonthlyForm);
      await apiFetch("/budgets/monthly", token, {
        method: "PUT",
        body: JSON.stringify({ ...nextMonthlyForm, month, year }),
      });
      setNotice(
        "Suggested allocations applied. Review the amounts before relying on this plan.",
      );
      await refresh();
    } catch (requestError) {
      setError(requestError.message || "Unable to generate suggested budget.");
    } finally {
      setBusy(false);
    }
  }
  function shiftMonth(offset) {
    setSelectedDate(new Date(year, selectedDate.getMonth() + offset, 1));
    setNotice("");
  }

  const totalBudget =
    planner?.categories?.reduce(
      (sum, item) => sum + Number(item.budget || 0),
      0,
    ) || 0;
  const totalSpent = Number(planner?.totalExpenses || 0);
  const remainingBudget = totalBudget - totalSpent;
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="PLANNING & CONTROL"
        title="Budget planner"
        description="Set monthly goals and keep your spending aligned with your plan."
        actions={
          <div className="month-switcher">
            <button
              type="button"
              className="icon-button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <Icon name="arrowLeft" size={18} />
            </button>
            <strong>{label}</strong>
            <button
              type="button"
              className="icon-button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <Icon name="arrowRight" size={18} />
            </button>
          </div>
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
      {loading && !planner ? (
        <section className="panel loading-panel">Loading budget plan…</section>
      ) : (
        planner && (
          <>
            <section className="budget-overview-card">
              <div className="budget-overview-top">
                <div>
                  <span className="eyebrow eyebrow-light">
                    MONTHLY POSITION
                  </span>
                  <h2>{formatMoney(planner.remaining)}</h2>
                  <p>Net after expenses and planned savings</p>
                </div>
                <div
                  className={`budget-health-badge ${planner.healthStatus === "Over Budget" ? "health-over" : planner.healthStatus === "Near Limit" ? "health-near" : "health-good"}`}
                >
                  <span />
                  {planner.healthStatus}
                </div>
              </div>
              <div className="budget-stat-row">
                <div>
                  <span>Actual income</span>
                  <strong>{formatMoney(planner.totalIncome)}</strong>
                </div>
                <div>
                  <span>Actual expenses</span>
                  <strong>{formatMoney(planner.totalExpenses)}</strong>
                </div>
                <div>
                  <span>Savings goal</span>
                  <strong>{formatMoney(planner.savingsTarget)}</strong>
                </div>
                <div>
                  <span>Available after bills</span>
                  <strong>{formatMoney(planner.availableToSpend)}</strong>
                </div>
              </div>
            </section>
            <div className="budget-planning-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">MONTHLY TARGETS</span>
                    <h2>Set your plan</h2>
                    <p>Targets help you compare plan with actual results.</p>
                  </div>
                  <span className="panel-heading-icon">
                    <Icon name="budget" size={19} />
                  </span>
                </div>
                <form className="budget-target-form" onSubmit={saveMonthly}>
                  <label>
                    Income target
                    <div className="money-input">
                      <span>$</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={monthlyForm.incomeTarget}
                        onChange={(event) =>
                          setMonthlyForm({
                            ...monthlyForm,
                            incomeTarget: event.target.value,
                          })
                        }
                        placeholder="0.00"
                      />
                    </div>
                  </label>
                  <label>
                    Savings target
                    <div className="money-input">
                      <span>$</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={monthlyForm.savingsTarget}
                        onChange={(event) =>
                          setMonthlyForm({
                            ...monthlyForm,
                            savingsTarget: event.target.value,
                          })
                        }
                        placeholder="0.00"
                      />
                    </div>
                  </label>
                  <button
                    type="submit"
                    className="button button-primary"
                    disabled={busy}
                  >
                    Save targets
                  </button>
                </form>
                <div className="plan-assignment">
                  <div>
                    <span>Budget assigned</span>
                    <strong>{formatMoney(planner.totalAssigned)}</strong>
                  </div>
                  <div>
                    <span>Unallocated</span>
                    <strong
                      className={
                        Number(planner.unassigned) < 0 ? "amount-expense" : ""
                      }
                    >
                      {formatMoney(planner.unassigned)}
                    </strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="button button-secondary suggestion-button"
                  onClick={suggestBudget}
                  disabled={busy}
                >
                  <Icon name="spark" size={16} />
                  {busy ? "Applying…" : "Suggest allocations"}
                </button>
                <p className="field-help">
                  Suggestions are a starting point based on category names, not
                  professional financial advice.
                </p>
              </section>
              <section className="panel budget-at-a-glance">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">BUDGET PULSE</span>
                    <h2>Spending at a glance</h2>
                    <p>Expense budgets and actual spending for the month.</p>
                  </div>
                </div>
                <div className="budget-pulse-main">
                  <div
                    className="budget-pulse-chart"
                    style={{
                      "--pulse-percent": `${totalBudget > 0 ? Math.max(0, Math.min(100, (totalSpent / totalBudget) * 100)) : 0}%`,
                    }}
                  >
                    <div>
                      <strong>
                        {totalBudget > 0
                          ? `${Math.round((totalSpent / totalBudget) * 100)}%`
                          : "—"}
                      </strong>
                      <small>used</small>
                    </div>
                  </div>
                  <div className="budget-pulse-copy">
                    <span>Actual spend</span>
                    <strong>{formatMoney(totalSpent)}</strong>
                    <span>Budget allocation</span>
                    <strong>{formatMoney(totalBudget)}</strong>
                    <span>Remaining allocation</span>
                    <strong
                      className={
                        remainingBudget < 0 ? "amount-expense" : "amount-income"
                      }
                    >
                      {formatMoney(remainingBudget)}
                    </strong>
                  </div>
                </div>
                <div className="budget-pulse-note">
                  <span className="note-dot" />
                  <span>
                    {totalBudget
                      ? remainingBudget < 0
                        ? "Actual expenses have exceeded the current category budget allocation."
                        : "Your total actual expenses are within your current category allocation."
                      : "Add category budgets to track spending against a plan."}
                  </span>
                </div>
              </section>
            </div>
            <section className="panel budget-category-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PLANNED VS. ACTUAL</span>
                  <h2>Category budgets</h2>
                  <p>Set a monthly limit for each expense category.</p>
                </div>
                <span className="record-count">
                  <span className="record-count-dot" />
                  {planner.categories.length} categories
                </span>
              </div>
              <form className="budget-category-form" onSubmit={saveCategory}>
                <label>
                  Expense category
                  <select
                    value={categoryForm.categoryId}
                    onChange={(event) =>
                      setCategoryForm({
                        ...categoryForm,
                        categoryId: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select category</option>
                    {categories
                      .filter((category) => category.type === "EXPENSE")
                      .map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Monthly allocation
                  <div className="money-input">
                    <span>$</span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={categoryForm.amount}
                      onChange={(event) =>
                        setCategoryForm({
                          ...categoryForm,
                          amount: event.target.value,
                        })
                      }
                      placeholder="0.00"
                      required
                    />
                  </div>
                </label>
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={busy || !categoryForm.categoryId}
                >
                  {categoryForm.id ? "Save allocation" : "Add allocation"}
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() =>
                    setCategoryForm({ id: "", categoryId: "", amount: "" })
                  }
                >
                  Clear
                </button>
              </form>
              <div className="budget-category-list">
                {planner.categories.length ? (
                  planner.categories.map((item) => (
                    <div className="budget-category-row" key={item.categoryId}>
                      <div className="budget-category-identity">
                        <span className="category-symbol category-symbol-expense">
                          <Icon name="budget" size={16} />
                        </span>
                        <span>
                          <strong>{item.category}</strong>
                          <small>
                            {Number(item.percentageUsed || 0)}% of budget used
                          </small>
                        </span>
                      </div>
                      <div className="budget-row-amounts">
                        <strong>{formatMoney(item.spent)}</strong>
                        <span>of {formatMoney(item.budget)}</span>
                      </div>
                      <div className="budget-row-progress">
                        <div className="bar-track budget-track">
                          <span
                            className={
                              Number(item.percentageUsed) >= 100
                                ? "over"
                                : Number(item.percentageUsed) >= 80
                                  ? "near"
                                  : ""
                            }
                            style={{
                              width: `${Math.min(Number(item.percentageUsed || 0), 100)}%`,
                            }}
                          />
                        </div>
                        <small
                          className={item.remaining < 0 ? "amount-expense" : ""}
                        >
                          {item.remaining < 0
                            ? `${formatMoney(Math.abs(item.remaining))} over`
                            : `${formatMoney(item.remaining)} left`}
                        </small>
                      </div>
                      <span
                        className={`status-badge ${item.status === "Over Budget" ? "status-over" : item.status === "Near Limit" ? "status-near" : "status-good"}`}
                      >
                        {item.status}
                      </span>
                      <div className="table-actions">
                        {item.id ? (
                          <>
                            <button
                              type="button"
                              className="icon-button action-edit"
                              title="Edit allocation"
                              aria-label={`Edit ${item.category} allocation`}
                              onClick={() =>
                                setCategoryForm({
                                  id: item.id,
                                  categoryId: item.categoryId,
                                  amount: String(item.budget),
                                })
                              }
                            >
                              <Icon name="edit" size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-button action-delete"
                              title="Delete allocation"
                              aria-label={`Delete ${item.category} allocation`}
                              onClick={() => removeBudget(item.id)}
                            >
                              <Icon name="trash" size={16} />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="button button-secondary assign-button"
                            onClick={() =>
                              setCategoryForm({
                                id: "",
                                categoryId: item.categoryId,
                                amount: "",
                              })
                            }
                          >
                            Assign
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="small-empty">
                    No expense categories have been created yet. Add categories
                    before setting allocations.
                  </div>
                )}
              </div>
            </section>
            <section className="panel upcoming-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">UPCOMING COMMITMENTS</span>
                  <h2>Scheduled expenses</h2>
                  <p>Expense entries dated later in the selected month.</p>
                </div>
                <div className="upcoming-total">
                  <span>Recorded ahead</span>
                  <strong>{formatMoney(planner.upcomingBills)}</strong>
                </div>
              </div>
              {planner.upcomingTransactions.length ? (
                <div className="upcoming-list">
                  {planner.upcomingTransactions.map((bill, index) => (
                    <div
                      className="upcoming-row"
                      key={`${bill.description}-${bill.dueDate}-${index}`}
                    >
                      <span className="upcoming-calendar">
                        <Icon name="calendar" size={17} />
                      </span>
                      <span className="upcoming-description">
                        <strong>{bill.description}</strong>
                        <small>
                          {bill.category} · {formatDate(bill.dueDate)}
                        </small>
                      </span>
                      <strong className="amount-expense">
                        −{formatMoney(bill.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="small-empty">
                  No future-dated expenses in this month. Add a dated
                  transaction to plan around an upcoming commitment.
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}

export default BudgetPage;
