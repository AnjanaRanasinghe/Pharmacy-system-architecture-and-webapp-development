"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CategoryCard } from "@/components/categories/category-card";
import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCategories } from "@/hooks/use-categories";
import { Category } from "@/types/category";
import { matchesSearch } from "@/lib/utils/search";

export default function CategoriesPage() {
  const { categories, loading, error, addCategory, updateCategory, deleteCategory, refetch } = useCategories();
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleConfirmDelete() {
    if (!deletingCategory) return;
    setDeleteError(null);
    deleteCategory(deletingCategory.id).catch((err) => setDeleteError(err.message));
  }

  const filtered = categories.filter((c) =>
    [c.name, c.description].some((field) => matchesSearch(field, search))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Category management</h1>
          <p className="text-sm text-muted-foreground">Organize medicines into categories</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Add category
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading categories...</p>}

      {!loading && error && (
        <div className="space-y-3">
          <p className="text-sm text-red-500">Couldn't load categories: {error}</p>
          <Button variant="outline" onClick={refetch}>Retry</Button>
        </div>
      )}

      {deleteError && <p className="text-sm text-red-500">{deleteError}</p>}

      {!loading && !error && (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search categories..."
              className="bg-white pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {categories.length === 0 ? "No categories yet — add your first one." : "No categories match your search."}
            </p>
          )}

          {filtered.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onEdit={setEditingCategory}
                  onDelete={() => { setDeleteError(null); setDeletingCategory(category); }}
                />
              ))}
            </div>
          )}
        </>
      )}

      <CategoryFormDialog mode="add" open={isAddOpen} onOpenChange={setIsAddOpen} onSubmit={addCategory} />

      <CategoryFormDialog
        mode="edit"
        open={editingCategory !== null}
        onOpenChange={(open) => !open && setEditingCategory(null)}
        initialData={editingCategory}
        onSubmit={(values) => editingCategory ? updateCategory(editingCategory.id, values) : Promise.resolve()}
      />

      <ConfirmDialog
        open={deletingCategory !== null}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
        title="Delete category"
        description={`Delete category "${deletingCategory?.name}"? This can't be undone.`}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}