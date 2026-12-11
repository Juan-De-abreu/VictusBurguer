import { useState } from 'react';
import { AlertCircle, Check, Loader2, PackageCheck, X } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

function orderReference(notification) {
  return notification?.order_number
    || (notification?.order_id ? `#${notification.order_id}` : 'tu pedido');
}

export function DeliveryConfirmDialog({ notification, onOpenChange, onSubmit }) {
  const open = Boolean(notification);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const resetFormState = () => {
    setRejecting(false);
    setReason('');
    setError('');
  };

  const handleOpenChange = (nextOpen) => {
    if (submitting) {
      return;
    }
    if (!nextOpen) {
      resetFormState();
    }
    onOpenChange(nextOpen);
  };

  const send = async (decision) => {
    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError('');

    const result = await onSubmit(notification, decision, decision === 'rechazada' ? reason : '');

    if (result?.ok) {
      setSubmitting(false);
      resetFormState();
      onOpenChange(false);
      return;
    }

    setSubmitting(false);
    setError(result?.error || 'No pudimos guardar tu respuesta. Intenta de nuevo.');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="border-red-500/30 bg-[var(--primario)] text-white sm:max-w-md"
        onEscapeKeyDown={(event) => {
          if (submitting) {
            event.preventDefault();
          }
        }}
        onInteractOutside={(event) => {
          if (submitting) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader className="text-left">
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-100">
              <PackageCheck size={14} aria-hidden="true" /> Entrega
            </span>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
              className="rounded-full p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)] disabled:opacity-50"
              aria-label="Cerrar confirmación de entrega"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <DialogTitle className="text-left text-lg font-bold leading-snug text-white">
            El Uber confirmó la entrega, ¿la entrega está en tus manos?
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-white/70">
            Pedido {orderReference(notification)}. Tu respuesta queda registrada y no se puede cambiar después.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-500/15 px-3 py-2 text-sm text-red-100"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {!rejecting ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => send('confirmada')}
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <Check size={18} aria-hidden="true" />
              )}
              Sí, la recibí
            </button>
            <button
              type="button"
              onClick={() => setRejecting(true)}
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X size={18} aria-hidden="true" />
              No la recibí
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <label
              htmlFor="client-delivery-reason"
              className="block text-sm font-semibold text-white/85"
            >
              Motivo <span className="font-normal text-white/60">(opcional)</span>
            </label>
            <textarea
              id="client-delivery-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              rows={3}
              disabled={submitting}
              placeholder="Cuéntanos qué pasó con tu pedido"
              className="w-full resize-none rounded-xl border border-white/25 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/40 focus:border-red-300/60 focus:outline-none focus:ring-2 focus:ring-[var(--segundario)] disabled:opacity-60"
            />
            <p className="text-right text-xs text-white/50">{reason.length}/500</p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setRejecting(false)}
                disabled={submitting}
                className="flex-1 rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)] disabled:opacity-60"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={() => send('rechazada')}
                disabled={submitting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                ) : (
                  <X size={18} aria-hidden="true" />
                )}
                Enviar respuesta
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-white/50">
          Si cierras sin responder, la confirmación seguirá pendiente.
        </p>
      </DialogContent>
    </Dialog>
  );
}

export default DeliveryConfirmDialog;