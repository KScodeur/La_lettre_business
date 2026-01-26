import React from 'react';

interface ConfirmToastProps {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmToast: React.FC<ConfirmToastProps> = ({
  title,
  description,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  onConfirm,
  onCancel,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
    <div className="w-[360px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 shadow-xl rounded-2xl p-4">
      <p className="font-bold text-slate-900">{title}</p>
      {description && <p className="text-sm text-slate-500 mt-1">{description}</p>}
      <div className="flex justify-end gap-2 mt-4">
        <button
          onClick={onCancel}
          className="px-3 py-2 text-slate-600 font-semibold hover:bg-slate-50 rounded-lg transition"
        >
          {cancelLabel}
        </button>
        <button
          onClick={onConfirm}
          className="px-3 py-2 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 transition"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);

export default ConfirmToast;
