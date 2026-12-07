// Writes the accounting registers as one Excel workbook, laid out like the
// printed forms of Thông tư 133/2016/TT-BTC: unit header, form code, title,
// period, column letters, totals and the signature block.
import ExcelJS from "exceljs";
import {
  ACCOUNTS, formatVnDate, journalRows, generalLedger, trialBalance, cashBook, salesRegister,
  purchaseRegister, cashJournal, leafPurchaseList, periodSummary,
} from "./accounting-ledger.js";

const MONEY = "#,##0;[Red]-#,##0;\"\"";
const CIRCULAR_133 = ["(Ban hành theo Thông tư số 133/2016/TT-BTC", "ngày 26/8/2016 của Bộ Tài chính)"];
const thin = { style: "thin", color: { argb: "FF8A8A8A" } };
const border = { top: thin, left: thin, bottom: thin, right: thin };

function header(ws, unit, { form, circular = CIRCULAR_133, title, subtitle, period, width }) {
  const right = Math.max(width - 2, 1);
  const put = (row, col, value, style = {}) => { const cell = ws.getCell(row, col); cell.value = value; Object.assign(cell, style); return cell; };
  put(1, 1, `Đơn vị: ${unit.name}`, { font: { bold: true } });
  put(2, 1, `Địa chỉ: ${unit.address}`);
  put(3, 1, `Mã số thuế: ${unit.taxNumber}`);
  if (form) {
    put(1, right, `Mẫu số ${form}`, { font: { bold: true }, alignment: { horizontal: "center" } });
    ws.mergeCells(1, right, 1, width);
    circular.forEach((text, i) => { put(2 + i, right, text, { font: { italic: true, size: 9 }, alignment: { horizontal: "center" } }); ws.mergeCells(2 + i, right, 2 + i, width); });
  }
  put(5, 1, title, { font: { bold: true, size: 14 }, alignment: { horizontal: "center" } });
  ws.mergeCells(5, 1, 5, width);
  let row = 6;
  if (subtitle) { put(row, 1, subtitle, { font: { italic: true }, alignment: { horizontal: "center" } }); ws.mergeCells(row, 1, row, width); row++; }
  put(row, 1, `Từ ngày ${formatVnDate(period.from)} đến ngày ${formatVnDate(period.to)} · ${period.label}`, { alignment: { horizontal: "center" } });
  ws.mergeCells(row, 1, row, width);
  put(row + 1, width, "Đơn vị tính: Đồng", { font: { italic: true, size: 9 }, alignment: { horizontal: "right" } });
  return row + 2;
}

function table(ws, startRow, columns, rows, { totals } = {}) {
  columns.forEach((c, i) => { ws.getColumn(i + 1).width = c.width || 14; });
  const head = ws.getRow(startRow);
  const letters = ws.getRow(startRow + 1);
  columns.forEach((c, i) => {
    Object.assign(head.getCell(i + 1), { value: c.header, font: { bold: true }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, border, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFE9DC" } } });
    Object.assign(letters.getCell(i + 1), { value: c.letter, font: { italic: true, size: 9 }, alignment: { horizontal: "center" }, border });
  });
  head.height = 34;
  let r = startRow + 2;
  for (const row of rows) {
    const excelRow = ws.getRow(r++);
    columns.forEach((c, i) => {
      const cell = excelRow.getCell(i + 1);
      cell.value = typeof c.value === "function" ? c.value(row) : row[c.key];
      cell.border = border;
      if (c.money) cell.numFmt = MONEY;
      if (row.bold) cell.font = { bold: true };
      cell.alignment = { vertical: "top", wrapText: Boolean(c.wrap) };
    });
  }
  if (totals) {
    const excelRow = ws.getRow(r++);
    columns.forEach((c, i) => {
      const cell = excelRow.getCell(i + 1);
      cell.border = border; cell.font = { bold: true };
      if (i === totals.labelColumn) cell.value = totals.label;
      if (c.money && c.total !== false) { cell.value = rows.filter(x => !x.bold).reduce((s, x) => s + (Number(typeof c.value === "function" ? c.value(x) : x[c.key]) || 0), 0); cell.numFmt = MONEY; }
    });
  }
  return r;
}

function signatures(ws, row, width, { preparer = "Người ghi sổ", book = true } = {}) {
  if (book) {
    ws.getCell(row + 1, 1).value = "- Sổ này có ... trang, đánh số từ trang số 01 đến trang ...";
    ws.getCell(row + 2, 1).value = "- Ngày mở sổ: ...";
  }
  const dateCell = ws.getCell(row + 4, Math.max(width - 2, 1));
  dateCell.value = "Ngày ..... tháng ..... năm .......";
  dateCell.alignment = { horizontal: "center" };
  const cols = [1, Math.max(Math.ceil(width / 2), 2), Math.max(width - 2, 3)];
  [[preparer, "(Ký, họ tên)"], ["Kế toán trưởng", "(Ký, họ tên)"], ["Người đại diện theo pháp luật", "(Ký, họ tên, đóng dấu)"]].forEach(([role, note], i) => {
    Object.assign(ws.getCell(row + 5, cols[i]), { value: role, font: { bold: true }, alignment: { horizontal: "center" } });
    Object.assign(ws.getCell(row + 6, cols[i]), { value: note, font: { italic: true, size: 9 }, alignment: { horizontal: "center" } });
  });
}

const sheet = (wb, name) => wb.addWorksheet(name, { pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 }, views: [{ showGridLines: false }] });
const d = iso => formatVnDate(iso);
const acct = code => `${code} – ${ACCOUNTS[code] || ""}`;

export async function buildAccountingWorkbook({ vouchers, issues, period, unit, generatedAt = new Date(), options = {} }) {
  const { from, to } = period;
  const wb = new ExcelJS.Workbook();
  wb.creator = unit.name;
  wb.created = generatedAt;

  // 0 · Summary (internal management sheet)
  {
    const ws = sheet(wb, "Tổng hợp");
    const columns = [
      { header: "Tháng", letter: "A", key: "month", width: 12 },
      { header: "Doanh thu thuần (TK 511)", letter: "1", key: "revenue", money: true, width: 18 },
      { header: "Thuế GTGT đầu ra (TK 33311)", letter: "2", key: "vat", money: true, width: 18 },
      { header: "Tiền đã thu (TK 111, 112)", letter: "3", key: "collected", money: true, width: 18 },
      { header: "Giá vốn ghi nhận (TK 632)", letter: "4", key: "cogs", money: true, width: 18 },
      { header: "Chi phí bán hàng (TK 6421)", letter: "5", key: "selling", money: true, width: 18 },
      { header: "Chi phí quản lý (TK 6422)", letter: "6", key: "admin", money: true, width: 18 },
      { header: "Thu mua búp (TK 152)", letter: "7", key: "leaf", money: true, width: 18 },
      { header: "Kết quả tạm tính (1−4−5−6)", letter: "8", key: "result", money: true, width: 20 },
    ];
    const start = header(ws, unit, { title: "BẢNG TỔNG HỢP SỐ LIỆU KẾ TOÁN THEO KỲ", subtitle: "Bảng quản trị nội bộ — không phải báo cáo tài chính", period, width: columns.length });
    const end = table(ws, start, columns, periodSummary(vouchers, from, to).map(m => ({ ...m, month: m.month.split("-").reverse().join("/") })), { totals: { labelColumn: 0, label: "Cộng kỳ" } });
    const notes = [
      `Lập tự động từ dữ liệu đơn hàng, công nợ, chi phí và thu mua búp lúc ${generatedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}.`,
      "Doanh thu ghi nhận khi đơn ở trạng thái đã giao/hoàn tất; đơn huỷ và chi phí dự kiến không được ghi sổ.",
      "Giá vốn chỉ gồm chi phí đã gắn với đơn; giá vốn xuất kho thành phẩm do kế toán kết chuyển cuối kỳ.",
      `Chi phí đã trả ghi Có TK ${options.expenseCashAccount === "112" ? "112 (chuyển khoản)" : "111 (tiền mặt)"} theo lựa chọn khi xuất; kế toán điều chỉnh theo chứng từ thực tế.`,
      "Xem trang \"Kiểm tra\" cho các điểm cần bổ sung trước khi khóa sổ.",
    ];
    notes.forEach((text, i) => { ws.getCell(end + 1 + i, 1).value = `• ${text}`; });
  }

  // 1 · General journal S03a-DNN
  {
    const ws = sheet(wb, "S03a-DNN Nhật ký chung");
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => d(r.date), width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => d(r.docDate), width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 52, wrap: true },
      { header: "Đã ghi Sổ Cái", letter: "E", value: () => "x", width: 8 },
      { header: "STT dòng", letter: "G", key: "line", width: 7 },
      { header: "Số hiệu TK đối ứng", letter: "H", key: "account", width: 10 },
      { header: "Số phát sinh — Nợ", letter: "1", key: "debit", money: true, width: 16 },
      { header: "Số phát sinh — Có", letter: "2", key: "credit", money: true, width: 16 },
    ];
    const start = header(ws, unit, { form: "S03a-DNN", title: "SỔ NHẬT KÝ CHUNG", period, width: columns.length });
    const end = table(ws, start, columns, journalRows(vouchers, from, to), { totals: { labelColumn: 3, label: "Cộng phát sinh trong kỳ" } });
    signatures(ws, end, columns.length);
  }

  // 2 · General ledger S03b-DNN — one block per account
  {
    const ws = sheet(wb, "S03b-DNN Sổ Cái");
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => r.date ? d(r.date) : "", width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => r.docDate ? d(r.docDate) : "", width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 50, wrap: true },
      { header: "NKC — STT dòng", letter: "G", key: "line", width: 8 },
      { header: "Số hiệu TK đối ứng", letter: "H", key: "contra", width: 10 },
      { header: "Số tiền — Nợ", letter: "1", key: "debit", money: true, width: 16 },
      { header: "Số tiền — Có", letter: "2", key: "credit", money: true, width: 16 },
    ];
    let row = header(ws, unit, { form: "S03b-DNN", title: "SỔ CÁI (Dùng cho hình thức kế toán Nhật ký chung)", period, width: columns.length });
    for (const account of generalLedger(vouchers, from, to)) {
      Object.assign(ws.getCell(row, 1), { value: `Tài khoản: ${acct(account.account)}`, font: { bold: true } });
      row += 1;
      const rows = [
        { description: "- Số dư đầu kỳ", debit: account.openingDebit, credit: account.openingCredit, bold: true },
        ...account.entries,
        { description: "- Cộng số phát sinh trong kỳ", debit: account.debit, credit: account.credit, bold: true },
        { description: "- Số dư cuối kỳ", debit: account.closingDebit, credit: account.closingCredit, bold: true },
      ];
      row = table(ws, row, columns, rows) + 1;
    }
    signatures(ws, row, columns.length);
  }

  // 3 · Sales journal S03a4-DNN
  {
    const ws = sheet(wb, "S03a4-DNN Nhật ký bán hàng");
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => d(r.date), width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => d(r.docDate), width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 44, wrap: true },
      { header: "Người mua", letter: "E", key: "partner", width: 22, wrap: true },
      { header: "Mã số thuế", letter: "F", key: "taxNumber", width: 14 },
      { header: "Phải thu / đã thu (ghi Nợ TK)", letter: "G", key: "debitAccount", width: 10 },
      { header: "Tổng thanh toán", letter: "1", key: "gross", money: true, width: 16 },
      { header: "Ghi Có TK 511 — Doanh thu", letter: "2", key: "net", money: true, width: 16 },
      { header: "Ghi Có TK 33311 — Thuế GTGT", letter: "3", key: "vat", money: true, width: 16 },
    ];
    const start = header(ws, unit, { form: "S03a4-DNN", title: "SỔ NHẬT KÝ BÁN HÀNG", period, width: columns.length });
    signatures(ws, table(ws, start, columns, salesRegister(vouchers, from, to), { totals: { labelColumn: 3, label: "Cộng" } }), columns.length);
  }

  // 4 · Purchase journal S03a3-DNN
  {
    const ws = sheet(wb, "S03a3-DNN Nhật ký mua hàng");
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => d(r.date), width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => d(r.docDate), width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 48, wrap: true },
      { header: "Người bán", letter: "E", key: "partner", width: 22, wrap: true },
      { header: "Ghi Nợ TK 152 — Nguyên liệu", letter: "1", value: r => r.account === "152" ? r.amount : 0, money: true, width: 16 },
      { header: "Ghi Nợ TK khác — Số hiệu", letter: "2", value: r => r.account === "152" ? "" : r.account, width: 10 },
      { header: "Ghi Nợ TK khác — Số tiền", letter: "3", value: r => r.account === "152" ? 0 : r.amount, money: true, width: 16 },
      { header: "Ghi Có TK (331 phải trả / 111, 112 đã trả)", letter: "4", key: "creditAccount", width: 12 },
    ];
    const start = header(ws, unit, { form: "S03a3-DNN", title: "SỔ NHẬT KÝ MUA HÀNG", period, width: columns.length });
    signatures(ws, table(ws, start, columns, purchaseRegister(vouchers, from, to), { totals: { labelColumn: 3, label: "Cộng" } }), columns.length);
  }

  // 5 · Cash receipts S03a1-DNN and payments S03a2-DNN
  for (const [direction, form, title, splitAccounts] of [
    ["in", "S03a1-DNN", "SỔ NHẬT KÝ THU TIỀN", ["131", "511", "33311"]],
    ["out", "S03a2-DNN", "SỔ NHẬT KÝ CHI TIỀN", ["331", "152", "632", "6421", "6422"]],
  ]) {
    const ws = sheet(wb, `${form} ${direction === "in" ? "Thu tiền" : "Chi tiền"}`);
    const rows = cashJournal(vouchers, from, to, direction);
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => d(r.date), width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => d(r.docDate), width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 44, wrap: true },
      { header: `${direction === "in" ? "Ghi Nợ" : "Ghi Có"} TK`, letter: "E", key: "cashAccount", width: 8 },
      { header: "Số tiền", letter: "1", key: "amount", money: true, width: 16 },
      ...splitAccounts.map((code, i) => ({ header: `${direction === "in" ? "Ghi Có" : "Ghi Nợ"} TK ${code}`, letter: String(i + 2), value: r => r.split[code] || 0, money: true, width: 14 })),
    ];
    const start = header(ws, unit, { form, title, period, width: columns.length });
    signatures(ws, table(ws, start, columns, rows, { totals: { labelColumn: 3, label: "Cộng" } }), columns.length);
  }

  // 6 · Cash book S04a-DNN and bank book S05-DNN
  for (const [account, form, title] of [["111", "S04a-DNN", "SỔ QUỸ TIỀN MẶT"], ["112", "S05-DNN", "SỔ TIỀN GỬI NGÂN HÀNG"]]) {
    const ws = sheet(wb, `${form} ${account === "111" ? "Quỹ tiền mặt" : "Tiền gửi NH"}`);
    const book = cashBook(vouchers, account, from, to);
    const columns = [
      { header: "Ngày, tháng ghi sổ", letter: "A", value: r => r.date ? d(r.date) : "", width: 12 },
      { header: "Chứng từ — Số hiệu", letter: "B", key: "no", width: 16 },
      { header: "Chứng từ — Ngày, tháng", letter: "C", value: r => r.docDate ? d(r.docDate) : "", width: 12 },
      { header: "Diễn giải", letter: "D", key: "description", width: 48, wrap: true },
      { header: "TK đối ứng", letter: "E", key: "contra", width: 10 },
      { header: account === "111" ? "Số tiền — Thu" : "Số tiền — Gửi vào", letter: "1", key: "in", money: true, width: 16 },
      { header: account === "111" ? "Số tiền — Chi" : "Số tiền — Rút ra", letter: "2", key: "out", money: true, width: 16 },
      { header: account === "111" ? "Số tiền — Tồn" : "Số tiền — Còn lại", letter: "3", key: "balance", money: true, total: false, width: 16 },
    ];
    const start = header(ws, unit, { form, title, subtitle: account === "111" ? "Loại quỹ: Tiền Việt Nam" : "Nơi mở tài khoản giao dịch: ……… · Số hiệu tài khoản: ………", period, width: columns.length });
    const rows = [{ description: "- Số dư đầu kỳ", balance: book.opening, bold: true }, ...book.rows, { description: "- Số dư cuối kỳ", balance: book.closing, bold: true }];
    signatures(ws, table(ws, start, columns, rows, { totals: { labelColumn: 3, label: "Cộng số phát sinh trong kỳ" } }), columns.length, { preparer: account === "111" ? "Người ghi sổ" : "Người ghi sổ" });
  }

  // 7 · Trial balance F01-DNN
  {
    const ws = sheet(wb, "F01-DNN Cân đối tài khoản");
    const columns = [
      { header: "Số hiệu tài khoản", letter: "A", key: "account", width: 10 },
      { header: "Tên tài khoản", letter: "B", key: "name", width: 34 },
      { header: "Số dư đầu kỳ — Nợ", letter: "1", key: "openingDebit", money: true, width: 16 },
      { header: "Số dư đầu kỳ — Có", letter: "2", key: "openingCredit", money: true, width: 16 },
      { header: "Số phát sinh — Nợ", letter: "3", key: "debit", money: true, width: 16 },
      { header: "Số phát sinh — Có", letter: "4", key: "credit", money: true, width: 16 },
      { header: "Số dư cuối kỳ — Nợ", letter: "5", key: "closingDebit", money: true, width: 16 },
      { header: "Số dư cuối kỳ — Có", letter: "6", key: "closingCredit", money: true, width: 16 },
    ];
    const start = header(ws, unit, { form: "F01-DNN", title: "BẢNG CÂN ĐỐI TÀI KHOẢN", subtitle: "Số dư đầu kỳ chỉ gồm số liệu phát sinh trên hệ thống; kế toán bổ sung số dư mang sang", period, width: columns.length });
    signatures(ws, table(ws, start, columns, trialBalance(vouchers, from, to), { totals: { labelColumn: 1, label: "Tổng cộng" } }), columns.length, { preparer: "Người lập biểu", book: false });
  }

  // 8 · Purchases without invoice — Mẫu 02/TNDN (Thông tư 20/2026/TT-BTC)
  {
    const ws = sheet(wb, "02-TNDN Bảng kê thu mua");
    const columns = [
      { header: "STT", letter: "1", key: "stt", width: 6 },
      { header: "Ngày mua", letter: "2", value: r => d(r.date), width: 12 },
      { header: "Người bán — Tên", letter: "3", key: "seller", width: 22, wrap: true },
      { header: "Người bán — Địa chỉ", letter: "4", key: "address", width: 24, wrap: true },
      { header: "Người bán — Số định danh cá nhân / CCCD", letter: "5", value: () => "", width: 18 },
      { header: "Người bán — Điện thoại", letter: "6", key: "phone", width: 14 },
      { header: "Tên mặt hàng", letter: "7", key: "item", width: 18 },
      { header: "Số lượng (kg)", letter: "8", key: "qty", width: 10 },
      { header: "Đơn giá", letter: "9", key: "price", money: true, total: false, width: 12 },
      { header: "Tổng giá thanh toán", letter: "10", key: "amount", money: true, width: 16 },
      { header: "Hình thức thanh toán", letter: "11", key: "payment", width: 14 },
    ];
    const start = header(ws, unit, {
      form: "02/TNDN", circular: ["(Ban hành kèm theo Thông tư số 20/2026/TT-BTC", "của Bộ Tài chính)"],
      title: "BẢNG KÊ THU MUA HÀNG HÓA, DỊCH VỤ MUA VÀO KHÔNG CÓ HÓA ĐƠN",
      subtitle: "Thu mua búp chè tươi trực tiếp của nông hộ · Địa chỉ nơi tổ chức thu mua: ……… · Người phụ trách thu mua: ………",
      period, width: columns.length,
    });
    const rows = leafPurchaseList(vouchers, from, to).map((r, i) => ({ ...r, stt: i + 1 }));
    const end = table(ws, start, columns, rows, { totals: { labelColumn: 2, label: "Tổng giá trị hàng hóa mua vào" } });
    ws.getCell(end + 1, 1).value = "Đối chiếu bố cục với mẫu 02/TNDN chính thức trước khi ký; bổ sung số định danh cá nhân của từng người bán. Khoản từ 05 triệu đồng phải thanh toán không dùng tiền mặt.";
    signatures(ws, end + 1, columns.length, { preparer: "Người lập bảng kê", book: false });
  }

  // 9 · Checks for the accountant
  {
    const ws = sheet(wb, "Kiểm tra");
    const columns = [
      { header: "Loại", letter: "A", key: "label", width: 24 },
      { header: "Mã tham chiếu", letter: "B", key: "ref", width: 16 },
      { header: "Nội dung cần xử lý", letter: "C", key: "message", width: 90, wrap: true },
    ];
    const labels = {
      pending_sale: "Đơn chưa giao", no_amount: "Đơn thiếu giá trị", no_receivable: "Thiếu công nợ",
      missing_tax_number: "Thiếu MST người mua", missing_invoice: "Thiếu số hóa đơn", missing_vendor: "Thiếu nhà cung cấp",
      cash_over_limit: "Thanh toán tiền mặt ≥ 5 triệu", leaf_no_price: "Thu mua thiếu đơn giá",
    };
    const start = header(ws, unit, { title: "DANH SÁCH ĐIỂM CẦN KIỂM TRA TRƯỚC KHI KHÓA SỔ", period, width: columns.length });
    const rows = issues.map(i => ({ ...i, label: labels[i.kind] || i.kind }));
    rows.push({ label: "Thuế GTGT đầu vào", ref: "", message: "Chi phí đang ghi theo tổng tiền, chưa tách thuế GTGT đầu vào (TK 1331). Nhập hóa đơn đầu vào trên phần mềm kế toán để khấu trừ." });
    table(ws, start, columns, rows);
  }

  return wb.xlsx.writeBuffer();
}
