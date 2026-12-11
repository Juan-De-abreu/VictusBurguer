import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import ProductCard from "../Components/ProductCard";

const IMAGE_BASE_URL = API_BASE_URL.replace("/api", "");

const normalizeText = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const formatTitle = (value) => {
  const clean = String(value || "").trim();
  if (!clean) return "Menú";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const CategoriaMenu = () => {
  const { categoria } = useParams();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const rawParam =
    (categoria ? decodeURIComponent(categoria).replace(/-/g, " ") : "") ||
    searchParams.get("categoria") ||
    "";

  useEffect(() => {
    const controller = new AbortController();

    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        const [productsRes, categoriesRes] = await Promise.all([
          fetch(`${API_BASE_URL}/products?action=get_all`, {
            credentials: "include",
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/categories?action=get_all`, {
            credentials: "include",
            signal: controller.signal,
          }),
        ]);

        const productsData = await productsRes.json().catch(() => null);
        const categoriesData = await categoriesRes.json().catch(() => null);

        if (!productsRes.ok || !productsData?.success) {
          throw new Error(productsData?.error || "Error al cargar productos");
        }

        setProducts(normalizeList(productsData));
        if (categoriesRes.ok && categoriesData?.success) {
          setCategories(normalizeList(categoriesData));
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Error al cargar la categoría");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => controller.abort();
  }, []);

  const matchedCategory = useMemo(() => {
    const target = normalizeText(rawParam);
    if (!target) return null;

    if (/^\d+$/.test(target)) {
      return categories.find((cat) => Number(cat?.category_id) === Number(target)) || null;
    }

    return (
      categories.find((cat) => {
        const normName = normalizeText(cat?.nombre_categoria);
        if (normName === target) return true;
        if (target === "desayunos" && normName === "desayuno") return true;
        if (target === "desayuno" && normName === "desayunos") return true;
        if (target === "almuerzos" && normName === "almuerzo") return true;
        if (target === "almuerzo" && normName === "almuerzos") return true;
        if (
          (target === "comida rapida" || target === "comidarapida") &&
          (normName === "comida rapida" || normName === "cena")
        ) {
          return true;
        }
        return false;
      }) || null
    );
  }, [categories, rawParam]);

  const filteredProducts = useMemo(() => {
    const target = normalizeText(rawParam);

    const list = products.filter((product) => {
      if (!target) return true;

      if (
        matchedCategory?.category_id !== undefined &&
        Number(product.category_id) === Number(matchedCategory.category_id)
      ) {
        return true;
      }

      return normalizeText(product.nombre_categoria) === target;
    });

    return list.map((product) => ({
      ...product,
      precio: Number(product.precio || 0),
      descuento: Number(product.descuento || 0),
      image_url: product.image_url
        ? product.image_url.startsWith("http")
          ? product.image_url
          : `${IMAGE_BASE_URL}${product.image_url}`
        : "",
    }));
  }, [products, matchedCategory, rawParam]);

  const headingText = matchedCategory?.nombre_categoria
    ? formatTitle(matchedCategory.nombre_categoria)
    : rawParam
      ? formatTitle(rawParam)
      : "Menú";

  if (loading) {
    return (
      <div className="text-center pt-40 text-[var(--letra)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
        Cargando {headingText.toLowerCase()}...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center pt-40 text-red-500">
        Error: {error}
      </div>
    );
  }

  return (
    <section className="min-h-screen bg-[var(--body)] pt-28 pb-12 px-4 lg:px-8">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-serif italic font-bold text-[var(--letra)] mb-4 capitalize">
            Disfruta de <span className="text-red-600">{headingText}</span>
          </h2>
          <p className="text-[var(--letra)]/70 text-lg font-light max-w-2xl mx-auto">
            Preparaciones frescas y disponibles para pedir ahora mismo.
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-[var(--letra)]/80">
            No hay productos disponibles en esta categoría por el momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12">
            {filteredProducts.map((item) => (
              <ProductCard
                key={item.product_id}
                item={item}
                basePath="/product"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CategoriaMenu;