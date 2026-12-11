import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { formatDate } from "../../lib/format";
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

const ROLE_OPTIONS = [
  { value: 1, label: "Uber · reparto" },
  { value: 2, label: "Chef · cocina" },
  { value: 3, label: "Contador · administración" },
  { value: 4, label: "Admin · control total" },
];

const roleLabel = (role) => {
  switch (Number(role)) {
    case 0:
      return "Cliente";
    case 1:
      return "Uber";
    case 2:
      return "Chef";
    case 3:
      return "Contador";
    case 4:
      return "Admin";
    default:
      return "Sin rol";
  }
};

const roleTone = (role) => {
  switch (Number(role)) {
    case 1:
      return "warning";
    case 2:
      return "brand";
    case 3:
      return "success";
    case 4:
      return "danger";
    default:
      return "neutral";
  }
};

const AccountDialog = ({ account, onClose, onSubmit }) => {
  const isEdit = Boolean(account);
  const [form, setForm] = useState({
    nombre: account?.nombre ?? "",
    email: account?.email ?? "",
    telefono: account?.telefono ?? "",
    password: "",
    rol: account ? Number(account.rol) || 1 : 1,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: name === "rol" ? Number(value) : value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.nombre.trim() || !form.email.trim()) {
      setError("El nombre y el correo son obligatorios.");
      return;
    }

    if (!isEdit && form.password.trim().length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setSaving(true);
    const message = await onSubmit({
      ...(isEdit ? { user_id: account.user_id } : {}),
      nombre: form.nombre.trim(),
      email: form.email.trim(),
      telefono: form.telefono.trim(),
      rol: Number(form.rol),
      ...(form.password.trim()
        ? isEdit
          ? { contraseña: form.password.trim() }
          : { password: form.password.trim() }
        : {}),
    });
    setSaving(false);

    if (message) {
      setError(message);
      return;
    }

    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal tracking-tight">
            {isEdit ? `Editar cuenta #${account.user_id}` : "Nueva cuenta"}
          </DialogTitle>
          <DialogDescription className="leading-6">
            {isEdit
              ? "Actualizá los datos del usuario. La contraseña solo cambia si escribís una nueva."
              : "Creá un acceso para el equipo. El usuario podrá iniciar sesión con este correo y contraseña."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cuenta-nombre">Nombre completo</Label>
            <Input
              id="cuenta-nombre"
              name="nombre"
              value={form.nombre}
              onChange={update}
              autoComplete="name"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cuenta-email">Correo electrónico</Label>
            <Input
              id="cuenta-email"
              type="email"
              name="email"
              value={form.email}
              onChange={update}
              autoComplete="email"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cuenta-telefono">Teléfono</Label>
            <Input
              id="cuenta-telefono"
              type="tel"
              name="telefono"
              value={form.telefono}
              onChange={update}
              autoComplete="tel"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cuenta-password">
              {isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}
            </Label>
            <div className="relative">
              <Input
                id="cuenta-password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={update}
                autoComplete="new-password"
                placeholder={isEdit ? "Dejar vacío para no cambiarla" : "Mínimo 6 caracteres"}
                required={!isEdit}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cuenta-rol">Rol</Label>
            <select
              id="cuenta-rol"
              name="rol"
              value={form.rol}
              onChange={update}
              required
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {form.rol === 4 ? (
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-soft" aria-hidden="true" />
                Admin tiene acceso a todas las secciones del panel.
              </p>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.05] px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : isEdit ? (
                <Pencil className="size-4" aria-hidden="true" />
              ) : (
                <UserPlus className="size-4" aria-hidden="true" />
              )}
              {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear cuenta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const DeleteDialog = ({ account, onClose, onConfirm, saving }) => (
  <Dialog open onOpenChange={(open) => (!open ? onClose() : null)}>
    <DialogContent className="bg-card font-sans sm:max-w-sm">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl font-normal tracking-tight">
          Eliminar cuenta
        </DialogTitle>
        <DialogDescription className="leading-6">
          Vas a eliminar a <strong>{account.nombre}</strong> ({account.email}). Esta acción no se
          puede deshacer.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        <Button type="button" variant="destructive" onClick={onConfirm} disabled={saving}>
          {saving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="size-4" aria-hidden="true" />
          )}
          {saving ? "Eliminando…" : "Eliminar"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const Cuentas = () => {
  const { user } = useAuth();
  const currentUserId = Number(user?.user_id || user?.id || 0);

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("todos");

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users`, { signal: controller.signal });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          throw new Error(data?.error || "No se pudieron cargar las cuentas");
        }
        setAccounts(Array.isArray(data.data) ? data.data : []);
        setLoadError("");
      } catch (error) {
        if (error.name === "AbortError") return;
        setLoadError(error.message || "Error de red");
        setAccounts([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [reloadKey]);

  const reload = () => {
    setLoading(true);
    setLoadError("");
    setReloadKey((key) => key + 1);
  };

  const saveAccount = async (payload, mode) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        return data?.error || "No se pudo guardar la cuenta";
      }
      setFeedback({
        type: "success",
        text: mode === "edit" ? "Cuenta actualizada correctamente." : "Cuenta creada correctamente.",
      });
      setLoading(true);
      setReloadKey((key) => key + 1);
      return null;
    } catch {
      return "Error de conexión con el servidor";
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: deleting.user_id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        setFeedback({ type: "error", text: data?.error || "No se pudo eliminar la cuenta" });
        return;
      }
      setFeedback({ type: "success", text: "Cuenta eliminada." });
      setDeleting(null);
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch {
      setFeedback({ type: "error", text: "Error de conexión con el servidor" });
    } finally {
      setDeleteSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return accounts.filter((account) => {
      const matchesRole = roleFilter === "todos" || Number(account.rol) === Number(roleFilter);
      const matchesSearch =
        !term ||
        [account.nombre, account.email, account.telefono]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      return matchesRole && matchesSearch;
    });
  }, [accounts, search, roleFilter]);

  const stats = useMemo(
    () => ({
      total: accounts.length,
      reparto: accounts.filter((account) => Number(account.rol) === 1).length,
      cocina: accounts.filter((account) => Number(account.rol) === 2).length,
      admin: accounts.filter((account) => [3, 4].includes(Number(account.rol))).length,
    }),
    [accounts]
  );

  const isSelf = (account) => Number(account.user_id) === currentUserId;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cuentas"
        description="Equipo, roles y accesos al panel. Cada persona debe tener su propia cuenta."
        meta="Administración"
        actions={
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <UserPlus className="size-4" aria-hidden="true" />
            Nueva cuenta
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { icon: Users, label: "Cuentas totales", value: stats.total },
          { icon: Users, label: "Reparto", value: stats.reparto },
          { icon: Users, label: "Cocina", value: stats.cocina },
          { icon: ShieldCheck, label: "Administración", value: stats.admin },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl border border-border bg-card px-4 py-3">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2 font-display text-2xl leading-none tabular-nums text-foreground">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{item.label}</p>
            </div>
          );
        })}
      </div>

      <Panel
        title="Equipo y accesos"
        description={
          search || roleFilter !== "todos"
            ? `${filtered.length} de ${accounts.length} cuentas`
            : "Todas las cuentas registradas, incluyendo clientes de la tienda."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar nombre, correo o teléfono"
                className="h-8 w-56 pl-8 text-xs"
                aria-label="Buscar cuentas"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              aria-label="Filtrar por rol"
              className="h-8 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="todos">Todos los roles</option>
              <option value="0">Clientes</option>
              <option value="1">Uber</option>
              <option value="2">Chef</option>
              <option value="3">Contador</option>
              <option value="4">Admin</option>
            </select>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Actualizar
            </Button>
          </div>
        }
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando cuentas…" rows={6} />
          </div>
        ) : loadError ? (
          <div className="px-5 py-4">
            <ErrorState message={loadError} onRetry={reload} />
          </div>
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No hay cuentas registradas"
            description="Creá la primera cuenta para que alguien del equipo pueda entrar al panel."
            action={
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <UserPlus className="size-4" aria-hidden="true" />
                Nueva cuenta
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No hay coincidencias"
            description="Probá con otro término de búsqueda o cambiá el filtro de rol."
          />
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Usuario</th>
                  <th className="px-4 py-3 font-medium">Correo</th>
                  <th className="px-4 py-3 font-medium">Rol</th>
                  <th className="px-4 py-3 font-medium">Teléfono</th>
                  <th className="px-4 py-3 font-medium">Creada</th>
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((account) => (
                  <tr key={account.user_id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      #{account.user_id}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        {account.nombre}
                        {isSelf(account) ? (
                          <span className="text-[11px] font-normal text-muted-foreground">(vos)</span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{account.email}</td>
                    <td className="px-4 py-3">
                      <StatusPill tone={roleTone(account.rol)}>{roleLabel(account.rol)}</StatusPill>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{account.telefono || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatDate(account.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(account)}
                          aria-label={`Editar a ${account.nombre}`}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleting(account)}
                          disabled={isSelf(account)}
                          title={isSelf(account) ? "No podés eliminar tu propia cuenta" : undefined}
                          aria-label={`Eliminar a ${account.nombre}`}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          Eliminar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {createOpen ? (
        <AccountDialog
          onClose={() => setCreateOpen(false)}
          onSubmit={(payload) => saveAccount(payload, "create")}
        />
      ) : null}

      {editing ? (
        <AccountDialog
          account={editing}
          onClose={() => setEditing(null)}
          onSubmit={(payload) => saveAccount(payload, "edit")}
        />
      ) : null}

      {deleting ? (
        <DeleteDialog
          account={deleting}
          saving={deleteSaving}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      ) : null}
    </div>
  );
};

export default Cuentas;
