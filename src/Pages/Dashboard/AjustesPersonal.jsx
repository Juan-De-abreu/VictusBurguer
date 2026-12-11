import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import { cn } from "@/lib/utils";
import PageHeader from "../../Components/dashboard/PageHeader";
import { LoadingState } from "../../Components/dashboard/States";
import { Button } from "@/Components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";

/**
 * Ajustes de la cuenta del usuario.
 * - Con `onClose` se comporta como modal dentro del panel (`Mi cuenta`).
 * - Sin `onClose` se renderiza como página en `/dashboard/ajustes-de-cuenta`.
 */
const AjustesPersonal = ({ isOpen = false, onClose }) => {
  const pageMode = typeof onClose !== "function";
  const active = pageMode || isOpen;

  const { user, token, login } = useAuth();
  const userId = user?.user_id || user?.id;
  const formId = useId();
  const closeTimer = useRef(null);

  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    telefono: "",
    contraseña: "",
  });
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!active || !userId) return undefined;
    const controller = new AbortController();

    const cargarUsuario = async () => {
      setLoading(true);
      setFeedback(null);
      try {
        const response = await fetch(`${API_BASE_URL}/users?user_id=${userId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "No se pudo cargar el usuario");
        }

        setFormData({
          nombre: data.data.nombre || "",
          email: data.data.email || "",
          telefono: data.data.telefono || "",
          contraseña: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setFeedback({ type: "error", text: error.message || "Error al cargar el usuario" });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    cargarUsuario();
    return () => controller.abort();
  }, [active, userId, token]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setFeedback(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!userId) return;

    if (!formData.nombre.trim() || !formData.email.trim() || !formData.telefono.trim()) {
      setFeedback({ type: "error", text: "El nombre, el correo y el teléfono son obligatorios." });
      return;
    }

    const payload = {
      user_id: userId,
      nombre: formData.nombre.trim(),
      email: formData.email.trim(),
      telefono: formData.telefono.trim(),
    };

    if (formData.contraseña.trim() !== "") {
      payload.contraseña = formData.contraseña.trim();
    }

    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Error al actualizar");
      }

      login(token, {
        ...user,
        nombre: payload.nombre,
        email: payload.email,
        telefono: payload.telefono,
      });

      setFeedback({ type: "success", text: "Datos actualizados correctamente." });
      if (!pageMode) {
        closeTimer.current = setTimeout(() => onClose?.(), 1400);
      }
    } catch (error) {
      setFeedback({ type: "error", text: error.message || "Error de conexión" });
    } finally {
      setSaving(false);
    }
  };

  const feedbackBlock = feedback ? (
    <div
      role={feedback.type === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
        feedback.type === "error"
          ? "border-destructive/25 bg-destructive/[0.05] text-destructive"
          : "border-success/30 bg-success/10 text-success"
      )}
    >
      {feedback.type === "error" ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      )}
      <span>{feedback.text}</span>
    </div>
  ) : null;

  const formBody = loading ? (
    <LoadingState label="Cargando tus datos…" rows={4} />
  ) : (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-nombre`}>Nombre completo</Label>
        <Input
          id={`${formId}-nombre`}
          name="nombre"
          value={formData.nombre}
          onChange={handleChange}
          autoComplete="name"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-email`}>Correo electrónico</Label>
        <Input
          id={`${formId}-email`}
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          autoComplete="email"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-telefono`}>Teléfono</Label>
        <Input
          id={`${formId}-telefono`}
          type="tel"
          name="telefono"
          value={formData.telefono}
          onChange={handleChange}
          autoComplete="tel"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${formId}-password`}>Nueva contraseña</Label>
        <Input
          id={`${formId}-password`}
          type="password"
          name="contraseña"
          value={formData.contraseña}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="Dejar vacío para no cambiarla"
        />
      </div>

      {feedbackBlock}

      <div className={cn("flex gap-2 pt-2", pageMode ? "justify-end" : "justify-between")}>
        {pageMode ? null : (
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {saving ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );

  if (pageMode) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Mi cuenta"
          description="Actualizá tu nombre, correo y teléfono. La contraseña solo cambia si escribís una nueva."
          meta="Cuenta"
        />
        <div className="max-w-xl rounded-xl border border-border bg-card p-5">{formBody}</div>
      </div>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => (!open ? onClose?.() : null)}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal tracking-tight">
            Mi cuenta
          </DialogTitle>
          <DialogDescription className="leading-6">
            Actualizá tu nombre, correo y teléfono. La contraseña solo cambia si escribís
            una nueva.
          </DialogDescription>
        </DialogHeader>

        <DialogClose className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          <X className="size-4" aria-hidden="true" />
          <span className="sr-only">Cerrar</span>
        </DialogClose>

        {formBody}
      </DialogContent>
    </Dialog>
  );
};

export default AjustesPersonal;
