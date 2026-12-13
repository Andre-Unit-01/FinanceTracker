import prisma from "../src/lib/prisma.js";

// This script creates sample dashboard data for local development.
// WARNING: it deletes existing finance data in the configured database first.
// The bcrypt hash below matches the demo password "secret123"; the plain password is never stored.
const passwordHash =
  "$2b$12$2afB.UZZrtsHmwEk2gjUSeVaPZ0UurxRKBQ7w82raD6cTrmyfhu/C";

// Keep sample dates within the current month, including for shorter months.
function dateInCurrentMonth(day) {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    Math.min(day, lastDay),
    12,
    0,
    0,
  );
}

async function main() {
  // Clear child records before their parent records to respect foreign-key relations.
  await prisma.transaction.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const demo = await prisma.user.create({
    data: { username: "demo", passwordHash },
  });

  // Create starter income and expense categories for the demo workspace.
  const categoryDefinitions = [
    ["Salary", "INCOME"],
    ["Freelance income", "INCOME"],
    ["Other income", "INCOME"],
    ["Housing", "EXPENSE"],
    ["Groceries", "EXPENSE"],
    ["Transportation", "EXPENSE"],
    ["Utilities", "EXPENSE"],
    ["Healthcare", "EXPENSE"],
    ["Insurance", "EXPENSE"],
    ["Entertainment", "EXPENSE"],
    ["Subscriptions", "EXPENSE"],
    ["Personal care", "EXPENSE"],
  ];
  const categoryRows = await Promise.all(
    categoryDefinitions.map(([name, type]) =>
      prisma.category.create({ data: { userId: demo.id, name, type } }),
    ),
  );
  const categoryIds = Object.fromEntries(
    categoryRows.map((category) => [category.name, category.id]),
  );

  // These example transactions populate the overview and spending charts.
  const transactions = [
    {
      day: 2,
      category: "Housing",
      amount: 1250,
      type: "EXPENSE",
      description: "Monthly rent",
    },
    {
      day: 3,
      category: "Salary",
      amount: 4200,
      type: "INCOME",
      description: "Monthly paycheck",
    },
    {
      day: 4,
      category: "Utilities",
      amount: 214.75,
      type: "EXPENSE",
      description: "Electricity and internet",
    },
    {
      day: 7,
      category: "Groceries",
      amount: 185,
      type: "EXPENSE",
      description: "Weekly groceries",
    },
    {
      day: 9,
      category: "Freelance income",
      amount: 800,
      type: "INCOME",
      description: "Design project payment",
    },
    {
      day: 12,
      category: "Transportation",
      amount: 85,
      type: "EXPENSE",
      description: "Transit pass",
    },
    {
      day: 15,
      category: "Insurance",
      amount: 172.5,
      type: "EXPENSE",
      description: "Monthly insurance premium",
    },
    {
      day: 17,
      category: "Healthcare",
      amount: 75,
      type: "EXPENSE",
      description: "Prescription and co-pay",
    },
    {
      day: 19,
      category: "Personal care",
      amount: 46.4,
      type: "EXPENSE",
      description: "Personal care items",
    },
    {
      day: 22,
      category: "Salary",
      amount: 4200,
      type: "INCOME",
      description: "Second paycheck",
    },
    {
      day: 24,
      category: "Entertainment",
      amount: 46.2,
      type: "EXPENSE",
      description: "Movie night",
    },
    {
      day: 29,
      category: "Subscriptions",
      amount: 32,
      type: "EXPENSE",
      description: "Monthly subscriptions",
    },
  ];

  await prisma.transaction.createMany({
    data: transactions.map((item) => ({
      userId: demo.id,
      categoryId: categoryIds[item.category],
      amount: item.amount,
      type: item.type,
      description: item.description,
      transactionDate: dateInCurrentMonth(item.day),
    })),
  });

  const currentDate = new Date();
  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();
  const allocations = [
    ["Housing", 1300],
    ["Groceries", 500],
    ["Transportation", 250],
    ["Utilities", 300],
    ["Healthcare", 200],
    ["Insurance", 220],
    ["Entertainment", 200],
    ["Subscriptions", 100],
    ["Personal care", 120],
  ];

  // Attach each planned amount to the matching category and current month.
  await prisma.budget.createMany({
    data: allocations.map(([category, amount]) => ({
      userId: demo.id,
      categoryId: categoryIds[category],
      month,
      year,
      amount,
    })),
  });
  await prisma.monthlyBudget.create({
    data: {
      userId: demo.id,
      month,
      year,
      incomeTarget: 9200,
      savingsTarget: 920,
    },
  });

  const secondDemo = await prisma.user.create({
    data: { username: "demo2", passwordHash },
  });
  // A second account makes it possible to explore the app's user ownership boundaries.
  await prisma.category.create({
    data: { userId: secondDemo.id, name: "Salary", type: "INCOME" },
  });

  console.log("Seed complete. Demo login: demo / secret123");
}

main()
  .catch((error) => {
    // Exit non-zero so npm reports a failed seed instead of hiding the database error.
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
