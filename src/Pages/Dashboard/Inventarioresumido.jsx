import { useEffect, useState } from "react";
import { PackageCheck, PackageX } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatNumber } from "../../lib/format";
import PageHeader from "../../Components/dashboard/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
} from "../../Components/dashboard/States";
import { Card, CardContent } from "@/Components/ui/card";

const InventarioResumido = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/inventory?status=low`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || "Error cargando inventario");
        }
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setItems(list);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Error de red");
        setItems([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventario resumido"
        description="Lo que está por debajo del mínimo en cocina. Pedí reposición antes del próximo servicio."
        actions={<StatusPill tone={items.length ? "brand" : "neutral"}>{items.length} insumos</StatusPill>}
      />

      {loading ? (
        <LoadingState label="Cargando inventario resumido…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="Todo el inventario está sobre el mínimo"
          description="No hay insumos urgentes en este momento. Revisá de nuevo después del servicio."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const available = Number(item.stock_available || 0);
            const urgent = available <= 0;
            return (
              <Card key={item.item_id} className="gap-0 py-0">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {item.nombre || "Insumo sin nombre"}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {item.descripcion || "Sin descripción"}
                      </p>
                    </div>
                    <StatusPill tone={urgent ? "danger" : "warning"}>
                      {urgent ? "Agotado" : "Crítico"}
                    </StatusPill>
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2.5 text-center">
                    <div>
                      <dt className="text-[10px] text-muted-foreground">Disponible</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        {formatNumber(available, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-muted-foreground">Reservado</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        {formatNumber(item.stock_reserved || 0, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-muted-foreground">Mínimo</dt>
                      <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        {formatNumber(item.stock_min || 0, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })}
                      </dd>
                    </div>
                  </dl>

                  {urgent ? (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-brand-soft">
                      <PackageX className="size-3.5" aria-hidden="true" />
                      Sin stock disponible
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default InventarioResumido;
