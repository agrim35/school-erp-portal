import puppeteer, { type Browser } from 'puppeteer';

interface ReceiptData {
  receiptNo: string;
  studentName: string;
  admissionNo: string;
  className: string;
  fatherName: string;
  paymentDate: string;
  paymentMode: string;
  forPeriod: string;
  academicYear: string;
  remarks: string | null;
  razorpayPaymentId: string | null;
  items: Array<{ feeHeadName: string; amount: number }>;
  totalAmount: number;
}

const MODE_LABELS: Record<string, string> = {
  CASH: 'Cash',
  ONLINE: 'Online',
  CHEQUE: 'Cheque',
  BANK_TRANSFER: 'Bank Transfer',
};

function buildHtml(data: ReceiptData): string {
  const rows = data.items
    .map(
      (item, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${item.feeHeadName}</td>
        <td class="amount">₹${item.amount.toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  const transactionRow = data.razorpayPaymentId
    ? `<tr><td class="label">Transaction ID</td><td class="value">${data.razorpayPaymentId}</td></tr>`
    : '';

  const remarksRow = data.remarks
    ? `<tr><td class="label">Remarks</td><td class="value">${data.remarks}</td></tr>`
    : '';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a1a; }
  .receipt { max-width: 600px; margin: 0 auto; border: 2px solid #1a1a1a; padding: 30px; }
  .header { text-align: center; border-bottom: 2px solid #1a1a1a; padding-bottom: 15px; margin-bottom: 20px; }
  .school-name { font-size: 22px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
  .school-sub { font-size: 11px; color: #666; margin-top: 4px; }
  .receipt-title { font-size: 16px; font-weight: 600; margin-top: 10px; text-decoration: underline; }
  .receipt-no { font-size: 13px; margin-top: 4px; font-weight: 600; color: #333; }
  .info-table { width: 100%; margin-bottom: 20px; font-size: 13px; }
  .info-table td { padding: 4px 0; }
  .info-table .label { font-weight: 600; width: 140px; color: #444; }
  .info-table .value { color: #1a1a1a; }
  .fee-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
  .fee-table th { background: #f0f0f0; border: 1px solid #ccc; padding: 8px 12px; text-align: left; font-weight: 600; }
  .fee-table td { border: 1px solid #ccc; padding: 8px 12px; }
  .fee-table .amount { text-align: right; }
  .fee-table tfoot td { font-weight: 700; background: #f8f8f8; }
  .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; }
  .signature { text-align: center; }
  .signature .line { border-top: 1px solid #1a1a1a; width: 180px; margin: 0 auto 4px; }
  .stamp { text-align: center; font-size: 10px; color: #999; margin-top: 30px; }
</style>
</head>
<body>
<div class="receipt">
  <div class="header">
    <div class="school-name">Your School Name</div>
    <div class="school-sub">Himachal Pradesh · HP State Board</div>
    <div class="receipt-title">Fee Receipt</div>
    <div class="receipt-no">${data.receiptNo}</div>
  </div>

  <table class="info-table">
    <tr><td class="label">Student Name</td><td class="value">${data.studentName}</td></tr>
    <tr><td class="label">Father's Name</td><td class="value">${data.fatherName}</td></tr>
    <tr><td class="label">Admission No</td><td class="value">${data.admissionNo}</td></tr>
    <tr><td class="label">Class</td><td class="value">${data.className}</td></tr>
    <tr><td class="label">Academic Year</td><td class="value">${data.academicYear}</td></tr>
    <tr><td class="label">Payment Date</td><td class="value">${data.paymentDate}</td></tr>
    <tr><td class="label">Payment Mode</td><td class="value">${MODE_LABELS[data.paymentMode] || data.paymentMode}</td></tr>
    <tr><td class="label">Period</td><td class="value">${data.forPeriod}</td></tr>
    ${transactionRow}
    ${remarksRow}
  </table>

  <table class="fee-table">
    <thead>
      <tr><th>#</th><th>Fee Head</th><th class="amount">Amount</th></tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr><td colspan="2">Total</td><td class="amount">₹${data.totalAmount.toLocaleString('en-IN')}</td></tr>
    </tfoot>
  </table>

  <div class="footer">
    <div></div>
    <div class="signature">
      <div class="line"></div>
      Authorized Signatory
    </div>
  </div>

  <div class="stamp">This is a computer-generated receipt.</div>
</div>
</body>
</html>`;
}

let browserInstance: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (browserInstance && browserInstance.connected) return browserInstance;
  browserInstance = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  return browserInstance;
}

export async function generateReceiptPdf(data: ReceiptData): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(buildHtml(data), { waitUntil: 'domcontentloaded' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' },
    });
    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
}
