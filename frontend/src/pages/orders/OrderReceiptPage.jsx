import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, FilePlus2, Printer, RefreshCw } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { PageLoader, Spinner } from '../../components/common/Spinner';
import { A4InvoiceView } from '../../components/receipts/A4InvoiceView';
import { ThermalReceiptView } from '../../components/receipts/ThermalReceiptView';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { orderService } from '../../services/orderService';
import { parseApiError } from '../../utils/errorHandler';
import { triggerReceiptPrint } from '../../utils/printReceipt';
import { downloadA4ReceiptPdf } from '../../utils/receiptPdf';

export function OrderReceiptPage() {
  usePageMeta({ title: 'Order Receipt', isPublic: false });
  const { id } = useParams();
  const { reportStaffAccess } = useAuth();

  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [format, setFormat] = useState('a4');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [reprinting, setReprinting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const orderData = await orderService.getById(id);
      reportStaffAccess(true);
      setOrder(orderData);

      try {
        const receiptData = await orderService.getReceipt(id);
        setReceipt(receiptData);
      } catch (recErr) {
        if (recErr?.response?.status === 404) {
          setReceipt(null);
        } else {
          throw recErr;
        }
      }
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to load receipt.');
      if (parsed.isPermissionError) reportStaffAccess(false);
      setError(parsed);
    } finally {
      setLoading(false);
    }
  }, [id, reportStaffAccess]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const data = await orderService.generateReceipt(id);
      setReceipt(data);
      toast.success(`Receipt ${data.receipt_number} generated.`);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to generate receipt.').message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownloadPdf() {
    if (!receipt) return;
    setDownloadingPdf(true);
    try {
      await downloadA4ReceiptPdf(receipt);
      toast.success(`Downloaded ${receipt.receipt_number}.pdf`);
    } catch {
      toast.error('Failed to generate A4 PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handlePrint(targetFormat) {
    setFormat(targetFormat);
    window.setTimeout(() => {
      triggerReceiptPrint(targetFormat);
    }, 30);
  }

  async function handleReprint() {
    if (!receipt) return;
    setReprinting(true);
    try {
      const updated = await orderService.reprintReceipt(id);
      setReceipt(updated);
      toast.success(`Reprint #${updated.reprint_count} recorded.`);
      window.setTimeout(() => {
        triggerReceiptPrint(format);
      }, 60);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to record reprint.').message);
    } finally {
      setReprinting(false);
    }
  }

  if (loading) {
    return <PageLoader message="Loading order receipt..." />;
  }

  if (error || !order) {
    return (
      <div className="animate-page-enter">
        <PageHeader title={`Order #${id} Receipt`} backTo={`/orders/${id}`} backLabel="Back to Order" />
        <ErrorState
          message={error?.message || 'Order not found.'}
          isPermissionError={error?.isPermissionError}
          onRetry={loadData}
        />
      </div>
    );
  }

  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={receipt ? `Receipt ${receipt.receipt_number}` : `Order #${order.id} Receipt`}
        subtitle={
          receipt
            ? `Order #${order.id} • Issued ${receipt.reprint_count > 0 ? `(Reprinted ${receipt.reprint_count}x)` : 'Original'}`
            : `Order status: ${order.status}`
        }
        backTo={`/orders/${order.id}`}
        backLabel={`Back to Order #${order.id}`}
        actions={
          receipt ? (
            <>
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
              <button type="button" onClick={() => handlePrint('a4')} className="btn-secondary">
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print A4
              </button>
              <button type="button" onClick={() => handlePrint('80mm')} className="btn-secondary">
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print 80mm
              </button>
              <button type="button" onClick={() => handlePrint('58mm')} className="btn-secondary">
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print 58mm
              </button>
              {order.status === 'completed' ? (
                <button
                  type="button"
                  onClick={handleReprint}
                  disabled={reprinting}
                  className="btn-secondary"
                >
                  {reprinting ? (
                    <Spinner size="sm" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Reprint Receipt
                </button>
              ) : null}
            </>
          ) : null
        }
      />

      {!receipt ? (
        <section className="saas-card p-8 text-center">
          {order.status === 'completed' ? (
            <div className="mx-auto max-w-md space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                No Receipt Generated Yet
              </h2>
              <p className="text-sm text-slate-500">
                Generate a permanent, unique receipt for Completed Order #{order.id} to view,
                download as A4 PDF, or print on A4/thermal printers.
              </p>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="btn-primary px-5 py-2.5 text-sm"
              >
                {generating ? (
                  <Spinner size="sm" className="border-white/40 border-t-white" />
                ) : (
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                )}
                Generate Receipt
              </button>
            </div>
          ) : (
            <ErrorState
              title="Receipt Unavailable"
              message={`Receipts can only be generated for completed orders. Order #${order.id} currently has status "${order.status}". Complete the order first before generating a receipt.`}
            />
          )}
        </section>
      ) : (
        <section aria-label="Receipt preview" className="space-y-4">
          <div className="flex items-center justify-between">
            <div
              role="tablist"
              aria-label="Receipt format view"
              className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-card"
            >
              {[
                { id: 'a4', label: 'A4 Professional Invoice' },
                { id: '80mm', label: '80mm Thermal Receipt' },
                { id: '58mm', label: '58mm Thermal Receipt' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={format === tab.id}
                  onClick={() => setFormat(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    format === tab.id
                      ? 'bg-navy-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-100/70 p-4 sm:p-8">
            {format === 'a4' ? (
              <A4InvoiceView receipt={receipt} />
            ) : (
              <ThermalReceiptView receipt={receipt} width={format} />
            )}
          </div>
        </section>
      )}

      {receipt && portalTarget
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
    </div>
  );
}
