import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { API_BASE_URL } from "../config/api";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";

const IMAGE_BASE_URL = API_BASE_URL.replace("/api", "");

const ProductDetail = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { cart, addToCart, updateQuantity } = useCart();

  const cartRef = useRef(cart);
  cartRef.current = cart;

  const [product, setProduct] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [favorites, setFavorites] = useState([]);
  const [pendingFavorite, setPendingFavorite] = useState(null);
  const [cartFeedback, setCartFeedback] = useState("");

  const userId = user?.user_id ?? user?.id ?? null;

  const fetchFavoritesList = useCallback(async (uid) => {
    if (!uid) {
      setFavorites([]);
      return;
    }
    try {
      const res = await axios.get(`${API_BASE_URL}/favorites?user_id=${uid}`, {
        withCredentials: true,
      });
      setFavorites(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      console.error("Error cargando favoritos:", err);
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchProductAndIngredients = async () => {
      setLoading(true);
      setCartFeedback("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/products?action=get_product_with_ingredients&product_id=${encodeURIComponent(productId)}`,
          { credentials: "include" }
        );
        const result = await response.json();

        if (!active) return;

        if (!result.success || !result.data) {
          throw new Error(result.error || "Error al cargar producto");
        }

        const productData = result.data.product;
        const ingredientsData = Array.isArray(result.data.ingredients)
          ? result.data.ingredients.filter((ing) => ing && Number(ing.active ?? 1) !== 0)
          : [];

        if (!productData) {
          throw new Error("Producto no encontrado");
        }

        const resolvedImage = productData.image_url
          ? productData.image_url.startsWith("http")
            ? productData.image_url
            : `${IMAGE_BASE_URL}${productData.image_url}`
          : "";

        setProduct({
          ...productData,
          precio: Number(productData.precio || 0),
          descuento: Number(productData.descuento || 0),
          image_url: resolvedImage,
        });

        setIngredients(ingredientsData);

        const itemId = productData.product_id ?? productData.id ?? Number(productId);
        const existing = (cartRef.current || []).find(
          (item) => Number(item.id ?? item.product_id) === Number(itemId)
        );
        const initialQty = existing && Number(existing.quantity) > 0 ? Number(existing.quantity) : 1;
        setQuantity(initialQty);
      } catch (err) {
        if (active) {
          console.error("Error detallado:", err);
          setProduct(null);
          setIngredients([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProductAndIngredients();

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    fetchFavoritesList(userId);
  }, [userId, fetchFavoritesList]);

  useEffect(() => {
    if (!userId || !pendingFavorite) return;

    let active = true;

    const runPendingFavorite = async () => {
      try {
        await axios.post(
          `${API_BASE_URL}/favorites`,
          {
            id_user: userId,
            id_product: pendingFavorite.id,
          },
          { withCredentials: true }
        );

        if (active) {
          await fetchFavoritesList(userId);
        }
      } catch (err) {
        console.error("Error agregando favorito pendiente:", err);
      } finally {
        if (active) {
          setPendingFavorite(null);
          navigate(location.state?.from || `/product/${productId}`, { replace: true });
        }
      }
    };

    runPendingFavorite();

    return () => {
      active = false;
    };
  }, [userId, pendingFavorite, navigate, location.state, productId, fetchFavoritesList]);

  const itemId = product?.product_id ?? product?.id ?? Number(productId);
  const isFavorite = favorites.some(
    (item) => Number(item.id_product || item.product_id || item.id) === Number(itemId)
  );

  const precioConDescuento = product
    ? product.descuento > 0
      ? product.precio * (1 - product.descuento / 100)
      : product.precio
    : 0;

  const handleAddToCart = () => {
    if (!product) return;

    const unitPrice = Number(precioConDescuento.toFixed(2));
    const cartId = product.product_id ?? product.id ?? Number(productId);

    if (!user) {
      navigate("/login", {
        state: {
          from: location.pathname,
          addToCartProduct: {
            id: cartId,
            nombre: product.nombre,
            precio: unitPrice,
            imagen: product.image_url || product.imagen || "",
            quantity,
          },
        },
      });
      return;
    }

    const cartItem = {
      id: cartId,
      nombre: product.nombre,
      precio: unitPrice,
      imagen: product.image_url || product.imagen || "",
    };

    const existing = (cart || []).find(
      (item) => Number(item.id ?? item.product_id) === Number(cartId)
    );

    if (existing) {
      updateQuantity(cartId, quantity);
    } else {
      addToCart(cartItem, quantity);
    }

    setCartFeedback("¡Agregado al carrito!");
    window.setTimeout(() => setCartFeedback(""), 1800);
  };

  const handleFavorite = async () => {
    if (!product) return;

    const favoriteItem = {
      id: itemId,
      nombre: product.nombre,
      precio: Number(precioConDescuento.toFixed(2)),
      imagen: product.image_url || product.imagen || "",
    };

    if (!userId) {
      setPendingFavorite(favoriteItem);
      navigate("/login", {
        state: {
          from: location.pathname,
          addFavoriteProduct: favoriteItem,
        },
      });
      return;
    }

    try {
      if (isFavorite) {
        await axios.delete(`${API_BASE_URL}/favorites`, {
          data: {
            id_user: userId,
            id_product: itemId,
          },
          withCredentials: true,
        });
      } else {
        await axios.post(
          `${API_BASE_URL}/favorites`,
          {
            id_user: userId,
            id_product: itemId,
          },
          { withCredentials: true }
        );
      }

      await fetchFavoritesList(userId);
    } catch (err) {
      console.error("Error favorito:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[var(--body2)] to-[var(--body)] py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="animate-pulse">
            <div className="bg-[var(--body)] rounded-3xl p-8 shadow-2xl mb-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="h-96 bg-[var(--body2)] rounded-2xl"></div>
                <div>
                  <div className="h-12 bg-[var(--body2)] rounded-xl mb-6 w-3/4"></div>
                  <div className="space-y-4">
                    <div className="h-8 bg-[var(--body2)] rounded-lg w-full"></div>
                    <div className="h-6 bg-[var(--body2)] rounded-lg w-5/6"></div>
                    <div className="h-20 bg-[var(--body2)] rounded-2xl"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[var(--body)] to-[var(--body2)] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-[var(--letra)] mb-4">🍔 Producto no encontrado</h1>
          <Link
            to="/"
            className="inline-block bg-[var(--segundario)] text-[var(--letra)] px-8 py-3 rounded-2xl font-semibold hover:bg-red-600 transition-all"
          >
            ← Volver al menú
          </Link>
        </div>
      </div>
    );
  }

  const total = (quantity * precioConDescuento).toFixed(2);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--body)] to-[var(--body2)] py-12 lg:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex items-center text-sm text-[var(--letra)]/70 mb-8 flex-wrap gap-y-1">
          <Link to="/" className="hover:text-[var(--segundario)] transition-colors">🍔 Menú</Link>
          {product.nombre_categoria && (
            <>
              <span className="mx-2">/</span>
              <Link
                to={`/categoria/${encodeURIComponent(product.nombre_categoria)}`}
                className="font-semibold hover:text-[var(--segundario)] transition-colors"
              >
                {product.nombre_categoria}
              </Link>
            </>
          )}
          <span className="mx-2">/</span>
          <span className="font-bold text-[var(--segundario)]">{product.nombre}</span>
        </nav>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[var(--body)] shadow-2xl rounded-3xl overflow-hidden border border-[var(--body2)]/50"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:gap-12 p-8 lg:p-12 text-[var(--letra)]">
            <motion.div
              initial={{ scale: 0.9, rotateY: -10 }}
              animate={{ scale: 1, rotateY: 0 }}
              className="relative"
            >
              <img
                src={product.image_url || "/api-placeholder.jpg"}
                alt={product.nombre}
                className="w-full h-96 lg:h-[500px] object-cover rounded-2xl shadow-2xl hover:scale-105 transition-transform duration-500"
              />
              {Number(product.is_trending) === 1 && (
                <div className="absolute top-6 right-6">
                  <span className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-4 py-2 rounded-2xl font-bold shadow-xl">
                    🔥 En Tendencia
                  </span>
                </div>
              )}
            </motion.div>

            <div className="lg:pt-8 space-y-6">
              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <h1 className="text-4xl lg:text-5xl font-black mb-4 leading-tight">
                  {product.nombre}
                </h1>
                {product.descripcion && (
                  <p className="text-base text-[var(--letra)]/80 mb-4 leading-relaxed">
                    {product.descripcion}
                  </p>
                )}
                <div className="flex items-center gap-2 mb-6">
                  <div className="flex gap-1 text-yellow-400">
                    <span>⭐</span><span>⭐</span><span>⭐</span><span>⭐</span><span>⭐</span>
                  </div>
                  <span className="text-lg font-semibold text-[var(--letra)]/80">4.9 (1,247 reseñas)</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="space-y-4"
              >
                <div className="flex items-baseline gap-4 flex-wrap">
                  <span className="text-5xl lg:text-6xl font-black text-[var(--segundario)]">
                    ${precioConDescuento.toFixed(2)}
                  </span>
                  {product.descuento > 0 && (
                    <>
                      <span className="text-2xl text-[var(--letra)]/60 line-through">
                        ${product.precio.toFixed(2)}
                      </span>
                      <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                        {product.descuento}% OFF
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <label className="text-lg font-semibold text-[var(--letra)]">Cantidad</label>
                  <div className="flex items-center bg-[var(--body2)]/50 backdrop-blur-sm rounded-2xl p-1 border border-[var(--segundario)]/30">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-12 h-12 flex items-center justify-center text-xl font-bold text-[var(--letra)] hover:text-[var(--segundario)] transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-6 py-3 font-bold text-xl text-[var(--letra)]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-12 h-12 flex items-center justify-center text-xl font-bold text-[var(--letra)] hover:text-[var(--segundario)] transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="py-3">
                  <label className="text-lg font-semibold text-[var(--letra)]">
                    Total: <span className="text-[var(--segundario)] text-2xl font-black">${total}</span>
                  </label>
                  {product.descuento > 0 && (
                    <span className="text-2xl ml-2 text-[var(--letra)]/60 line-through">
                      ${(quantity * product.precio).toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-gradient-to-r from-[var(--segundario)] to-red-600 hover:from-red-600 hover:to-red-700 text-[var(--letra)] py-5 px-8 rounded-3xl font-black text-xl shadow-2xl hover:shadow-3xl transition-all duration-300 border border-[var(--segundario)]/50 cursor-pointer"
                    onClick={handleAddToCart}
                  >
                    {cartFeedback ? `✅ ${cartFeedback}` : "🛒 Agregar al Carrito"}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`py-5 px-8 rounded-3xl font-black text-xl shadow-2xl hover:shadow-3xl transition-all duration-300 border cursor-pointer ${
                      isFavorite
                        ? "bg-transparent border-red-500 text-red-500"
                        : "bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-900 hover:to-black text-[var(--letra)] border-gray-600/50"
                    }`}
                    onClick={handleFavorite}
                  >
                    {isFavorite ? "❤️ Eliminar" : "❤️ A Favoritos"}
                  </motion.button>
                </div>
              </motion.div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="px-8 lg:px-12 pb-12 pt-8 border-t border-[var(--body2)]/50 bg-[var(--body2)]/30"
          >
            <h2 className="text-3xl font-black mb-8 text-center text-[var(--letra)]">
              📝 Ingredientes
            </h2>

            {ingredients.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
                {ingredients.map((ing, index) => (
                  <div
                    key={`${ing.item_id ?? "ing"}-${index}`}
                    className="border border-[var(--segundario)]/30 p-6 rounded-2xl shadow-lg bg-[var(--body)]"
                  >
                    <h3 className="text-xl font-bold text-[var(--letra)] mb-2">
                      {ing.nombre || `Ingrediente #${ing.item_id}`}
                    </h3>
                    <p className="text-[var(--letra)]/80 font-medium">
                      {ing.quantity_required} {ing.unit || ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-[var(--letra)]/70 text-lg">
                No hay información de ingredientes disponible para este producto.
              </p>
            )}
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProductDetail;