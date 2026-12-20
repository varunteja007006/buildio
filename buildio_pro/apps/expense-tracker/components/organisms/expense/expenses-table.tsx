"use client";

import { CardDescription, CardTitle } from "@workspace/ui/components/card";
import React from "react";

import { ErrorScreen } from "@/components/atoms/error-screen";
import { RecordTable } from "@/components/organisms/record-table";
import { FilterBar } from "@/components/transactions/filter-bar";
import {
  useBudgetList,
  useDeleteExpenses,
  useExpenseCategoryList,
  useExpenseList,
} from "@/hooks";
import { useRecordTable } from "@/hooks/use-record-table";
import { useTablePagination } from "@/hooks/use-table-pagination";

import type { ExpenseRecord } from "./expense-table-types";
import { expenseColumns } from "./expenses-table-columns";

export const ExpenseListTable = () => {
  const [sortBy] = React.useState<"date" | "amount">("date");
  const [sortOrder] = React.useState<"asc" | "desc">("desc");
  // Filter states
  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<
    string | undefined
  >(undefined);
  const [selectedBudget, setSelectedBudget] = React.useState<
    string | undefined
  >(undefined);

  const { limit, page, setPage } = useTablePagination();

  const { data, isLoading, isError } = useExpenseList({
    limit,
    page,
    categoryId: selectedCategory === "all" ? undefined : selectedCategory,
    budgetId: selectedBudget === "all" ? undefined : selectedBudget,
    sortBy,
    sortOrder,
  });

  const expenses = data?.data || [];
  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 0;

  // Map expenses to Transaction interface
  const transactions: ExpenseRecord[] = expenses.map((expense) => ({
    id: expense.id,
    name: expense.name,
    date: expense.transactionDate,
    amount: Number(expense.amount),
    category: expense.category
      ? { id: expense.category.id, name: expense.category.name }
      : undefined,
    budget: expense.budget
      ? { id: expense.budget.id, name: expense.budget.name }
      : undefined,
    isRecurring: expense.isRecurring ?? false,
  }));

  const table = useRecordTable({
    data: transactions,
    columns: expenseColumns,
    pageCount: totalPages,
  });

  // Fetch filters data
  const { data: categories } = useExpenseCategoryList({ limit: 100, page: 1 });
  const { data: budgets } = useBudgetList({ limit: 100, page: 1 });

  // Filter options
  const categoryOptions =
    categories?.data?.map((c) => ({ label: c.name, value: c.id })) || [];
  const budgetOptions =
    budgets?.data?.map((b) => ({ label: b.name, value: b.id })) || [];
  const deleteSelected = useDeleteExpenses({
    onSuccess: table.resetRowSelection,
  });

  if (isError) {
    return <ErrorScreen />;
  }

  return (
    <>
      <div className="space-y-1">
        <CardTitle>Expenses</CardTitle>
        <CardDescription>Manage and track your expenses</CardDescription>
      </div>
      <RecordTable
        table={table}
        isLoading={isLoading}
        loadingTitle="Loading expenses..."
        onDelete={(expenseIds) => deleteSelected.mutate({ expenseIds })}
      >
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          categories={categoryOptions}
          selectedCategory={selectedCategory}
          onCategoryChange={(val) => {
            setSelectedCategory(val);
            setPage(1);
          }}
          budgets={budgetOptions}
          selectedBudget={selectedBudget}
          onBudgetChange={(val) => {
            setSelectedBudget(val);
            setPage(1);
          }}
          onClearFilters={() => {
            setSearch("");
            setSelectedCategory(undefined);
            setSelectedBudget(undefined);
            setPage(1);
          }}
        />
      </RecordTable>
    </>
  );
};
