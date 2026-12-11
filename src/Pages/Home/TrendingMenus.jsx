import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import ProductCard from "../../Components/ProductCard";
import { API_BASE_URL } from "../../config/api";

const IMAGE_BASE_URL = API_BASE_URL.replace("/api", "");

const TrendingMenus = () => {
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startIndex, setStartIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);

  useEffect(() => {
    const updateVisibleCount = () => {
      if (window.innerWidth < 640) {
        setVisibleCount(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };

    updateVisibleCount();
    window.addEventListener("resize", updateVisibleCount);
    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/products?action=get_all`, {
          credentials: "include",
        });
        const result = await response.json();

        if (result.success && Array.isArray(result.data)) {
          const trendingProducts = result.data
            .filter((product) => Number(product.is_trending) === 1)
            .map((item) => ({
              ...item,
              precio: Number(item.precio || 0),
              descuento: Number(item.descuento || 0),
              image_url: item.image_url
                ? item.image_url.startsWith("http")
                  ? item.image_url
                  : `${IMAGE_BASE_URL}${item.image_url}`
                : "",
            }));

          setTrending(trendingProducts);
          setStartIndex(0);
        }
      } catch (error) {
        console.error("Error cargando trending:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrending();
  }, []);

  const maxStartIndex = Math.max(0, trending.length - visibleCount);

  useEffect(() => {
    if (startIndex > maxStartIndex) {
      setStartIndex(maxStartIndex);
    }
  }, [startIndex, maxStartIndex]);

  const visibleItems = useMemo(() => {
    if (trending.length <= visibleCount) return trending;
    return trending.slice(startIndex, startIndex + visibleCount);
  }, [trending, startIndex, visibleCount]);

  const totalPages = Math.max(1, maxStartIndex + 1);

  const handlePrev = () => {
    if (trending.length <= visibleCount) return;
    setStartIndex((prev) => (prev <= 0 ? maxStartIndex : prev - 1));
  };

  const handleNext = () => {
    if (trending.length <= visibleCount) return;
    setStartIndex((prev) => (prev >= maxStartIndex ? 0 : prev + 1));
  };

  if (loading) {
    return (
      <div className="py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Cargando menús en tendencia...</p>
        </div>
      </div>
    );
  }

  if (trending.length === 0) {
    return null;
  }

  return (
    <section className="border-b border-black py-16 lg:py-24 bg-gradient-to-b from-[var(--body)] to-[var(--body2)] border-t text-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 lg:mb-16"
        >
          <h2 className="text-4xl lg:text-5xl font-bold bg-clip-text text-[var(--letra)] mb-4">
            🔥 Menús en Tendencia
          </h2>
          <p className="text-xl text-[var(--letra)] max-w-2xl mx-auto">
            Los más pedidos esta semana. ¡No te los pierdas!
          </p>
        </motion.div>

        <div className="relative flex items-center">
          {trending.length > visibleCount && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Anterior menú en tendencia"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[var(--primario)] text-white border border-white/20 shadow-lg hover:bg-red-600 transition-colors shrink-0 mr-3 cursor-pointer"
            >
              ‹
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 w-full">
            {visibleItems.map((item) => (
              <ProductCard
                key={item.product_id}
                item={item}
                basePath="/product"
              />
            ))}
          </div>

          {trending.length > visibleCount && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Siguiente menú en tendencia"
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[var(--primario)] text-white border border-white/20 shadow-lg hover:bg-red-600 transition-colors shrink-0 ml-3 cursor-pointer"
            >
              ›
            </button>
          )}
        </div>

        {trending.length > visibleCount && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex sm:hidden items-center gap-4">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Anterior menú en tendencia"
                className="w-10 h-10 rounded-full bg-[var(--primario)] text-white border border-white/20 shadow flex items-center justify-center hover:bg-red-600 transition-colors"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Siguiente menú en tendencia"
                className="w-10 h-10 rounded-full bg-[var(--primario)] text-white border border-white/20 shadow flex items-center justify-center hover:bg-red-600 transition-colors"
              >
                ›
              </button>
            </div>

            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStartIndex(idx)}
                  aria-label={`Ir al grupo ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    startIndex === idx ? "w-7 bg-red-600" : "w-2.5 bg-white/30 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-10">
          <Link to="/menu">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-12 py-4 rounded-2xl font-semibold text-xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
            >
              Ver Todos los Productos
            </motion.button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default TrendingMenus;