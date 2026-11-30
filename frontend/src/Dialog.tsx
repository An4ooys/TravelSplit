import { useEffect, useRef, type ReactNode } from 'react';

export default function Dialog({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, []);
  return <dialog ref={ref} className={`workspace-dialog ${wide ? 'dialog-wide' : ''}`} onCancel={event => { event.preventDefault(); close.current(); }} onClick={event => { if (event.target === ref.current) close.current(); }}>
    <div className="dialog-heading"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Закрыть окно" onClick={onClose}>×</button></div>
    {children}
  </dialog>;
}
