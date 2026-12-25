import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Spinner } from '../common/Spinner';
import { orderService } from '../../services/orderService';
import { parseApiError } from '../../utils/errorHandler';
import { triggerReceiptPrint } from '../../utils/printReceipt';
import { downloadA4ReceiptPdf } from '../../utils/receiptPdf';
import { A4InvoiceView } from './A4InvoiceView';
import { ThermalReceiptView } from './ThermalReceiptView';

export function ReceiptPreviewModal({
  isOpen,
  onClose,
  receipt,
  onReceiptUpdated,
}) {
  const [format, setFormat] = useState('a4'); // 'a4' | '80mm' | '58mm'
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [reprinting, setReprinting] = useState(false);

  if (!isOpen || !receipt) return null;

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    try {
      await downloadA4ReceiptPdf(receipt);
      toast.success(`Downloaded ${receipt.receipt_number}.pdf`);
    } catch {
      toast.error('Unable to generate PDF download.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handlePrintFormat(targetFormat) {
    setFormat(targetFormat);
    window.setTimeout(() => {
      triggerReceiptPrint(targetFormat);
    }, 30);
  }

  async function handleReprint() {
    setReprinting(true);
    try {
      const updated = await orderService.reprintReceipt(receipt.order_id);
      onReceiptUpdated?.(updated);
      toast.success(`Reprint #${updated.reprint_count} recorded for ${updated.receipt_number}`);
      window.setTimeout(() => {
        triggerReceiptPrint(format);
      }, 60);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to record receipt reprint.').message);
    } finally {
      setReprinting(false);
    }
  }

  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Receipt ${receipt.receipt_number}`}
        subtitle={`Order #${receipt.order_id} • ${receipt.customer?.name || ''}${
          receipt.reprint_count > 0 ? ` • Reprinted ${receipt.reprint_count}x` : ''
        }`}
        maxWidth="max-w-4xl"
      >
        {/* Format Switcher & Actions */}
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Receipt format preview"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
          >
            {[
              { id: 'a4', label: 'A4 Invoice' },
              { id: '80mm', label: '80mm Thermal' },
              { id: '58mm', label: '58mm Thermal' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={format === tab.id}
                onClick={() => setFormat(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  format === tab.id
                    ? 'bg-navy-800 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="btn-primary"
            >
              {downloadingPdf ? (
                <Spinner size="sm" className="border-white/40 border-t-white" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Download A4 PDF
            </button>

            <button
              type="button"
              onClick={() => handlePrintFormat('a4')}
              className="btn-secondary"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print A4
            </button>

            <button
              type="button"
              onClick={() => handlePrintFormat('80mm')}
              className="btn-secondary"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              80mm
            </button>

            <button
              type="button"
              onClick={() => handlePrintFormat('58mm')}
              className="btn-secondary"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              58mm
            </button>

            {receipt.order_status === 'completed' ? (
              <button
                type="button"
                onClick={handleReprint}
                disabled={reprinting}
                title="Increment reprint counter and print existing receipt"
                className="btn-secondary"
              >
                {reprinting ? (
                  <Spinner size="sm" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Reprint
              </button>
            ) : null}

            <Link
              to={`/orders/${receipt.order_id}/receipt`}
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-navy-700 hover:bg-navy-50"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Full View
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Receipt Preview Surface */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-100/70 p-4 sm:p-6">
          {format === 'a4' ? (
            <A4InvoiceView receipt={receipt} />
          ) : (
            <ThermalReceiptView receipt={receipt} width={format} />
          )}
        </div>
      </Modal>

      {/* Isolated Print Portal (hidden on screen, sole visible element during window.print) */}
      {portalTarget
        ? createPortal(
            <div className="receipt-print-portal hidden" aria-hidden="true">
              {format === 'a4' ? (
                <A4InvoiceView receipt={receipt} />
              ) : (
                <ThermalReceiptView receipt={receipt} width={format} />
              )}
            </div>,
            portalTarget
          )
        : null}
    </>
  );
}
