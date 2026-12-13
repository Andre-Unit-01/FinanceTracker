import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { apiFetch } from '../services/apiService.js';
import { formatDate, todayInput } from '../utils/date.js';
import { formatMoney } from '../utils/formatting.js';

function TransactionsPage({ token }) {
  // Page state separates server data (transactions/categories) from form drafts and UI feedback.
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ type: '', categoryId: '', startDate: '', endDate: '', sortBy: 'transactionDate', sortOrder: 'desc' });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [form, setForm] = useState({ id: '', amount: '', type: 'EXPENSE', categoryId: '', description: '', transactionDate: todayInput() });
  const [formOpen, setFormOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const queryString = useMemo(() => {
    // useMemo rebuilds the API query only when filters or pagination change.
    const params = new URLSearchParams({ page: String(pagination.page), limit: String(pagination.limit), sortBy: filters.sortBy, sortOrder: filters.sortOrder });
    if (filters.type) params.set('type', filters.type);
    if (filters.categoryId) params.set('categoryId', filters.categoryId);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    return params.toString();
  }, [filters, pagination.page, pagination.limit]);

  async function loadCategories() {
    const result = await apiFetch('/categories', token);
    setCategories(result || []);
  }
  async function loadTransactions() {
    setLoading(true);
    try {
      // The response supplies both the visible page rows and pagination metadata.
      const payload = await apiFetch(`/transactions?${queryString}`, token);
      setTransactions(payload.data || []);
      setPagination((previous) => ({ ...previous, ...(payload.pagination || {}) }));
    } catch (requestError) {
      setError(requestError.message || 'Unable to load transactions.');
    } finally { setLoading(false); }
  }

  useEffect(() => { loadCategories().catch((requestError) => setError(requestError.message)); }, [token]);
  useEffect(() => { loadTransactions(); }, [token, queryString]);
  useEffect(() => { if (new URLSearchParams(location.search).get('new') === '1') setFormOpen(true); }, [location.search]);
  useEffect(() => {
    if (!form.categoryId) {
      const firstCategory = categories.find((category) => category.type === form.type);
      if (firstCategory) setForm((previous) => ({ ...previous, categoryId: firstCategory.id }));
    }
  }, [categories, form.type, form.categoryId]);

  function updateFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setPagination((previous) => ({ ...previous, page: 1 }));
  }
  function resetForm() {
    setForm({ id: '', amount: '', type: 'EXPENSE', categoryId: categories.find((category) => category.type === 'EXPENSE')?.id || '', description: '', transactionDate: todayInput() });
    setError('');
    setFormOpen(false);
    if (location.search) navigate('/transactions', { replace: true });
  }
  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    try {
      // Convert the controlled form values into an API payload, then choose create or update by form.id.
      const payload = { amount: Number(form.amount), type: form.type, categoryId: form.categoryId, description: form.description.trim(), transactionDate: form.transactionDate };
      if (form.id) await apiFetch(`/transactions/${form.id}`, token, { method: 'PATCH', body: JSON.stringify(payload) });
      else await apiFetch('/transactions', token, { method: 'POST', body: JSON.stringify(payload) });
      setNotice(form.id ? 'Transaction updated.' : 'Transaction recorded.');
      resetForm();
      setPagination((previous) => ({ ...previous, page: 1 }));
      await loadTransactions();
    } catch (requestError) { setError(requestError.message || 'Could not save the transaction.'); }
    finally { setSaving(false); }
  }
  async function removeTransaction(id) {
    if (!window.confirm('Delete this transaction? This action cannot be undone.')) return;
    setError(''); setNotice('');
    try {
      await apiFetch(`/transactions/${id}`, token, { method: 'DELETE' });
      setNotice('Transaction deleted.');
      if (transactions.length === 1 && pagination.page > 1) setPagination((previous) => ({ ...previous, page: previous.page - 1 }));
      else await loadTransactions();
    } catch (requestError) { setError(requestError.message || 'Unable to delete transaction.'); }
  }
  function editTransaction(item) {
    const txDate = new Date(item.transactionDate);
    setForm({ id: item.id, amount: String(item.amount), type: item.type, categoryId: item.categoryId, description: item.description, transactionDate: `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}-${String(txDate.getDate()).padStart(2, '0')}` });
    setFormOpen(true); setError(''); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function exportVisibleRows() {
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const rows = [['Date', 'Description', 'Category', 'Type', 'Amount'], ...transactions.map((item) => [formatDate(item.transactionDate), item.description, item.category?.name || '', item.type, Number(item.amount).toFixed(2)])];
    const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `ledgerly-transactions-page-${pagination.page}.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  const filteredCategories = categories.filter((category) => !filters.type || category.type === filters.type);
  return <div className="page-stack">
    <PageHeading eyebrow="LEDGER" title="Transactions" description="Record, review, and organize your income and spending." actions={<><button className="button button-secondary" type="button" onClick={exportVisibleRows} disabled={!transactions.length}><Icon name="download" size={16} />Export page</button><button className="button button-primary" type="button" onClick={() => { setFormOpen((open) => !open); setError(''); }}><Icon name="plus" size={16} />New transaction</button></>} />
    {notice && <div className="success-alert" role="status">{notice}</div>}
    {error && <div className="inline-alert page-alert" role="alert">{error}</div>}
    {formOpen && <section className="panel transaction-form-panel"><div className="panel-heading"><div><span className="eyebrow">{form.id ? 'UPDATE ENTRY' : 'NEW ENTRY'}</span><h2>{form.id ? 'Edit transaction' : 'Add a transaction'}</h2><p>Enter the details and keep your books up to date.</p></div><button type="button" className="icon-button" onClick={resetForm} aria-label="Close form"><Icon name="close" /></button></div><form className="transaction-form" onSubmit={handleSubmit}>
      <label>Transaction type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value, categoryId: '' })}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label>
      <label>Amount (USD)<div className="money-input"><span>$</span><input type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" required /></div></label>
      <label>Category<select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} required><option value="">Select a category</option>{categories.filter((category) => category.type === form.type).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{!categories.some((category) => category.type === form.type) && <small className="field-help">Create a matching category in <Link to="/categories" className="inline-field-link">Categories</Link>.</small>}</label>
      <label>Date<input type="date" value={form.transactionDate} onChange={(event) => setForm({ ...form, transactionDate: event.target.value })} required /></label>
      <label className="form-span-two">Description<input type="text" maxLength="160" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. October website maintenance" required /></label>
      <div className="form-actions form-span-two"><button className="button button-secondary" type="button" onClick={resetForm}>Cancel</button><button className="button button-primary" type="submit" disabled={saving || !categories.some((category) => category.id === form.categoryId && category.type === form.type)}>{saving ? 'Saving…' : form.id ? 'Save changes' : 'Save transaction'}</button></div>
    </form></section>}
    <section className="panel transaction-list-panel"><div className="list-panel-heading"><div><h2>All transactions</h2><p>{pagination.total} records in your ledger</p></div><span className="record-count"><span className="record-count-dot" /> Live ledger</span></div>
      <div className="transaction-filters"><label className="filter-select"><span>Type</span><select value={filters.type} onChange={(event) => { updateFilter('type', event.target.value); updateFilter('categoryId', ''); }}><option value="">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expenses</option></select></label><label className="filter-select"><span>Category</span><select value={filters.categoryId} onChange={(event) => updateFilter('categoryId', event.target.value)}><option value="">All categories</option>{filteredCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="filter-select"><span>From</span><input type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} /></label><label className="filter-select"><span>To</span><input type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} /></label><label className="filter-select filter-sort"><span>Sort by</span><select value={`${filters.sortBy}:${filters.sortOrder}`} onChange={(event) => { const [sortBy, sortOrder] = event.target.value.split(':'); setFilters((previous) => ({ ...previous, sortBy, sortOrder })); setPagination((previous) => ({ ...previous, page: 1 })); }}><option value="transactionDate:desc">Newest first</option><option value="transactionDate:asc">Oldest first</option><option value="amount:desc">Highest amount</option><option value="amount:asc">Lowest amount</option><option value="description:asc">Description A–Z</option></select></label></div>
      {loading ? <div className="table-skeleton" /> : transactions.length ? <><div className="transaction-table-wrap"><table className="transaction-table"><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Type</th><th className="amount-column">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{transactions.map((item) => <tr key={item.id}><td><div className="transaction-cell-main"><span className={`transaction-icon ${item.type === 'INCOME' ? 'income' : 'expense'}`}><Icon name={item.type === 'INCOME' ? 'arrowDown' : 'arrowUp'} size={16} /></span><span><strong>{item.description}</strong><small>Ledger entry</small></span></div></td><td><span className="category-pill">{item.category?.name || 'Uncategorized'}</span></td><td className="date-cell">{formatDate(item.transactionDate, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td><span className={`type-pill ${item.type === 'INCOME' ? 'type-income' : 'type-expense'}`}>{item.type === 'INCOME' ? 'Income' : 'Expense'}</span></td><td className={`amount-column ${item.type === 'INCOME' ? 'amount-income' : 'amount-expense'}`}>{item.type === 'INCOME' ? '+' : '−'}{formatMoney(item.amount)}</td><td><div className="table-actions"><button type="button" className="icon-button action-edit" aria-label={`Edit ${item.description}`} title="Edit" onClick={() => editTransaction(item)}><Icon name="edit" size={16} /></button><button type="button" className="icon-button action-delete" aria-label={`Delete ${item.description}`} title="Delete" onClick={() => removeTransaction(item.id)}><Icon name="trash" size={16} /></button></div></td></tr>)}</tbody></table></div><div className="pagination"><span>Showing <strong>{Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total)}</strong>–<strong>{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong>{pagination.total}</strong></span><div><button type="button" className="button button-secondary pagination-button" disabled={pagination.page <= 1} onClick={() => setPagination((previous) => ({ ...previous, page: previous.page - 1 }))}><Icon name="arrowLeft" size={15} />Previous</button><span className="page-indicator">Page {pagination.page} of {pagination.totalPages}</span><button type="button" className="button button-secondary pagination-button" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination((previous) => ({ ...previous, page: previous.page + 1 }))}>Next<Icon name="arrowRight" size={15} /></button></div></div></> : <EmptyState icon="transactions" title="No transactions found" text={pagination.total ? 'Try adjusting your date range or filters.' : 'Start tracking the money coming into and going out of your personal finances.'} action={<button className="button button-primary" type="button" onClick={() => setFormOpen(true)}><Icon name="plus" size={16} />Add transaction</button>} />}
    </section>
  </div>;
}

export default TransactionsPage;
