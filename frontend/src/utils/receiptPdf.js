import { formatDateTime } from './formatters';

function formatPdfMoney(value) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return 'Rs. 0.00';
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function downloadA4ReceiptPdf(receipt) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = 210;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const store = receipt.store || {};
  const customer = receipt.customer || {};
  const items = receipt.items || [];

  // Top Header Band
  doc.setFillColor(15, 41, 77); // Navy #0F294D
  doc.rect(0, 0, pageWidth, 6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 41, 77);
  doc.text(store.name || 'RetailQ', margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 41, 59);
  doc.text('INVOICE / RECEIPT', pageWidth - margin, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);

  const storeLines = [
    store.address,
    store.phone ? `Phone: ${store.phone}` : '',
    store.email ? `Email: ${store.email}` : '',
  ].filter(Boolean);

  let leftY = y;
  storeLines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, 95);
    doc.text(wrapped, margin, leftY);
    leftY += wrapped.length * 4.5;
  });

  let rightY = y;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Receipt #: ${receipt.receipt_number}`, pageWidth - margin, rightY, { align: 'right' });
  rightY += 4.8;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Order #: ${receipt.order_id}`, pageWidth - margin, rightY, { align: 'right' });
  rightY += 4.5;
  doc.text(`Order Date: ${formatDateTime(receipt.order_date)}`, pageWidth - margin, rightY, {
    align: 'right',
  });
  rightY += 4.5;
  doc.text(`Issued: ${formatDateTime(receipt.issued_at)}`, pageWidth - margin, rightY, {
    align: 'right',
  });
  rightY += 4.5;

  if (receipt.reprint_count > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text(`Reprint #${receipt.reprint_count}`, pageWidth - margin, rightY, { align: 'right' });
    rightY += 4.5;
  }

  y = Math.max(leftY, rightY) + 6;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Customer & Staff Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('BILLED TO', margin, y);
  if (receipt.staff_member) {
    doc.text('ISSUED BY', pageWidth - margin - 60, y);
  }

  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(customer.name || '—', margin, y);

  if (receipt.staff_member) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const staffLabel =
      receipt.staff_member.full_name &&
      receipt.staff_member.full_name !== receipt.staff_member.username
        ? `${receipt.staff_member.full_name} (@${receipt.staff_member.username})`
        : receipt.staff_member.username;
    doc.text(staffLabel, pageWidth - margin - 60, y);
  }

  y += 4.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  if (customer.phone) {
    doc.text(`Phone: ${customer.phone}`, margin, y);
    y += 4.5;
  }
  if (customer.email) {
    doc.text(`Email: ${customer.email}`, margin, y);
    y += 4.5;
  }
  if (customer.address) {
    const addrLines = doc.splitTextToSize(customer.address, 105);
    doc.text(addrLines, margin, y);
    y += addrLines.length * 4.5;
  }

  y += 6;

  const drawTableHeader = (startY) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, startY, contentWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('#', margin + 2, startY + 5.4);
    doc.text('ITEM / SKU', margin + 10, startY + 5.4);
    doc.text('QTY', margin + 112, startY + 5.4, { align: 'right' });
    doc.text('UNIT PRICE', margin + 146, startY + 5.4, { align: 'right' });
    doc.text('LINE TOTAL', pageWidth - margin - 2, startY + 5.4, { align: 'right' });
    return startY + 11;
  };

  y = drawTableHeader(y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  items.forEach((item, index) => {
    const title = item.product_name || `Product #${item.product_id}`;
    const skuLine = item.product_sku ? `SKU: ${item.product_sku}` : '';
    const wrappedName = doc.splitTextToSize(title, 90);
    const rowHeight = Math.max(8, wrappedName.length * 4.4 + (skuLine ? 4.5 : 1.5));

    if (y + rowHeight > 260) {
      doc.addPage();
      y = 18;
      y = drawTableHeader(y);
    }

    doc.setTextColor(100, 116, 139);
    doc.text(String(index + 1), margin + 2, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedName, margin + 10, y);

    if (skuLine) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(skuLine, margin + 10, y + wrappedName.length * 4.2);
      doc.setFontSize(9.5);
    }

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(String(item.quantity), margin + 112, y, { align: 'right' });
    doc.text(formatPdfMoney(item.unit_price), margin + 146, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoney(item.line_total), pageWidth - margin - 2, y, { align: 'right' });

    y += rowHeight;
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y - 1.5, pageWidth - margin, y - 1.5);
  });

  if (y + 34 > 280) {
    doc.addPage();
    y = 20;
  }

  y += 6;
  const totalsX = pageWidth - margin - 72;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal', totalsX, y);
  doc.text(formatPdfMoney(receipt.subtotal), pageWidth - margin, y, { align: 'right' });

  y += 5.5;
  doc.setDrawColor(203, 213, 225);
  doc.line(totalsX, y - 1.5, pageWidth - margin, y - 1.5);
  y += 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 41, 77);
  doc.text('Grand Total', totalsX, y);
  doc.text(formatPdfMoney(receipt.grand_total), pageWidth - margin, y, { align: 'right' });

  // Footer thank-you message
  y += 18;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y - 5, pageWidth - margin, y - 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    store.thank_you_message || 'Thank you for shopping with us!',
    pageWidth / 2,
    y,
    { align: 'center' }
  );

  doc.save(`${receipt.receipt_number}.pdf`);
}
