import { useEffect, useState } from "react";
import { PackageSearch } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatNumber } from "../../lib/format";
import PageHeader from "../../Components/dashboard/PageHeader";
import Panel from "../../Components/dashboard/Panel";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
} from "../../Components/dashboard/States";

const LeastSoldProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchLeastSoldProducts = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/least_sold_products`, {
          signal: controller.signal,
        });
        const data = await res.json();

        if (!res.ok || data.error) {
          throw new Error(data.error || "Error cargando productos");
        }

        setProducts(Array.isArray(data.data) ? data.data : []);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Error de red");
        setProducts([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchLeastSoldProducts();
    return () => controller.abort();
  }, [reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productos menos vendidos"
        description="Los que menos rotan. Revisalos antes de invertir en ingredientes o espacio de menú."
        actions={
          <StatusPill tone="neutral">{products.length} productos</StatusPill>
        }
      />

      <Panel
        title="Baja rotación"
        description="Ordenado de menor a mayor cantidad vendida."
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando productos con menor rotación…" rows={6} />
          </div>
        ) : error ? (
          <div className="px-5 py-4">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="Sin registros de ventas"
            description="Cuando existan pedidos, acá vas a ver qué productos necesitan una revisión."
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40 text-left">
                  <th className="w-12 px-4 py-3 font-medium text-muted-foreground">#</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Producto</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Descripción</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Precio</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Vendidos</th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ingresos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {products.map((item, index) => {
                  const sold = Number(item.total_sold || 0);
                  return (
                    <tr key={item.product_id || index} className="transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {item.nombre || "Sin nombre"}
                      </td>
                      <td
                        className="max-w-[280px] truncate px-4 py-3 text-muted-foreground"
                        title={item.descripcion}
                      >
                        {item.descripcion || "Sin descripción"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        ${formatNumber(item.precio)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <StatusPill tone={sold === 0 ? "brand" : "warning"}>
                          {sold} ud.
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {formatNumber(item.total_revenue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
};

export default LeastSoldProducts;
