import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config/api';
import ProductCard from '../Components/ProductCard';

const ComidaRapida = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/products?action=get_all`);
        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || 'Error al cargar productos');
        }

        // Filtrar solo categoría 3 (Comida Rápida)
        const comidaRapida = result.data
          .filter(product => Number(product.category_id) === 3)
          .map(product => ({
            ...product,
            precio: Number(product.precio),
            descuento: Number(product.descuento || 0),
            image_url: product.image_url
              ? `${API_BASE_URL.replace('/api', '')}${product.image_url}`
              : ''
          }));

        setProducts(comidaRapida);
      } catch (err) {
        console.error("Error fetching comida rápida:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  if (loading) {
    return (
      <div className="text-center pt-40 text-[var(--letra)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
        Cargando delicias rápidas...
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

  if (products.length === 0) {
    return (
      <div className="text-center pt-40 text-[var(--letra)]">
        No hay productos de comida rápida disponibles por el momento.
      </div>
    );
  }

  return (
    <section className="min-h-screen bg-[var(--body)] pt-28 pb-12 px-4 lg:px-8">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-serif italic font-bold text-[var(--letra)] mb-4">
            Disfruta de nuestra <span className="text-red-600">Comida Rápida</span>
          </h2>
          <p className="text-[var(--letra)]/70 text-lg font-light max-w-2xl mx-auto">
            Perfecta para compartir en familia o con amigos, ¡rápida y deliciosa!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12">
          {products.map((item) => (
            <ProductCard
              key={item.product_id}
              item={item}
              basePath="/product"
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ComidaRapida;