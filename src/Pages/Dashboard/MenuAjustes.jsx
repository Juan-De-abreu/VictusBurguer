import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FolderTree,
  ImageOff,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatMoney } from "../../lib/format";
import PageHeader from "../../Components/dashboard/PageHeader";
import Panel from "../../Components/dashboard/Panel";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
} from "../../Components/dashboard/States";
import { Button } from "@/Components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";

const IMAGE_BASE_URL = API_BASE_URL.replace("/api", "");

const EMPTY_PRODUCT_FORM = {
  product_id: null,
  nombre: "",
  category_id: "",
  descripcion: "",
  precio: "",
  descuento: "0",
  is_trending: false,
  image: null,
  imagePreview: "",
  imageToRemove: false,
  ingredients: [],
};

const EMPTY_CATEGORY_FORM = {
  category_id: null,
  nombre_categoria: "",
};

const EMPTY_NEW_INGREDIENT_DATA = {
  nombre: "",
  tipo: "ingrediente",
  unit: "kg",
};

const EMPTY_NEW_INGREDIENT = {
  item_id: "",
  quantity_required: "",
  unit: "kg",
};

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60";

const textareaClassName =
  "min-h-[86px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const resolveImageUrl = (imageUrl) => {
  if (!imageUrl) return "";
  const clean = String(imageUrl).trim();
  if (!clean) return "";
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }
  const normalizedPath = clean.startsWith("/") ? clean : `/${clean}`;
  return `${IMAGE_BASE_URL}${normalizedPath}`;
};

const productCategoryName = (product, categories) =>
  product.nombre_categoria ||
  categories.find((category) => Number(category.category_id) === Number(product.category_id))
    ?.nombre_categoria ||
  "Sin categoría";

const ProductImage = ({ src, alt }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
        <ImageOff className="size-6" aria-hidden="true" />
        <span className="sr-only">Sin imagen disponible</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
};

const MenuAjustes = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const [filters, setFilters] = useState({ search: "", category: "all" });

  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState(EMPTY_PRODUCT_FORM);
  const [formError, setFormError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [ingredientsLoading, setIngredientsLoading] = useState(false);

  const [showNewIngredientForm, setShowNewIngredientForm] = useState(false);
  const [newIngredientData, setNewIngredientData] = useState(EMPTY_NEW_INGREDIENT_DATA);
  const [creatingIngredient, setCreatingIngredient] = useState(false);
  const [ingredientError, setIngredientError] = useState("");

  const [newIngredient, setNewIngredient] = useState(EMPTY_NEW_INGREDIENT);

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editCategoryMode, setEditCategoryMode] = useState(false);
  const [categoryFormData, setCategoryFormData] = useState(EMPTY_CATEGORY_FORM);
  const [categoryError, setCategoryError] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const revokePreviewIfBlob = (previewUrl) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  const fetchAll = useCallback(async (signal) => {
    const failures = [];

    const request = async (path, label) => {
      try {
        const response = await fetch(`${API_BASE_URL}${path}`, {
          credentials: "include",
          signal,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          failures.push(label);
          return [];
        }
        return normalizeList(data);
      } catch (err) {
        if (err.name === "AbortError") throw err;
        failures.push(label);
        return [];
      }
    };

    const [productsData, categoriesData, inventoryData] = await Promise.all([
      request("/products?action=get_all", "productos"),
      request("/categories?action=get_all", "categorías"),
      request("/inventory?action=get_all", "inventario"),
    ]);

    setProducts(productsData);
    setCategories(categoriesData);
    setInventory(inventoryData);
    setLoadError(
      failures.length
        ? `No pudimos cargar: ${failures.join(", ")}. El resto de la información sigue disponible.`
        : ""
    );
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      try {
        await fetchAll(controller.signal);
      } catch (err) {
        if (err.name !== "AbortError") {
          setLoadError(err.message || "Error de red");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();

    return () => controller.abort();
  }, [fetchAll, reloadKey]);

  const reload = () => {
    setLoadError("");
    setReloadKey((key) => key + 1);
  };

  const fetchProductIngredients = async (productId) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/products?action=get_ingredients&product_id=${encodeURIComponent(productId)}`,
        { credentials: "include" }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudieron cargar los ingredientes");
      }
      return normalizeList(result);
    } catch (err) {
      setFormError(err.message || "No se pudieron cargar los ingredientes del producto.");
      return [];
    }
  };

  const openProductDialog = async (product = null) => {
    revokePreviewIfBlob(formData.imagePreview);
    setFormError("");
    setIngredientError("");
    setNewIngredient(EMPTY_NEW_INGREDIENT);
    setShowNewIngredientForm(false);

    if (!product) {
      setEditMode(false);
      setIngredientsLoading(false);
      setFormData({
        ...EMPTY_PRODUCT_FORM,
        category_id: categories.length ? String(categories[0].category_id) : "",
      });
      setProductDialogOpen(true);
      return;
    }

    setEditMode(true);
    setIngredientsLoading(true);
    setFormData({
      product_id: product.product_id,
      nombre: product.nombre || "",
      category_id: String(product.category_id || ""),
      descripcion: product.descripcion || "",
      precio: String(product.precio ?? ""),
      descuento: String(product.descuento ?? 0),
      is_trending: Boolean(Number(product.is_trending)),
      image: null,
      imagePreview: resolveImageUrl(product.image_url),
      imageToRemove: false,
      ingredients: [],
    });
    setProductDialogOpen(true);

    const existingIngredients = await fetchProductIngredients(product.product_id);
    setIngredientsLoading(false);
    setFormData((previous) =>
      previous.product_id === product.product_id
        ? {
            ...previous,
            ingredients: existingIngredients.map((ingredient) => ({
              item_id: Number(ingredient.item_id),
              ingredient_name: ingredient.nombre || `Insumo #${ingredient.item_id}`,
              quantity_required: Number(ingredient.quantity_required),
              unit: ingredient.unit || "unid",
            })),
          }
        : previous
    );
  };

  const closeProductDialog = () => {
    revokePreviewIfBlob(formData.imagePreview);
    setProductDialogOpen(false);
    setFormError("");
    setIngredientError("");
    setShowNewIngredientForm(false);
    setFormData(EMPTY_PRODUCT_FORM);
  };

  const openCategoryDialog = (category = null) => {
    const isEditing = Boolean(category);
    setEditCategoryMode(isEditing);
    setCategoryError("");
    setCategoryFormData({
      category_id: isEditing ? Number(category.category_id) : null,
      nombre_categoria: isEditing ? String(category.nombre_categoria || "") : "",
    });
    setCategoryDialogOpen(true);
  };

  const closeCategoryDialog = () => {
    setCategoryDialogOpen(false);
    setEditCategoryMode(false);
    setCategoryError("");
    setCategoryFormData(EMPTY_CATEGORY_FORM);
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("El archivo debe ser una imagen válida.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("La imagen no puede superar los 5 MB.");
      event.target.value = "";
      return;
    }

    revokePreviewIfBlob(formData.imagePreview);
    setFormError("");
    setFormData((previous) => ({
      ...previous,
      image: file,
      imagePreview: URL.createObjectURL(file),
      imageToRemove: false,
    }));
  };

  const handleRemoveImage = () => {
    revokePreviewIfBlob(formData.imagePreview);
    setFormData((previous) => ({
      ...previous,
      image: null,
      imagePreview: "",
      imageToRemove: editMode,
    }));
  };

  const handleIngredientSelect = (event) => {
    const itemId = event.target.value;
    const inventoryItem = inventory.find((item) => Number(item.item_id) === Number(itemId));

    setNewIngredient({
      item_id: itemId,
      quantity_required: "",
      unit: inventoryItem?.unit || "kg",
    });
  };

  const addIngredient = () => {
    setIngredientError("");

    if (!newIngredient.item_id || !newIngredient.quantity_required) {
      setIngredientError("Seleccioná un insumo e indicá la cantidad.");
      return;
    }

    const quantity = Number(newIngredient.quantity_required);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setIngredientError("La cantidad debe ser mayor que cero.");
      return;
    }

    const inventoryItem = inventory.find(
      (item) => Number(item.item_id) === Number(newIngredient.item_id)
    );

    if (!inventoryItem) {
      setIngredientError("El insumo no se encontró en el inventario.");
      return;
    }

    const alreadyAdded = formData.ingredients.some(
      (ingredient) => Number(ingredient.item_id) === Number(newIngredient.item_id)
    );

    if (alreadyAdded) {
      setIngredientError("Este insumo ya está agregado a la receta.");
      return;
    }

    setFormData((previous) => ({
      ...previous,
      ingredients: [
        ...previous.ingredients,
        {
          item_id: Number(newIngredient.item_id),
          ingredient_name: inventoryItem.nombre,
          quantity_required: quantity,
          unit: newIngredient.unit || inventoryItem.unit,
        },
      ],
    }));

    setNewIngredient(EMPTY_NEW_INGREDIENT);
  };

  const removeIngredient = (index) => {
    setFormData((previous) => ({
      ...previous,
      ingredients: previous.ingredients.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const createNewIngredient = async () => {
    const ingredientName = newIngredientData.nombre.trim();
    setIngredientError("");

    if (!ingredientName) {
      setIngredientError("Ingresá un nombre para el insumo.");
      return;
    }

    setCreatingIngredient(true);

    try {
      const response = await fetch(`${API_BASE_URL}/inventory?action=create`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: ingredientName,
          tipo: newIngredientData.tipo,
          unit: newIngredientData.unit,
        }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo crear el insumo");
      }

      const createdId = result?.data?.item_id;
      const chosenUnit = newIngredientData.unit || "kg";
      setNewIngredientData(EMPTY_NEW_INGREDIENT_DATA);
      setShowNewIngredientForm(false);
      setFeedback({ type: "success", text: `Insumo “${ingredientName}” creado en el inventario.` });
      await fetchAll();
      setNewIngredient({
        item_id: createdId ? String(createdId) : "",
        quantity_required: "",
        unit: chosenUnit,
      });
    } catch (err) {
      setIngredientError(err.message || "Error de conexión");
    } finally {
      setCreatingIngredient(false);
    }
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!formData.nombre.trim()) {
      setFormError("El nombre del producto es obligatorio.");
      return;
    }

    if (!formData.category_id) {
      setFormError("Seleccioná una categoría.");
      return;
    }

    const price = Number(formData.precio);
    if (!Number.isFinite(price) || price < 0) {
      setFormError("El precio debe ser un número mayor o igual a cero.");
      return;
    }

    const discount = Number(formData.descuento);
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      setFormError("El descuento debe estar entre 0 y 100.");
      return;
    }

    const productFormData = new FormData();
    productFormData.append("action", editMode ? "update" : "create");
    productFormData.append("product_id", formData.product_id || "");
    productFormData.append("nombre", formData.nombre.trim());
    productFormData.append("category_id", formData.category_id);
    productFormData.append("descripcion", formData.descripcion);
    productFormData.append("precio", String(price));
    productFormData.append("descuento", String(discount));
    productFormData.append("is_trending", formData.is_trending ? "1" : "0");
    productFormData.append("ingredients", JSON.stringify(formData.ingredients));

    if (formData.image) productFormData.append("image", formData.image);
    if (editMode && formData.imageToRemove) productFormData.append("remove_image", "true");

    setSavingProduct(true);

    try {
      const response = await fetch(`${API_BASE_URL}/products`, {
        method: "POST",
        credentials: "include",
        body: productFormData,
      });
      const rawText = await response.text();
      let result;
      try {
        result = JSON.parse(rawText);
      } catch {
        throw new Error("El servidor no devolvió una respuesta válida.");
      }

      if (!response.ok || !result.success) {
        throw new Error(result.error || "No se pudo guardar el producto");
      }

      closeProductDialog();
      setFeedback({
        type: "success",
        text: editMode ? "Producto actualizado correctamente." : "Producto creado correctamente.",
      });
      await fetchAll();
    } catch (err) {
      setFormError(err.message || "Error de conexión con el servidor");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleCategorySubmit = async (event) => {
    event.preventDefault();
    setCategoryError("");

    const categoryName = categoryFormData.nombre_categoria.trim();
    const categoryId = Number(categoryFormData.category_id);

    if (!categoryName) {
      setCategoryError("Escribí un nombre para la categoría.");
      return;
    }

    if (editCategoryMode && categoryId <= 0) {
      setCategoryError("No se encontró el ID de la categoría a actualizar.");
      return;
    }

    const duplicated = categories.some((category) => {
      const currentName = String(category.nombre_categoria || "").trim().toLowerCase();
      const isSameName = currentName === categoryName.toLowerCase();
      const isAnotherCategory = !editCategoryMode || Number(category.category_id) !== categoryId;
      return isSameName && isAnotherCategory;
    });

    if (duplicated) {
      setCategoryError("Ya existe otra categoría con ese nombre.");
      return;
    }

    setSavingCategory(true);

    try {
      const response = await fetch(`${API_BASE_URL}/categories`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editCategoryMode
            ? { action: "update", category_id: categoryId, nombre_categoria: categoryName }
            : { action: "create", nombre_categoria: categoryName }
        ),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo guardar la categoría");
      }

      closeCategoryDialog();
      setFeedback({
        type: "success",
        text: editCategoryMode
          ? "Categoría actualizada correctamente."
          : "Categoría creada correctamente.",
      });
      await fetchAll();
    } catch (err) {
      setCategoryError(err.message || "Error de conexión con el servidor");
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const isProduct = deleteTarget.type === "product";
      const response = await fetch(`${API_BASE_URL}/${isProduct ? "products" : "categories"}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isProduct
            ? { action: "delete", product_id: deleteTarget.id }
            : { action: "delete", category_id: Number(deleteTarget.id) }
        ),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo eliminar");
      }

      setFeedback({
        type: "success",
        text: isProduct ? "Producto eliminado." : "Categoría eliminada.",
      });
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Error de conexión" });
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const trending = products.filter((product) => Number(product.is_trending)).length;
    return {
      products: products.length,
      categories: categories.length,
      trending,
      inventory: inventory.length,
    };
  }, [products, categories, inventory]);

  const filteredProducts = useMemo(() => {
    const term = filters.search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        filters.category === "all" ||
        Number(product.category_id) === Number(filters.category);
      if (!matchesCategory) return false;
      if (!term) return true;

      return [product.nombre, product.descripcion]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [products, filters]);

  const ingredientOptions = useMemo(
    () =>
      [...inventory].sort((a, b) => {
        const aIngredient = a.tipo === "ingrediente" ? 0 : 1;
        const bIngredient = b.tipo === "ingrediente" ? 0 : 1;
        if (aIngredient !== bIngredient) return aIngredient - bIngredient;
        return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es");
      }),
    [inventory]
  );

  const categoryProductCount = (categoryId) =>
    products.filter((product) => Number(product.category_id) === Number(categoryId)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menú y productos"
        description="Categorías, platos y recetas. Los cambios se reflejan en la tienda y en el control de inventario."
        meta="Administración"
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => openCategoryDialog()}>
              <FolderTree className="size-4" aria-hidden="true" />
              Nueva categoría
            </Button>
            <Button type="button" size="sm" onClick={() => openProductDialog()}>
              <Plus className="size-4" aria-hidden="true" />
              Nuevo producto
            </Button>
          </>
        }
      />

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/25 bg-destructive/[0.05] text-destructive"
              : "border-success/30 bg-success/10 text-success"
          }`}
        >
          <span className="flex items-start gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline underline-offset-4"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive-soft" aria-hidden="true" />
            {loadError}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[
          { label: "Productos", value: stats.products },
          { label: "Categorías", value: stats.categories },
          { label: "Destacados", value: stats.trending },
          { label: "Insumos en inventario", value: stats.inventory },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="font-display text-2xl leading-none tabular-nums text-foreground">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <Panel
        title="Categorías"
        description="Organizá el menú. Una categoría con productos no debería eliminarse."
        action={<StatusPill tone="neutral">{categories.length}</StatusPill>}
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando categorías…" rows={3} />
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="Todavía no hay categorías"
            description="Creá la primera categoría para poder cargar productos en el menú."
            action={
              <Button type="button" size="sm" onClick={() => openCategoryDialog()}>
                <Plus className="size-4" aria-hidden="true" />
                Nueva categoría
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {categories.map((category) => (
              <li
                key={category.category_id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground capitalize">
                    {category.nombre_categoria || "Sin nombre"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {categoryProductCount(category.category_id)} productos · ID{" "}
                    {category.category_id}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openCategoryDialog(category)}
                    aria-label={`Editar categoría ${category.nombre_categoria || category.category_id}`}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setDeleteTarget({
                        type: "category",
                        id: category.category_id,
                        name: category.nombre_categoria || "esta categoría",
                      })
                    }
                    aria-label={`Eliminar categoría ${category.nombre_categoria || category.category_id}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Productos"
        description={
          loading
            ? "Cargando menú…"
            : `${filteredProducts.length} de ${products.length} productos`
        }
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={filters.search}
                onChange={(event) =>
                  setFilters((previous) => ({ ...previous, search: event.target.value }))
                }
                placeholder="Buscar producto"
                aria-label="Buscar producto"
                className="h-9 pl-8 sm:w-56"
              />
            </div>
            <select
              value={filters.category}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, category: event.target.value }))
              }
              aria-label="Filtrar productos por categoría"
              className={`${selectClassName} sm:w-44`}
            >
              <option value="all">Todas las categorías</option>
              {categories.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.nombre_categoria}
                </option>
              ))}
            </select>
          </div>
        }
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando productos…" rows={6} />
          </div>
        ) : loadError && products.length === 0 ? (
          <div className="px-5 py-4">
            <ErrorState message={loadError} onRetry={reload} />
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title={products.length === 0 ? "El menú está vacío" : "No hay productos que coincidan"}
            description={
              products.length === 0
                ? "Creá tu primer producto, asignale una categoría y una receta."
                : "Probá con otra búsqueda o cambiá la categoría seleccionada."
            }
            action={
              products.length === 0 ? (
                <Button type="button" size="sm" onClick={() => openProductDialog()}>
                  <Plus className="size-4" aria-hidden="true" />
                  Nuevo producto
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters({ search: "", category: "all" })}
                >
                  Limpiar filtros
                </Button>
              )
            }
          />
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const price = Number(product.precio || 0);
              const discount = Number(product.descuento || 0);
              const finalPrice = discount > 0 ? price * (1 - discount / 100) : price;

              return (
                <article
                  key={product.product_id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                    <ProductImage
                      src={resolveImageUrl(product.image_url)}
                      alt={product.nombre || "Producto del menú"}
                    />
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                      {discount > 0 ? (
                        <StatusPill tone="brand">-{discount}%</StatusPill>
                      ) : null}
                      {Number(product.is_trending) ? (
                        <StatusPill tone="warning">
                          <Star className="mr-0.5 size-3 fill-current" aria-hidden="true" />
                          Destacado
                        </StatusPill>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="min-w-0 text-base leading-snug font-semibold text-foreground">
                        {product.nombre || "Sin nombre"}
                      </h3>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground capitalize">
                      {productCategoryName(product, categories)}
                    </p>
                    {product.descripcion ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {product.descripcion}
                      </p>
                    ) : null}

                    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                      <div>
                        {discount > 0 ? (
                          <p className="text-xs text-muted-foreground line-through">
                            {formatMoney(price, "USD")}
                          </p>
                        ) : null}
                        <p className="font-display text-xl leading-none tabular-nums text-foreground">
                          {formatMoney(finalPrice, "USD")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openProductDialog(product)}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() =>
                            setDeleteTarget({
                              type: "product",
                              id: product.product_id,
                              name: product.nombre || "este producto",
                            })
                          }
                          aria-label={`Eliminar producto ${product.nombre || product.product_id}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>

      <Dialog open={productDialogOpen} onOpenChange={(open) => (!open ? closeProductDialog() : null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card font-sans sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              {editMode ? "Editar producto" : "Nuevo producto"}
            </DialogTitle>
            <DialogDescription className="leading-6">
              Los campos con * son obligatorios. La imagen se convierte a WebP en el servidor.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleProductSubmit} className="space-y-5" noValidate>
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.05] px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {formError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="product-name">Nombre *</Label>
              <Input
                id="product-name"
                value={formData.nombre}
                onChange={(event) =>
                  setFormData((previous) => ({ ...previous, nombre: event.target.value }))
                }
                placeholder="Ej: Hamburguesa Invictus"
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-category">Categoría *</Label>
                <select
                  id="product-category"
                  value={formData.category_id}
                  onChange={(event) =>
                    setFormData((previous) => ({ ...previous, category_id: event.target.value }))
                  }
                  className={selectClassName}
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categories.map((category) => (
                    <option key={category.category_id} value={category.category_id}>
                      {category.nombre_categoria}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="product-price">Precio (USD) *</Label>
                <Input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.precio}
                  onChange={(event) =>
                    setFormData((previous) => ({ ...previous, precio: event.target.value }))
                  }
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="product-discount">Descuento (%)</Label>
                <Input
                  id="product-discount"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={formData.descuento}
                  onChange={(event) =>
                    setFormData((previous) => ({ ...previous, descuento: event.target.value }))
                  }
                />
              </div>

              <div className="flex items-end">
                <label
                  htmlFor="product-trending"
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-sm"
                >
                  <input
                    id="product-trending"
                    type="checkbox"
                    checked={formData.is_trending}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_trending: event.target.checked,
                      }))
                    }
                    className="size-4 accent-brand"
                  />
                  Destacado en el menú
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-description">Descripción</Label>
              <textarea
                id="product-description"
                value={formData.descripcion}
                onChange={(event) =>
                  setFormData((previous) => ({ ...previous, descripcion: event.target.value }))
                }
                className={textareaClassName}
                placeholder="Ingredientes principales, tamaño o detalles del plato"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-image">Imagen</Label>
              {formData.imagePreview ? (
                <div className="relative w-28">
                  <img
                    src={formData.imagePreview}
                    alt="Vista previa del producto"
                    className="size-28 rounded-lg border border-border object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    aria-label="Quitar imagen"
                    className="absolute -top-2 -right-2 inline-flex size-7 items-center justify-center rounded-full border border-border bg-card text-destructive shadow-sm hover:bg-muted"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
              <Input
                id="product-image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium"
              />
              <p className="text-xs text-muted-foreground">JPG, PNG o WebP. Máximo 5 MB.</p>
              {formData.image ? (
                <p className="truncate text-xs text-muted-foreground">{formData.image.name}</p>
              ) : null}
            </div>

            <div className="space-y-3 rounded-lg border border-border/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Receta e insumos</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Cantidades necesarias por unidad vendida.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIngredientError("");
                    setShowNewIngredientForm((current) => !current);
                  }}
                  aria-expanded={showNewIngredientForm}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Crear insumo
                  <ChevronDown
                    className={`size-3.5 transition-transform ${showNewIngredientForm ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </Button>
              </div>

              {showNewIngredientForm ? (
                <div className="space-y-2 rounded-md border border-border/60 bg-muted/30 p-3">
                  <p className="text-xs font-medium text-foreground">Nuevo insumo de inventario</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="new-ingredient-name" className="text-xs">
                        Nombre
                      </Label>
                      <Input
                        id="new-ingredient-name"
                        value={newIngredientData.nombre}
                        onChange={(event) =>
                          setNewIngredientData((previous) => ({
                            ...previous,
                            nombre: event.target.value,
                          }))
                        }
                        placeholder="Ej: Queso cheddar"
                        autoComplete="off"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="new-ingredient-type" className="text-xs">
                        Tipo
                      </Label>
                      <select
                        id="new-ingredient-type"
                        value={newIngredientData.tipo}
                        onChange={(event) =>
                          setNewIngredientData((previous) => ({
                            ...previous,
                            tipo: event.target.value,
                          }))
                        }
                        className={selectClassName}
                      >
                        <option value="ingrediente">Ingrediente</option>
                        <option value="instrumento">Instrumento</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="new-ingredient-unit" className="text-xs">
                        Unidad
                      </Label>
                      <select
                        id="new-ingredient-unit"
                        value={newIngredientData.unit}
                        onChange={(event) =>
                          setNewIngredientData((previous) => ({
                            ...previous,
                            unit: event.target.value,
                          }))
                        }
                        className={selectClassName}
                      >
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="l">l</option>
                        <option value="ml">ml</option>
                        <option value="unid">unid</option>
                      </select>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={createNewIngredient}
                    disabled={creatingIngredient}
                  >
                    {creatingIngredient ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="size-4" aria-hidden="true" />
                    )}
                    {creatingIngredient ? "Creando…" : "Guardar insumo"}
                  </Button>
                </div>
              ) : null}

              <div className="grid gap-2 sm:grid-cols-[1fr_7rem_auto]">
                <select
                  value={newIngredient.item_id}
                  onChange={handleIngredientSelect}
                  aria-label="Seleccionar insumo del inventario"
                  className={selectClassName}
                >
                  <option value="">Seleccionar insumo</option>
                  {ingredientOptions.map((item) => (
                    <option key={item.item_id} value={item.item_id}>
                      {item.nombre} ({item.unit})
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Cantidad"
                  aria-label="Cantidad requerida del insumo"
                  value={newIngredient.quantity_required}
                  onChange={(event) =>
                    setNewIngredient((previous) => ({
                      ...previous,
                      quantity_required: event.target.value,
                    }))
                  }
                />
                <Button type="button" variant="outline" onClick={addIngredient}>
                  <Plus className="size-4" aria-hidden="true" />
                  Agregar
                </Button>
              </div>

              {ingredientError ? (
                <p role="alert" className="text-xs text-destructive">
                  {ingredientError}
                </p>
              ) : null}

              {ingredientsLoading ? (
                <LoadingState label="Cargando receta…" rows={2} />
              ) : formData.ingredients.length === 0 ? (
                <p className="rounded-md border border-dashed border-border/70 px-3 py-2.5 text-xs text-muted-foreground">
                  Sin insumos asociados. La receta es opcional, pero permite descontar stock al
                  vender.
                </p>
              ) : (
                <ul className="divide-y divide-border/60 rounded-md border border-border/70">
                  {formData.ingredients.map((ingredient, index) => (
                    <li
                      key={`${ingredient.item_id}-${index}`}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <span className="min-w-0 text-sm text-foreground">
                        <span className="font-medium">{ingredient.ingredient_name}</span>
                        <span className="text-muted-foreground">
                          {" "}
                          — {ingredient.quantity_required} {ingredient.unit}
                        </span>
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeIngredient(index)}
                        aria-label={`Quitar ${ingredient.ingredient_name} de la receta`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={closeProductDialog}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingProduct}>
                {savingProduct ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                {savingProduct
                  ? "Guardando…"
                  : editMode
                    ? "Guardar cambios"
                    : "Crear producto"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={categoryDialogOpen}
        onOpenChange={(open) => (!open ? closeCategoryDialog() : null)}
      >
        <DialogContent className="bg-card font-sans sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              {editCategoryMode ? "Editar categoría" : "Nueva categoría"}
            </DialogTitle>
            <DialogDescription className="leading-6">
              Las categorías agrupan productos en el menú. Usá nombres cortos y claros.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCategorySubmit} className="space-y-4" noValidate>
            {categoryError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.05] px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {categoryError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor="category-name">Nombre *</Label>
                <span className="text-xs text-muted-foreground">
                  {categoryFormData.nombre_categoria.length}/20
                </span>
              </div>
              <Input
                id="category-name"
                value={categoryFormData.nombre_categoria}
                onChange={(event) =>
                  setCategoryFormData((previous) => ({
                    ...previous,
                    nombre_categoria: event.target.value,
                  }))
                }
                placeholder="Ej: Postres"
                autoComplete="off"
                maxLength={20}
                aria-describedby="category-name-hint"
                required
              />
              <p id="category-name-hint" className="text-xs text-muted-foreground">
                La base de datos admite hasta 20 caracteres.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={closeCategoryDialog}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingCategory}>
                {savingCategory ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                )}
                {savingCategory
                  ? "Guardando…"
                  : editCategoryMode
                    ? "Guardar cambios"
                    : "Crear categoría"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent className="bg-card font-sans sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              Confirmar eliminación
            </DialogTitle>
            <DialogDescription className="leading-6">
              {deleteTarget?.type === "product"
                ? `Se eliminará “${deleteTarget?.name}” del menú. Esta acción no se puede deshacer.`
                : `Se eliminará la categoría “${deleteTarget?.name}”. Los productos que la usan pueden quedar sin categoría.`}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              {deleting ? "Eliminando…" : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MenuAjustes;