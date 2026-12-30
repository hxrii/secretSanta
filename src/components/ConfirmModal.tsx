"use client";
import { useAction } from "@/lib/useAction";
import { Modal } from "./Modal";

type Props = {
  title: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  children: React.ReactNode;
};

export function ConfirmModal({ title, confirmLabel, onConfirm, onClose, children }: Props) {
  const { busy, error, run } = useAction();
  return (
    <Modal title={title} onClose={onClose}>
      <p>{children}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="btn quiet" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={busy} onClick={async () => (await run(onConfirm)) && onClose()}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
