import { X } from 'lucide-react';

export default function Modal({ open, title, onClose, children, footer, maxWidth = 600 }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal-box" style={{ maxWidth }}>
        <div className="modal-header">
          <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
