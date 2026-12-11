import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bike,
  Car,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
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

const EMPTY_VEHICLE_FORM = {
  vehicle_id: null,
  tipo_vehiculo: "carro",
  marca: "",
  modelo: "",
  placa: "",
  color: "",
  is_active: true,
};

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60";

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const VehiculosAjustes = () => {
  const { user } = useAuth();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const driverUserId = Number(user?.user_id || user?.id || 0);
  const isDriver = role === 1;

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(isDriver);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState(EMPTY_VEHICLE_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchVehicles = useCallback(
    async (signal) => {
      if (!isDriver || !driverUserId) {
        setVehicles([]);
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/drivers?action=vehicles&driver_user_id=${driverUserId}`,
        { signal }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "No se pudieron cargar los vehículos");
      }
      setVehicles(normalizeList(data));
      setLoadError("");
    },
    [isDriver, driverUserId]
  );

  useEffect(() => {
    if (!isDriver) return undefined;
    if (!driverUserId) {
      setLoading(false);
      setLoadError("Tu usuario no tiene un identificador válido de repartidor.");
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      try {
        await fetchVehicles(controller.signal);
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
  }, [isDriver, driverUserId, reloadKey, fetchVehicles]);

  const reload = () => {
    setLoadError("");
    setReloadKey((key) => key + 1);
  };

  const openDialog = (vehicle = null) => {
    setFormError("");
    if (!vehicle) {
      setEditMode(false);
      setFormData({
        ...EMPTY_VEHICLE_FORM,
        is_active: vehicles.length === 0,
      });
      setDialogOpen(true);
      return;
    }

    setEditMode(true);
    setFormData({
      vehicle_id: Number(vehicle.vehicle_id),
      tipo_vehiculo: vehicle.tipo_vehiculo || "carro",
      marca: vehicle.marca || "",
      modelo: vehicle.modelo || "",
      placa: vehicle.placa || "",
      color: vehicle.color || "",
      is_active: Boolean(Number(vehicle.is_active)),
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditMode(false);
    setFormError("");
    setFormData(EMPTY_VEHICLE_FORM);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const marca = formData.marca.trim();
    const modelo = formData.modelo.trim();
    const placa = formData.placa.trim().toUpperCase();
    const color = formData.color.trim();

    if (!marca || !modelo || !placa) {
      setFormError("Completá la marca, el modelo y la placa del vehículo.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editMode ? "update" : "create",
          driver_user_id: driverUserId,
          vehicle_id: editMode ? formData.vehicle_id : undefined,
          tipo_vehiculo: formData.tipo_vehiculo,
          marca,
          modelo,
          placa,
          color: color || null,
          is_active: formData.is_active ? 1 : 0,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo guardar el vehículo");
      }

      closeDialog();
      setFeedback({
        type: "success",
        text: editMode
          ? "Vehículo actualizado correctamente."
          : "Vehículo agregado correctamente.",
      });
      await fetchVehicles();
    } catch (err) {
      setFormError(err.message || "Error de conexión con el servidor");
    } finally {
      setSaving(false);
    }
  };

  const handleSetActive = async (vehicle) => {
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          driver_user_id: driverUserId,
          vehicle_id: Number(vehicle.vehicle_id),
          tipo_vehiculo: vehicle.tipo_vehiculo,
          marca: vehicle.marca,
          modelo: vehicle.modelo,
          placa: vehicle.placa,
          color: vehicle.color || null,
          is_active: 1,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo activar el vehículo");
      }
      setFeedback({
        type: "success",
        text: `Vehículo ${vehicle.placa} marcado como activo.`,
      });
      await fetchVehicles();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Error de conexión" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          driver_user_id: driverUserId,
          vehicle_id: Number(deleteTarget.vehicle_id),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "No se pudo eliminar el vehículo");
      }

      setFeedback({ type: "success", text: "Vehículo eliminado." });
      setDeleteTarget(null);
      await fetchVehicles();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Error de conexión" });
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const activeCount = vehicles.filter((v) => Number(v.is_active) === 1).length;
    const carsCount = vehicles.filter((v) => v.tipo_vehiculo === "carro").length;
    const bikesCount = vehicles.filter((v) => v.tipo_vehiculo === "moto").length;
    return {
      total: vehicles.length,
      active: activeCount,
      cars: carsCount,
      motos: bikesCount,
    };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return vehicles;
    return vehicles.filter((v) =>
      [v.marca, v.modelo, v.placa, v.color, v.tipo_vehiculo]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term))
    );
  }, [vehicles, search]);

  if (!isDriver) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Ajustes de vehículo"
          description="Administrá tus vehículos para realizar entregas."
          meta="Reparto"
        />
        <Panel contentClassName="p-0">
          <EmptyState
            icon={Car}
            title="Vista exclusiva para repartidores"
            description="Iniciá sesión con una cuenta de repartidor para gestionar tus vehículos."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard">Volver al inicio</Link>
              </Button>
            }
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajustes y vehículos"
        description="Registrá y gestioná tu carro, moto o bicicleta para poder tomar pedidos."
        meta="Reparto"
        actions={
          <Button type="button" size="sm" onClick={() => openDialog()}>
            <Plus className="size-4" aria-hidden="true" />
            Añadir vehículo
          </Button>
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
        <ErrorState message={loadError} onRetry={reload} />
      ) : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[
          { label: "Vehículos registrados", value: stats.total },
          { label: "Activos", value: stats.active },
          { label: "Carros", value: stats.cars },
          { label: "Motos", value: stats.motos },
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
        title="Mis vehículos"
        description={
          loading
            ? "Cargando vehículos…"
            : `${filteredVehicles.length} de ${vehicles.length} vehículos`
        }
        action={
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar marca, modelo o placa"
              aria-label="Buscar vehículo"
              className="h-9 pl-8 sm:w-60"
            />
          </div>
        }
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando vehículos…" rows={4} />
          </div>
        ) : filteredVehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No tenés vehículos registrados"
            description="Añadí tu carro o vehículo para habilitar la toma de pedidos."
            action={
              <Button type="button" size="sm" onClick={() => openDialog()}>
                <Plus className="size-4" aria-hidden="true" />
                Añadir vehículo
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {filteredVehicles.map((vehicle) => {
              const isActive = Number(vehicle.is_active) === 1;
              const Icon = vehicle.tipo_vehiculo === "carro" ? Car : Bike;

              return (
                <li
                  key={vehicle.vehicle_id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {vehicle.marca} {vehicle.modelo}
                        </p>
                        <StatusPill tone={isActive ? "success" : "neutral"}>
                          {isActive ? "Activo" : "Inactivo"}
                        </StatusPill>
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">
                        {vehicle.tipo_vehiculo} · Placa: {vehicle.placa}
                        {vehicle.color ? ` · Color: ${vehicle.color}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {!isActive ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={saving}
                        onClick={() => handleSetActive(vehicle)}
                      >
                        Activar
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openDialog(vehicle)}
                      aria-label={`Editar vehículo ${vehicle.placa}`}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(vehicle)}
                      aria-label={`Eliminar vehículo ${vehicle.placa}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Dialog open={dialogOpen} onOpenChange={(open) => (!open ? closeDialog() : null)}>
        <DialogContent className="bg-card font-sans sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              {editMode ? "Editar vehículo" : "Añadir vehículo"}
            </DialogTitle>
            <DialogDescription className="leading-6">
              Registrá los datos de tu vehículo para repartir pedidos.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tipo_vehiculo">Tipo de vehículo</Label>
                <select
                  id="tipo_vehiculo"
                  value={formData.tipo_vehiculo}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, tipo_vehiculo: e.target.value }))
                  }
                  className={selectClassName}
                >
                  <option value="carro">Carro</option>
                  <option value="moto">Moto</option>
                  <option value="bicicleta">Bicicleta</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="placa">Placa</Label>
                <Input
                  id="placa"
                  value={formData.placa}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, placa: e.target.value.toUpperCase() }))
                  }
                  placeholder="Ej: AB123CD"
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="marca">Marca</Label>
                <Input
                  id="marca"
                  value={formData.marca}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, marca: e.target.value }))
                  }
                  placeholder="Ej: Toyota, Hyundai"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="modelo">Modelo</Label>
                <Input
                  id="modelo"
                  value={formData.modelo}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, modelo: e.target.value }))
                  }
                  placeholder="Ej: Corolla, Accent"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="color">Color (opcional)</Label>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, color: e.target.value }))
                }
                placeholder="Ej: Plateado"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="size-4 rounded border-input"
              />
              Usar como vehículo activo para entregas
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Guardando…" : editMode ? "Guardar cambios" : "Registrar vehículo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}
      >
        <DialogContent className="bg-card font-sans sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-normal">
              Eliminar vehículo
            </DialogTitle>
            <DialogDescription>
              ¿Seguro que querés eliminar el vehículo{" "}
              <strong>
                {deleteTarget?.marca} {deleteTarget?.modelo} ({deleteTarget?.placa})
              </strong>
              ?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Eliminando…" : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VehiculosAjustes;