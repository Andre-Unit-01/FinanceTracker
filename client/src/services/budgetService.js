// General personal-budget starting points; adjust them to fit your own needs.
const suggestedPercentages = Object.freeze({
  housing: 0.3,
  rent: 0.3,
  mortgage: 0.3,
  groceries: 0.12,
  food: 0.12,
  utilities: 0.08,
  transportation: 0.1,
  healthcare: 0.08,
  insurance: 0.05,
  debt: 0.1,
  entertainment: 0.05,
  subscriptions: 0.03,
  savings: 0.2,
  personal: 0.05,
});

// Pure domain helpers keep percentage rules out of React components. They return values only; they do not call the API.
export const getSuggestedBudgetAmount = (categoryName, income) => {
  const categoryKey = String(categoryName || "").toLowerCase();
  const match = Object.entries(suggestedPercentages).find(([name]) =>
    categoryKey.includes(name),
  );
  return match ? Math.round(Number(income || 0) * match[1] * 100) / 100 : null;
};

// A 10% savings target is a starting point, not financial advice.
export const getSuggestedSavingsTarget = (income) =>
  Math.round(Number(income || 0) * 0.1 * 100) / 100;
