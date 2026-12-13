import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CashFlowChart from "../components/CashFlowChart.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Icon from "../components/Icon.jsx";
import MetricCard from "../components/MetricCard.jsx";
import PageHeading from "../components/PageHeading.jsx";
import SpendingCategoryChart from "../components/SpendingCategoryChart.jsx";
import { apiFetch } from "../services/apiService.js";
import { formatDate } from "../utils/date.js";
import { formatMoney } from "../utils/formatting.js";

function DashboardPage({ token }) {
  // Each state value controls a separate part of the page: chart data, recent rows, loading, or errors.
  const now = new Date();
  const [months, setMonths] = useState([]);
  const [recent, setRecent] = useState([]);
  const [categoryCount, setCategoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  useEffect(() => {
    // This effect runs after mount and whenever the token or displayed month changes.
    // The cancellation flag prevents an old in-flight request from updating state after navigation.
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      const periods = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(year, month - 1 - (5 - index), 1);
        return { year: date.getFullYear(), month: date.getMonth() + 1 };
      });
      try {
        // apiFetch is the page-level API call. Promise.all starts several independent requests together.
        const [analytics, transactionPayload, categoryPayload] =
          await Promise.all([
            Promise.all(
              periods.map((period) =>
                apiFetch(
                  `/analytics/monthly?year=${period.year}&month=${period.month}`,
                  token,
                ),
              ),
            ),
            apiFetch(
              "/transactions?page=1&limit=6&sortBy=transactionDate&sortOrder=desc",
              token,
            ),
            apiFetch("/categories", token),
          ]);
        if (!cancelled) {
          // API payloads become display state here: chart rows, recent transactions, and category count.
          setMonths(
            analytics.map((item, index) => ({ ...item, ...periods[index] })),
          );
          setRecent(transactionPayload.data || []);
          setCategoryCount((categoryPayload || []).length);
        }
      } catch (requestError) {
        if (!cancelled)
          setError(
            requestError.message || "Unable to load the finance overview.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [token, month, year]);

  const current = months[months.length - 1] || {
    income: 0,
    expenses: 0,
    net: 0,
    byCategory: [],
    budgetStatus: [],
  };
  const previous = months[months.length - 2] || {
    income: 0,
    expenses: 0,
    net: 0,
    byCategory: [],
    budgetStatus: [],
  };
  const budgetRows = current.budgetStatus.map((item) => ({
    ...item,
    percentageUsed:
      Number(item.budget) > 0
        ? Math.round((Number(item.spent || 0) / Number(item.budget)) * 100)
        : Number(item.spent || 0) > 0
          ? 100
          : 0,
  }));
  const totalBudget = budgetRows.reduce(
    (sum, item) => sum + Number(item.budget || 0),
    0,
  );
  const totalBudgetSpent = budgetRows.reduce(
    (sum, item) => sum + Number(item.spent || 0),
    0,
  );
  const budgetPercent =
    totalBudget > 0 ? Math.round((totalBudgetSpent / totalBudget) * 100) : 0;
  const categories = [...(current.byCategory || [])]
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5);

  const changeText = (value, base, positiveIsGood = true) => {
    if (!base) return "No prior-month baseline";
    const percent = ((value - base) / Math.abs(base)) * 100;
    const improved = positiveIsGood ? percent >= 0 : percent <= 0;
    return (
      <span className={improved ? "change-positive" : "change-negative"}>
        {percent >= 0 ? "+" : ""}
        {percent.toFixed(1)}% <span>vs. last month</span>
      </span>
    );
  };

  // Conditional rendering chooses loading placeholders, data panels, or empty states from the current state.
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="PERSONAL OVERVIEW"
        title="Your finances, at a glance"
        description={`Here’s your financial snapshot for ${now.toLocaleDateString(undefined, { month: "long", year: "numeric" })}.`}
        actions={
          <Link to="/transactions" className="button button-primary">
            <Icon name="plus" size={16} />
            Add transaction
          </Link>
        }
      />
      {error && (
        <div className="inline-alert page-alert" role="alert">
          {error}
          <span> Make sure the API and database are running.</span>
        </div>
      )}
      <div className="metric-grid">
        <MetricCard
          icon="arrowUp"
          label="Total income"
          value={formatMoney(current.income)}
          caption={changeText(
            Number(current.income || 0),
            Number(previous.income || 0),
            true,
          )}
          tone="green"
          loading={loading}
        />
        <MetricCard
          icon="arrowDown"
          label="Total spending"
          value={formatMoney(current.expenses)}
          caption={changeText(
            Number(current.expenses || 0),
            Number(previous.expenses || 0),
            false,
          )}
          tone="orange"
          loading={loading}
        />
        <MetricCard
          icon="wallet"
          label="Net cash flow"
          value={formatMoney(current.net)}
          caption={
            <span
              className={
                Number(current.net) >= 0 ? "change-positive" : "change-negative"
              }
            >
              {Number(current.net) >= 0
                ? "Positive balance"
                : "Negative balance"}{" "}
              <span>this month</span>
            </span>
          }
          tone="blue"
          loading={loading}
        />
        <MetricCard
          icon="budget"
          label="Budget utilized"
          value={`${budgetPercent}%`}
          caption={
            totalBudget ? (
              <span className="neutral-caption">
                {formatMoney(totalBudgetSpent)} of {formatMoney(totalBudget)}{" "}
                planned
              </span>
            ) : (
              <span className="neutral-caption">No monthly budgets set</span>
            )
          }
          tone="violet"
          loading={loading}
          progress={totalBudget ? Math.min(budgetPercent, 100) : 0}
        />
      </div>
      <div className="dashboard-grid dashboard-grid-primary">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">CASH FLOW</span>
              <h2>Income & expenses</h2>
              <p>Monthly movement across the last six months</p>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-dot revenue-dot" />
                Income
              </span>
              <span>
                <i className="legend-dot expense-dot" />
                Expenses
              </span>
            </div>
          </div>
          {loading ? (
            <div className="chart-skeleton" />
          ) : (
            <CashFlowChart data={months} />
          )}
        </section>
        <section className="panel category-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">WHERE IT GOES</span>
              <h2>Expense breakdown</h2>
              <p>Largest expense categories this month</p>
            </div>
            <Link className="text-link" to="/categories">
              Manage <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="list-skeleton" />
          ) : categories.length ? (
            <SpendingCategoryChart data={categories} />
          ) : (
            <EmptyState
              icon="categories"
              title="No expenses to break down"
              text="Once you record expenses, your top categories will appear here."
              action={
                <Link to="/transactions" className="text-link">
                  Record an expense <Icon name="arrowRight" size={14} />
                </Link>
              }
            />
          )}
        </section>
      </div>
      <div className="dashboard-grid dashboard-grid-secondary">
        <section className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">LATEST ACTIVITY</span>
              <h2>Recent transactions</h2>
              <p>Your latest money movements</p>
            </div>
            <Link className="text-link" to="/transactions">
              View all <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="table-skeleton" />
          ) : recent.length ? (
            <div className="recent-table-wrap">
              <table className="recent-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span
                          className={`transaction-icon ${item.type === "INCOME" ? "income" : "expense"}`}
                        >
                          <Icon
                            name={
                              item.type === "INCOME" ? "arrowDown" : "arrowUp"
                            }
                            size={16}
                          />
                        </span>
                        <span className="recent-description">
                          <strong>{item.description}</strong>
                          <small>
                            {item.category?.name || "Uncategorized"}
                          </small>
                        </span>
                      </td>
                      <td>
                        {formatDate(item.transactionDate, {
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td>
                        <strong
                          className={
                            item.type === "INCOME"
                              ? "amount-income"
                              : "amount-expense"
                          }
                        >
                          {item.type === "INCOME" ? "+" : "−"}
                          {formatMoney(item.amount)}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="transactions"
              title="Your activity starts here"
              text={
                categoryCount === 0
                  ? "Set up income and expense categories first, then record your first transaction."
                  : "Record your first transaction to begin tracking your finances."
              }
              action={
                categoryCount === 0 ? (
                  <Link to="/categories" className="button button-secondary">
                    Set up categories <Icon name="arrowRight" size={15} />
                  </Link>
                ) : (
                  <Link to="/transactions" className="button button-secondary">
                    Add first transaction <Icon name="arrowRight" size={15} />
                  </Link>
                )
              }
            />
          )}
        </section>
        <section className="panel budget-snapshot-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SPENDING CONTROL</span>
              <h2>Budget snapshot</h2>
              <p>Planned spend compared with actuals</p>
            </div>
            <Link className="text-link" to="/budgets">
              Details <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          {loading ? (
            <div className="list-skeleton" />
          ) : current.budgetStatus.length ? (
            <div className="budget-snapshot-list">
              {[...current.budgetStatus]
                .sort(
                  (a, b) =>
                    Number(b.percentageUsed || 0) -
                    Number(a.percentageUsed || 0),
                )
                .slice(0, 4)
                .map((item) => (
                  <div className="budget-snapshot-row" key={item.category}>
                    <div className="budget-snapshot-meta">
                      <strong>{item.category}</strong>
                      <span>{Number(item.percentageUsed || 0)}%</span>
                    </div>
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
                    <div className="budget-snapshot-amounts">
                      <span>{formatMoney(item.spent)} spent</span>
                      <span>of {formatMoney(item.budget)}</span>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <EmptyState
              icon="budget"
              title="Build your budget"
              text="Set category limits and monthly targets to see how actual spending compares to plan."
              action={
                <Link to="/budgets" className="text-link">
                  Open budget planner <Icon name="arrowRight" size={14} />
                </Link>
              }
            />
          )}
          {totalBudget > 0 && (
            <div className="budget-total-foot">
              <span>Total allocated</span>
              <strong>{formatMoney(totalBudget)}</strong>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default DashboardPage;
