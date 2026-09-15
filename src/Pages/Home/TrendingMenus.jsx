import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import ProductCard from "../../Components/ProductCard";
import { API_BASE_URL } from '../../config/api';

const TrendingMenus = () => {
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/products?action=get_all`);
        const result = await response.json();

        if (result.success && Array.isArray(result.data)) {
          // Filtrar solo los que tienen is_trending = 1
          const trendingProducts = result.data
            .filter(product => Number(product.is_trending) === 1)
            .slice(0, 3);

          setTrending(trendingProducts);
        }
      } catch (error) {
        console.error("Error cargando trending:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrending();
  }, []);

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
    return null; // No mostrar la sección si no hay productos trending
  }

  return (
    <section className="border-b border-black py-16 lg:py-24 bg-gradient-to-b from-[var(--body)] to-[var(--body2)] border-t text-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Título */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl lg:text-5xl font-bold bg-clip-text text-[var(--letra)] mb-4">
            🔥 Menús en Tendencia
          </h2>
          <p className="text-xl text-[var(--letra)] max-w-2xl mx-auto">
            Los más pedidos esta semana. ¡No te los pierdas!
          </p>
        </motion.div>

        {/* Grid Trending */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {trending.map((item) => (
            <ProductCard
              key={item.product_id}
              item={{
                ...item,
                precio: Number(item.precio),
                descuento: Number(item.descuento || 0),
                image_url: item.image_url
                  ? `${API_BASE_URL.replace('/api', '')}${item.image_url}`
                  : ''
              }}
              basePath="/product"
            />
          ))}
        </div>

        {/* Botón Ver Más */}
        <div className="mt-10">
          <Link to="/ComidaRapida">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-12 py-4 rounded-2xl font-semibold text-xl shadow-md hover:shadow-lg transition-all duration-300"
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