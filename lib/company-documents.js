import { EVENT_CONTACT } from './event-contact.js';
import { BUSINESS_DOCUMENT_FIELDS, businessDocumentTemplates, b2bBusinessDocumentTemplates, EMPLOYEE_SECTION } from './company-document-forms.js';
import { calculateInvoiceTotals } from './b2b-customer-workflow.js';
import { PROFILE_LEGAL } from './company-profile.js';
import { DISTRIBUTOR_DEFAULTS, settleDistributorPeriod } from './distributor-program.js';

// Staff-editable drafts, not execution, payment confirmation or legal review.
// Reference: Civil Code 91/2015/QH13, especially agreed contract contents (Art.398).
// Official primary reproduction: https://www.wipo.int/wipolex/en/legislation/details/17200
// Commercial entitlement below is an express proposal based on Hoàng Long's
// explicit revenue/profit policy; it is never presented as automatic statutory entitlement.
export const DOCUMENT_DRAFT_WARNING = 'BẢN NHÁP NỘI BỘ — chưa ký, chưa xác nhận hiệu lực pháp lý hoặc thanh toán. Kiểm tra pháp nhân, thẩm quyền ký, điều kiện thương mại và nghĩa vụ thuế trước khi sử dụng.';
const MAX_MONEY = 999999999999.99;
const text = (name, label, section, maxLength = 240, type = 'text') => ({ name, label, section, type, maxLength });
const date = (name, label, section) => ({ name, label, section, type: 'date', maxLength: 10 });
const number = (name, label, section, max = MAX_MONEY, extra = {}) => ({ name, label, section, type: 'number', min: 0, max, step: 0.01, ...extra });
const terms = (name, label, section) => text(name, label, section, 4000, 'textarea');
export const DOCUMENT_FIELDS = Object.freeze([
  text('document_ref', 'Số / mã bản nháp', 'Thông tin văn bản', 100),
  date('document_date', 'Ngày lập', 'Thông tin văn bản'),
  text('signing_place', 'Địa điểm lập / ký', 'Thông tin văn bản'),
  text('company_legal_name', 'Tên pháp nhân Hoàng Long đã xác minh', 'Bên A · Hoàng Long'),
  text('company_tax_id', 'Mã số thuế Bên A', 'Bên A · Hoàng Long', 40),
  text('company_registered_address', 'Địa chỉ đăng ký Bên A', 'Bên A · Hoàng Long', 500),
  text('company_representative', 'Người đại diện / người được ủy quyền Bên A', 'Bên A · Hoàng Long', 120),
  text('company_representative_title', 'Chức danh / căn cứ ủy quyền Bên A', 'Bên A · Hoàng Long', 240),
  text('company_contact_phone', 'Điện thoại liên hệ Bên A', 'Bên A · Hoàng Long', 40),
  text('company_contact_email', 'Email liên hệ Bên A', 'Bên A · Hoàng Long', 254, 'email'),
  text('partner_trade_name', 'Tên hoạt động / thương hiệu đối tác', 'Bên B · Đối tác'),
  text('partner_legal_name', 'Tên tổ chức / cá nhân giao kết Bên B', 'Bên B · Đối tác'),
  text('partner_tax_id', 'Mã số thuế Bên B (khi áp dụng)', 'Bên B · Đối tác', 40),
  text('partner_address', 'Địa chỉ giao kết Bên B', 'Bên B · Đối tác', 500),
  text('partner_representative', 'Người ký Bên B', 'Bên B · Đối tác', 120),
  text('partner_representative_title', 'Tư cách / chức danh / căn cứ ủy quyền Bên B', 'Bên B · Đối tác'),
  text('partner_contact_name', 'Người liên hệ Bên B', 'Bên B · Đối tác', 120),
  text('partner_contact_phone', 'Điện thoại Bên B', 'Bên B · Đối tác', 40),
  text('partner_contact_email', 'Email Bên B', 'Bên B · Đối tác', 254, 'email'),
  text('partner_code', 'Mã đối tác (nếu đã cấp)', 'Bên B · Đối tác', 100),
  text('partner_region', 'Khu vực hoạt động', 'Bên B · Đối tác'),
  text('partner_role', 'Vai trò hợp tác đã thống nhất', 'Phạm vi hợp tác', 240),
  terms('product_scope', 'Sản phẩm / nhóm sản phẩm được áp dụng', 'Phạm vi hợp tác'),
  terms('referral_scope', 'Phạm vi giới thiệu / hỗ trợ bán hàng', 'Phạm vi hợp tác'),
  terms('lead_ownership_terms', 'Điều kiện ghi nhận khách / xử lý trùng', 'Phạm vi hợp tác'),
  { ...text('commission_basis', 'Cơ sở tính hoa hồng', 'Hoa hồng', 20, 'select'), options: [{ value: 'profit', label: '% lãi sau chi phí, trước hoa hồng' }, { value: 'revenue', label: '% doanh thu thực thu · điều kiện cũ' }] },
  { ...text('commission_policy', 'Cách tính đơn đầu / tái mua', 'Hoa hồng', 20, 'select'), options: [{value:'legacy',label:'Thỏa thuận riêng / điều kiện trước Classic'},{value:'classic',label:'Classic / hạng · hai đơn đầu, từ đơn thứ ba'}] },
  terms('commission_policy_notes', 'Hạng, thưởng và phạm vi phiên bản đã thống nhất', 'Hoa hồng'),
  terms('commission_cost_terms', 'Phạm vi chi phí và chứng từ đối chiếu', 'Hoa hồng'),
  number('first_order_rate_percent', 'Hoa hồng đơn đầu (%)', 'Hoa hồng', 100, { step: 0.0001, precision: 4 }),
  number('repeat_rate_percent', 'Hoa hồng đơn tái mua (%)', 'Hoa hồng', 100, { step: 0.0001, precision: 4 }),
  number('repeat_order_limit', 'Số đơn tái mua được hưởng (0 = không áp dụng)', 'Hoa hồng', 30, { step: 1, integer: true }),
  number('approved_expense_budget', 'Ngân sách chi phí giới thiệu được chấp thuận (VND; 0 = không cấp)', 'Hoa hồng'),
  date('effective_date', 'Ngày bắt đầu dự kiến', 'Hiệu lực / thực hiện'),
  date('end_date', 'Ngày kết thúc (nếu có)', 'Hiệu lực / thực hiện'),
  terms('settlement_terms', 'Kỳ đối soát / thời hạn và điều kiện thanh toán dự kiến', 'Hiệu lực / thực hiện'),
  terms('tax_terms', 'Thuế / chứng từ / xử lý nghĩa vụ của các bên', 'Hiệu lực / thực hiện'),
  terms('termination_terms', 'Chấm dứt / xử lý giao dịch đang thực hiện', 'Hiệu lực / thực hiện'),
  terms('nda_purpose', 'Mục đích trao đổi thông tin', 'Bảo mật hai chiều'),
  terms('confidentiality_scope', 'Nhóm thông tin cần bảo mật', 'Bảo mật hai chiều'),
  terms('permitted_recipients', 'Người / nhóm được phép tiếp cận', 'Bảo mật hai chiều'),
  number('confidentiality_duration_months', 'Thời hạn bảo mật sau khi kết thúc trao đổi (tháng)', 'Bảo mật hai chiều', 1200, { min: 1, step: 1, integer: true }),
  terms('return_delete_terms', 'Hoàn trả / xóa / lưu giữ thông tin theo yêu cầu', 'Bảo mật hai chiều'),
  terms('dispute_terms', 'Cách giải quyết bất đồng được đề xuất', 'Điều khoản bổ sung'),
  date('period_start', 'Kỳ đối soát từ ngày', 'Đối soát hoa hồng'),
  date('period_end', 'Kỳ đối soát đến ngày', 'Đối soát hoa hồng'),
  text('agreement_reference', 'Thỏa thuận / phụ lục làm căn cứ', 'Đối soát hoa hồng', 240),
  terms('order_references', 'Mã đơn / bảng kê và chứng từ đối chiếu', 'Đối soát hoa hồng'),
  number('collected_amount', 'Tổng tiền thực thu đối chiếu (VND)', 'Đối soát hoa hồng'),
  number('vat_amount', 'VAT còn lại cần loại trừ (VND)', 'Đối soát hoa hồng'),
  number('billed_shipping_amount', 'Phí vận chuyển thu của khách còn lại cần loại trừ (VND)', 'Đối soát hoa hồng'),
  number('refunded_amount', 'Tiền thực hoàn cho khách (VND)', 'Đối soát hoa hồng'),
  number('cancelled_amount', 'Tiền thu từ đơn hủy cần loại trừ, chưa nằm trong khoản hoàn (VND)', 'Đối soát hoa hồng'),
  number('internal_cost_total', 'Toàn bộ chi phí đơn đã xác nhận, trước hoa hồng (VND)', 'Đối soát hoa hồng'),
  number('commission_rate_percent', 'Tỷ lệ đã đối chiếu cho nhóm đơn này (%)', 'Đối soát hoa hồng', 100, { step: 0.0001, precision: 4 }),
  number('adjustment_amount', 'Điều chỉnh hoa hồng có căn cứ (VND; số âm hoặc dương)', 'Đối soát hoa hồng', MAX_MONEY, { min: -MAX_MONEY, step: 1, integer: true }),
  terms('adjustment_reason', 'Lý do / căn cứ điều chỉnh', 'Đối soát hoa hồng'),
  text('company_bank_account', 'Tài khoản ngân hàng Bên A', 'Bên A · Hoàng Long', 240),
  text('partner_bank_account', 'Tài khoản ngân hàng Bên B', 'Bên B · Đối tác', 240),
  terms('distribution_scope', 'Khu vực / kênh phân phối (để trống nếu không giới hạn)', 'Chương trình phân phối'),
  number('wholesale_step_amount', 'Đơn sỉ: mốc doanh số mỗi lần thưởng (VND)', 'Chương trình phân phối'),
  number('wholesale_step_bonus', 'Đơn sỉ: thưởng mỗi mốc doanh số (VND)', 'Chương trình phân phối'),
  number('wholesale_volume_step_kg', 'Đơn sỉ: mốc khối lượng thưởng thêm (kg)', 'Chương trình phân phối', 10000000),
  number('wholesale_volume_bonus', 'Đơn sỉ: thưởng mỗi mốc khối lượng (VND)', 'Chương trình phân phối'),
  number('wholesale_profit_share_percent', 'Đơn sỉ: chia lợi nhuận (%)', 'Chương trình phân phối', 100, { step: 0.0001, precision: 4 }),
  number('commercial_step_amount', 'Đơn thương mại: mốc doanh số mỗi lần thưởng (VND)', 'Chương trình phân phối'),
  number('commercial_step_bonus', 'Đơn thương mại: thưởng mỗi mốc doanh số (VND)', 'Chương trình phân phối'),
  number('commercial_max_discount_percent', 'Đơn thương mại: chiết khấu tối đa mỗi đơn (%)', 'Chương trình phân phối', 100, { step: 0.0001, precision: 4 }),
  number('commercial_profit_share_percent', 'Đơn thương mại: chia lợi nhuận (%)', 'Chương trình phân phối', 100, { step: 0.0001, precision: 4 }),
  number('settlement_day', 'Ngày đối soát hằng tháng (chậm nhất ngày … tháng kế tiếp)', 'Chương trình phân phối', 28, { min: 1, step: 1, integer: true }),
  number('settlement_payment_days', 'Thanh toán thưởng trong (ngày) sau biên bản', 'Chương trình phân phối', 365, { min: 1, step: 1, integer: true }),
  number('contract_term_months', 'Thời hạn hợp đồng (tháng)', 'Hiệu lực / thực hiện', 120, { min: 1, step: 1, integer: true }),
  number('renewal_notice_days', 'Báo trước khi không gia hạn (ngày)', 'Hiệu lực / thực hiện', 365, { min: 1, step: 1, integer: true }),
  number('breach_cure_days', 'Thời hạn khắc phục vi phạm (ngày)', 'Hiệu lực / thực hiện', 365, { min: 1, step: 1, integer: true }),
  number('confidentiality_years', 'Bảo mật sau khi chấm dứt (năm)', 'Hiệu lực / thực hiện', 20, { min: 1, step: 1, integer: true }),
  number('wholesale_prior_revenue', 'Đơn sỉ: doanh số lũy kế trước kỳ (VND)', 'Đối soát thưởng phân phối'),
  number('wholesale_period_revenue', 'Đơn sỉ: doanh số tính thưởng trong kỳ (VND, đã thu đủ, trước chiết khấu, chưa VAT)', 'Đối soát thưởng phân phối'),
  number('wholesale_prior_kg', 'Đơn sỉ: khối lượng lũy kế trước kỳ (kg)', 'Đối soát thưởng phân phối', 100000000),
  number('wholesale_period_kg', 'Đơn sỉ: khối lượng trong kỳ (kg)', 'Đối soát thưởng phân phối', 100000000),
  number('wholesale_period_profit', 'Đơn sỉ: lợi nhuận đơn hàng trong kỳ (VND)', 'Đối soát thưởng phân phối'),
  number('commercial_prior_revenue', 'Đơn thương mại: doanh số lũy kế trước kỳ (VND)', 'Đối soát thưởng phân phối'),
  number('commercial_period_revenue', 'Đơn thương mại: doanh số tính thưởng trong kỳ (VND)', 'Đối soát thưởng phân phối'),
  number('commercial_period_profit', 'Đơn thương mại: lợi nhuận đơn hàng trong kỳ (VND)', 'Đối soát thưởng phân phối'),
  number('clawback_amount', 'Trừ thưởng do hàng trả lại / không thu được tiền (VND)', 'Đối soát thưởng phân phối'),
  terms('other_terms', 'Nội dung bổ sung do người lập nhập', 'Điều khoản bổ sung'),
  text('employee_name', 'Họ tên người lao động', EMPLOYEE_SECTION),
  date('employee_birth', 'Ngày sinh', EMPLOYEE_SECTION),
  text('employee_gender', 'Giới tính', EMPLOYEE_SECTION),
  text('employee_address', 'Nơi cư trú', EMPLOYEE_SECTION, 500),
  text('employee_id', 'Loại và số giấy tờ định danh (căn cước / hộ chiếu)', EMPLOYEE_SECTION),
  { ...text('employment_type', 'Loại hợp đồng', 'Công việc và thời hạn', 20, 'select'),
    options: [{ value: 'fixed', label: 'Xác định thời hạn' }, { value: 'indefinite', label: 'Không xác định thời hạn' }] },
  date('employment_start', 'Ngày bắt đầu làm việc', 'Công việc và thời hạn'),
  date('employment_end', 'Ngày kết thúc (hợp đồng xác định thời hạn)', 'Công việc và thời hạn'),
  ...BUSINESS_DOCUMENT_FIELDS.map(([name, label, section]) => terms(name, label, section)),
  text('b2b_bank_holder', 'Chủ tài khoản Bên bán', 'Thanh toán'),
  text('b2b_bank_account', 'Số tài khoản Bên bán', 'Thanh toán', 64),
  text('b2b_bank_name', 'Ngân hàng / chi nhánh', 'Thanh toán'),
  number('b2b_subtotal', 'Tiền hàng chưa VAT (VND)', 'Giá trị đơn hàng'),
  number('b2b_vat_percent', 'Thuế suất VAT (%)', 'Giá trị đơn hàng', 100),
].map(field => Object.freeze(field)));
export const DOCUMENT_SCHEMA = Object.freeze(Object.fromEntries(DOCUMENT_FIELDS.map(field => [field.name, field])));
export const DOCUMENT_DEFAULTS = Object.freeze({
  template_id: 'distributor_agreement',
  ...Object.fromEntries(DOCUMENT_FIELDS.map(field => [field.name, field.type === 'number' ? null : ''])),
  company_contact_phone: EVENT_CONTACT.phoneLabel,
  ...DISTRIBUTOR_DEFAULTS,
  settlement_day: 10,
  wholesale_prior_revenue: 0, wholesale_prior_kg: 0, commercial_prior_revenue: 0, clawback_amount: 0,
  commission_basis: 'profit',
  commission_policy: 'legacy',
  commission_cost_terms: 'Hai bên thống nhất phạm vi chi phí của đơn trước khi chốt giao dịch: sản xuất / giá vốn, bao bì, QC, giao vận do Hoàng Long chịu, chi phí mẫu / bán hàng được chấp thuận và chi phí nhà máy / vận hành phân bổ có căn cứ. Đối soát chi phí thực tế bằng bảng kê, chứng từ và giải trình phát sinh; không tính trùng khoản đã nằm trong giá vốn hoặc khoản đã loại khỏi doanh thu. Không trừ chính hoa hồng khỏi phần lãi làm cơ sở tính. Bản đối soát và chứng từ phù hợp có thể được Hoàng Long chủ động chia sẻ riêng cho đúng đối tác của đơn.',
  referral_scope: 'Bên B giới thiệu khách có nhu cầu mua trà và hỗ trợ trao đổi trong phạm vi hai bên thống nhất. Hoàng Long phụ trách xác nhận nhu cầu, tư vấn sản phẩm, mẫu, báo giá và thực hiện đơn hàng. Bên B không tự cam kết thay Bên A ngoài phạm vi được ủy quyền riêng.',
  lead_ownership_terms: 'Khách chỉ được ghi nhận sau khi Bên B được phép chia sẻ thông tin liên hệ, Hoàng Long đối chiếu khách trùng / khách đã có và xác nhận tiếp nhận trong hồ sơ. Hồ sơ trùng hoặc nguồn giới thiệu chưa rõ phải được đối chiếu và ghi nhận quyết định trước khi tính hoa hồng.',
  settlement_terms: 'Đối soát theo bảng kê đơn hàng và chứng từ tiền thực thu. Chi trả sau khi khách thanh toán đủ đơn và kết quả hoa hồng được kiểm tra, phê duyệt. Hai bên xác nhận bằng văn bản kỳ đối soát, thời hạn chi trả và cách xử lý chênh lệch trước khi thực hiện.',
  tax_terms: 'Hai bên xác nhận tư cách giao dịch, nghĩa vụ thuế, chứng từ và việc khấu trừ khi áp dụng trước khi chi trả. Không mặc định mức khấu trừ, miễn thuế hoặc dùng biên bản đối soát thay hóa đơn / chứng từ phải lập theo quy định.',
  termination_terms: 'Đề nghị chấm dứt được thông báo bằng văn bản. Hai bên xác nhận ngày chấm dứt và đối chiếu các hồ sơ đã tiếp nhận, đơn đang thực hiện, chi phí đã chấp thuận cùng khoản phải xử lý. Chấm dứt không tự xóa lịch sử hoặc các nghĩa vụ bảo mật và nghĩa vụ còn tồn tại đã được thống nhất.',
  dispute_terms: 'Hai bên ưu tiên trao đổi, đối chiếu hồ sơ và thương lượng bằng văn bản. Nếu không giải quyết được, hai bên thống nhất cơ chế phù hợp pháp luật áp dụng. Mức phạt, bồi thường và cơ quan giải quyết, khi cần, phải được rà soát và thỏa thuận riêng.',
  nda_purpose: 'Trao đổi và đánh giá mẫu trà, sản phẩm cùng khả năng hợp tác kinh doanh giữa hai bên. Thông tin chỉ được sử dụng để xem xét và thực hiện phạm vi hợp tác đã thống nhất, không tự sử dụng cho mục đích khác.',
  confidentiality_scope: 'Thông tin chưa công khai mà bên cung cấp xác định là cần bảo mật khi trao đổi, gồm tài liệu sản phẩm, kỹ thuật, mẫu thử, điều kiện thương mại và thông tin khách hàng được phép chia sẻ. Hai bên xác nhận phạm vi cụ thể khi bàn giao; không coi thông tin công khai hợp pháp là bí mật.',
  permitted_recipients: 'Người trực tiếp tham gia công việc được mỗi bên chỉ định / thông báo bằng văn bản, trong phạm vi cần thiết và có nghĩa vụ bảo mật tương ứng. Chia sẻ ngoài nhóm này cần được bên cung cấp chấp thuận hoặc có yêu cầu hợp pháp.',
  return_delete_terms: 'Khi được yêu cầu hoặc kết thúc mục đích trao đổi, hai bên thống nhất thời hạn và cách hoàn trả / xóa thông tin, bản sao và xác nhận xử lý. Hồ sơ phải lưu theo yêu cầu pháp luật được giữ trong phạm vi cần thiết và tiếp tục được bảo vệ; không tự cam kết xóa trái nghĩa vụ lưu giữ.',
});
const partyFields = DOCUMENT_FIELDS.slice(0, 21).map(field => field.name);
const essentials = ['document_ref', 'document_date', 'signing_place', 'company_legal_name', 'company_tax_id', 'company_registered_address', 'company_representative', 'company_representative_title', 'partner_legal_name', 'partner_address', 'partner_representative', 'partner_representative_title'];
export const DOCUMENT_TEMPLATES = Object.freeze([
  { id: 'distributor_agreement', title: 'Hợp đồng hợp tác phân phối và hoa hồng', description: 'Mẫu hiện hành: đơn sỉ / đơn thương mại, thưởng theo bậc lũy kế, chia lợi nhuận (không phải cổ phần), đối soát hằng tháng.',
    fields: [...partyFields, 'company_bank_account', 'partner_bank_account', ...['distribution_scope', 'wholesale_step_amount', 'wholesale_step_bonus', 'wholesale_volume_step_kg', 'wholesale_volume_bonus', 'wholesale_profit_share_percent', 'commercial_step_amount', 'commercial_step_bonus', 'commercial_max_discount_percent', 'commercial_profit_share_percent'], 'settlement_day', 'settlement_payment_days', 'effective_date', 'contract_term_months', 'renewal_notice_days', 'breach_cure_days', 'confidentiality_years', 'other_terms'],
    required: [...essentials, ...['distribution_scope', 'wholesale_step_amount', 'wholesale_step_bonus', 'wholesale_volume_step_kg', 'wholesale_volume_bonus', 'wholesale_profit_share_percent', 'commercial_step_amount', 'commercial_step_bonus', 'commercial_max_discount_percent', 'commercial_profit_share_percent'].slice(1), 'settlement_day', 'settlement_payment_days', 'effective_date', 'contract_term_months', 'renewal_notice_days', 'breach_cure_days', 'confidentiality_years'] },
  { id: 'distributor_settlement', title: 'Biên bản đối soát thưởng và chia lợi nhuận phân phối', description: 'Tính thưởng bậc (giữ phần dư sang kỳ sau), thưởng theo tấn, chia lợi nhuận hai loại đơn và khoản trừ hàng trả lại.',
    fields: [...partyFields, 'period_start', 'period_end', 'agreement_reference', 'order_references', ...['distribution_scope', 'wholesale_step_amount', 'wholesale_step_bonus', 'wholesale_volume_step_kg', 'wholesale_volume_bonus', 'wholesale_profit_share_percent', 'commercial_step_amount', 'commercial_step_bonus', 'commercial_max_discount_percent', 'commercial_profit_share_percent'].slice(1), 'wholesale_prior_revenue', 'wholesale_period_revenue', 'wholesale_prior_kg', 'wholesale_period_kg', 'wholesale_period_profit', 'commercial_prior_revenue', 'commercial_period_revenue', 'commercial_period_profit', 'clawback_amount', 'settlement_payment_days', 'other_terms'],
    required: [...essentials, 'period_start', 'period_end', 'agreement_reference', 'wholesale_period_revenue', 'wholesale_period_kg', 'wholesale_period_profit', 'commercial_period_revenue', 'commercial_period_profit'] },
  { id: 'partner_agreement', title: 'Thỏa thuận giới thiệu khách hàng và hoa hồng (mẫu cũ)', description: 'Mẫu cũ cho người giới thiệu lẻ; đối tác phân phối dùng Hợp đồng hợp tác phân phối. Bản nháp điều kiện hợp tác; chưa tự cấp quyền đại diện hoặc xác nhận khoản chi.',
    fields: [...partyFields, 'partner_role', 'product_scope', 'referral_scope', 'lead_ownership_terms', 'commission_basis', 'commission_policy', 'commission_policy_notes', 'commission_cost_terms', 'first_order_rate_percent', 'repeat_rate_percent', 'repeat_order_limit', 'approved_expense_budget', 'effective_date', 'end_date', 'settlement_terms', 'tax_terms', 'termination_terms', 'dispute_terms', 'other_terms'],
    required: [...essentials, 'partner_role', 'product_scope', 'referral_scope', 'lead_ownership_terms', 'commission_basis', 'commission_policy', 'commission_cost_terms', 'first_order_rate_percent', 'repeat_order_limit', 'approved_expense_budget', 'effective_date', 'settlement_terms', 'tax_terms', 'termination_terms', 'dispute_terms'] },
  { id: 'mutual_nda', title: 'Thỏa thuận bảo mật thông tin hai chiều', description: 'Bản nháp dùng khi trao đổi thông tin kinh doanh / trà; phạm vi và thời hạn cần xác nhận.',
    fields: [...partyFields, 'nda_purpose', 'confidentiality_scope', 'permitted_recipients', 'confidentiality_duration_months', 'effective_date', 'end_date', 'return_delete_terms', 'dispute_terms', 'other_terms'],
    required: [...essentials, 'nda_purpose', 'confidentiality_scope', 'permitted_recipients', 'confidentiality_duration_months', 'effective_date', 'return_delete_terms', 'dispute_terms'] },
  { id: 'commission_minutes', title: 'Biên bản đối soát hoa hồng (mẫu cũ)', description: 'Dùng cho Thỏa thuận giới thiệu cũ. ' + 'Bản nháp đối chiếu số liệu; không phải xác nhận đã trả tiền, hóa đơn hoặc chứng từ thu/chi.',
    fields: [...partyFields, 'period_start', 'period_end', 'agreement_reference', 'order_references', 'commission_basis', 'commission_cost_terms', 'collected_amount', 'vat_amount', 'billed_shipping_amount', 'refunded_amount', 'cancelled_amount', 'internal_cost_total', 'commission_rate_percent', 'adjustment_amount', 'adjustment_reason', 'settlement_terms', 'tax_terms', 'other_terms'],
    required: [...essentials, 'period_start', 'period_end', 'agreement_reference', 'order_references', 'commission_basis', 'collected_amount', 'vat_amount', 'billed_shipping_amount', 'refunded_amount', 'cancelled_amount', 'commission_rate_percent', 'adjustment_amount', 'settlement_terms', 'tax_terms'] },
  ...businessDocumentTemplates(partyFields, essentials),
  ...b2bBusinessDocumentTemplates(partyFields, essentials),
].map(template => Object.freeze({ ...template, fields: Object.freeze(template.fields), required: Object.freeze(template.required) })));
const templateFor = id => DOCUMENT_TEMPLATES.find(template => template.id === id);
const empty = value => value === null || value === undefined || value === '';
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const cleanText = value => value.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').replace(/[\t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
function isoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function normalizeDocumentDraft(input = {}) {
  const data = { ...DOCUMENT_DEFAULTS }, errors = {};
  if (!object(input)) return { data, errors: { _form: 'Bản nháp phải là một đối tượng JSON.' } };
  if (input.template_id !== undefined) {
    if (!templateFor(input.template_id)) errors.template_id = 'Chọn mẫu văn bản hợp lệ.';
    else data.template_id = input.template_id;
  }
  for (const field of DOCUMENT_FIELDS) {
    if (!Object.hasOwn(input, field.name)) continue;
    const value = input[field.name];
    if (field.type === 'number') {
      if (empty(value)) { data[field.name] = null; continue; }
      const raw = typeof value === 'string' ? value.trim() : String(value);
      const precision = field.integer ? 0 : field.precision ?? 2;
      const pattern = new RegExp(`^-?\\d+${precision ? `(?:\\.\\d{1,${precision}})?` : ''}$`);
      const parsed = Number(raw);
      if (!['string', 'number'].includes(typeof value) || !pattern.test(raw) || !Number.isFinite(parsed) || parsed < field.min || parsed > field.max || (field.integer && !Number.isInteger(parsed))) errors[field.name] = `Nhập số hợp lệ từ ${field.min} đến ${field.max}${field.integer ? ' (số nguyên)' : ''}.`;
      else data[field.name] = parsed;
    } else {
      if (value === null) { data[field.name] = ''; continue; }
      if (typeof value !== 'string') { errors[field.name] = 'Thông tin phải là văn bản.'; continue; }
      let cleaned = cleanText(value);
      if (field.type !== 'textarea') cleaned = cleaned.replace(/\s+/g, ' ');
      if (cleaned.length > field.maxLength) { errors[field.name] = `Nhập tối đa ${field.maxLength} ký tự.`; cleaned = cleaned.slice(0, field.maxLength).replace(/[\ud800-\udbff]$/, ''); }
      if (field.type === 'date' && cleaned && !isoDate(cleaned)) { errors[field.name] = 'Nhập ngày có thật theo dạng YYYY-MM-DD.'; continue; }
      if (field.type === 'email' && cleaned && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) errors[field.name] = 'Nhập email hợp lệ hoặc để trống.';
      if (field.options && (cleaned || field.name !== 'employment_type') && !field.options.some(option => option.value === cleaned)) errors[field.name] = 'Chọn một giá trị hợp lệ.';
      data[field.name] = cleaned;
    }
  }
  return { data, errors };
}

export function createDocumentDraft(templateId = 'distributor_agreement', input = {}) {
  const template = templateFor(templateId);
  if (!template) throw new Error('document_template_invalid');
  const identity = template.workflowOnly ? { company_contact_phone: '' }
    : template.group ? { company_legal_name: PROFILE_LEGAL.name, company_tax_id: PROFILE_LEGAL.taxNumber } : {};
  return normalizeDocumentDraft({ ...identity, ...(object(input) ? input : {}), template_id: templateId }).data;
}

// No legal identity is inferred from a trading name, contact person or region.
// Explicit whitelist means bank data, review notes, costs and margins never travel.
export function prefillPartner(partner = {}) {
  if (!object(partner)) return {};
  const values = {
    partner_trade_name: partner.business_name,
    partner_contact_name: partner.contact_name,
    partner_contact_phone: partner.phone,
    partner_contact_email: partner.email,
    partner_code: partner.code,
    partner_region: partner.region,
    commission_basis: partner.commission_basis ?? 'revenue',
    first_order_rate_percent: partner.first_order_rate_percent ?? partner.default_rate_percent ?? partner.rate_percent ?? null,
    repeat_rate_percent: partner.repeat_rate_percent ?? null,
    repeat_order_limit: partner.repeat_order_limit ?? null,
  };
  const classic = object(partner.classic_agreement) ? partner.classic_agreement : null;
  if (classic) Object.assign(values, { commission_policy:'classic', commission_basis:'profit', first_order_rate_percent:classic.first_rate,
    repeat_rate_percent:classic.repeat_rate, repeat_order_limit:null,
    commission_policy_notes:`Classic / hạng, phiên bản ${classic.version}. Chỉ đơn do đối tác mang về và được Hoàng Long xác nhận nguồn. Hệ số thưởng tháng ${classic.monthly_bonus_multiplier}; chỉ dùng khi bảng thưởng đã được duyệt. Thưởng cá nhân theo quyết định riêng. Không cộng chồng hoa hồng tỷ lệ với hưởng chênh giá.` });
  const input = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
  const normalized = normalizeDocumentDraft(input);
  return Object.fromEntries(Object.keys(input).map(key => [key, normalized.data[key]]));
}

const cash = value => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)} VND`;
const percent = value => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }).format(value)}%`;
function reconciliationAmounts(data, errors) {
  const keys = ['collected_amount', 'vat_amount', 'billed_shipping_amount', 'refunded_amount', 'cancelled_amount'];
  const amounts = { eligibleBase: null, revenueBase: null, commissionBase: null, profitBase: null, calculatedCommission: null, proposedCommission: null };
  if (keys.some(key => empty(data[key]) || errors[key])) return amounts;
  const cents = value => BigInt(Math.round(value * 100));
  const base = [data.vat_amount, data.billed_shipping_amount, data.refunded_amount, data.cancelled_amount].reduce((sum, value) => sum - cents(value), cents(data.collected_amount));
  amounts.eligibleBase = Number(base > 0n ? base : 0n) / 100;
  amounts.revenueBase = amounts.eligibleBase;
  const revenue = base > 0n ? base : 0n;
  const costsKnown = !empty(data.internal_cost_total) && !errors.internal_cost_total;
  const profit = costsKnown ? revenue - cents(data.internal_cost_total) : null;
  amounts.profitBase = profit === null ? null : Number(profit > 0n ? profit : 0n) / 100;
  if (!['profit', 'revenue'].includes(data.commission_basis) || errors.commission_basis) return amounts;
  if (data.commission_basis === 'profit' && !costsKnown) return amounts;
  const commissionBase = data.commission_basis === 'profit' ? (profit > 0n ? profit : 0n) : revenue;
  amounts.commissionBase = Number(commissionBase) / 100;
  if (empty(data.commission_rate_percent) || errors.commission_rate_percent) return amounts;
  const rate = BigInt(Math.round(data.commission_rate_percent * 10000));
  const calculated = (commissionBase * rate + 50000000n) / 100000000n;
  amounts.calculatedCommission = Math.min(Math.floor(amounts.commissionBase), Number(calculated));
  if (!empty(data.adjustment_amount) && !errors.adjustment_amount) amounts.proposedCommission = amounts.calculatedCommission + data.adjustment_amount;
  return amounts;
}

export function validateDocument(templateId, input = {}, { forExport = false } = {}) {
  const normalized = normalizeDocumentDraft(input), data = { ...normalized.data, template_id: templateId }, errors = { ...normalized.errors };
  const template = templateFor(templateId);
  if (template) for (const key of Object.keys(errors)) if (!template.fields.includes(key) && !['_form', 'template_id'].includes(key)) delete errors[key];
  if (!template) errors.template_id = 'Chọn mẫu văn bản hợp lệ.';
  const required = [...(template?.required || [])];
  if (templateId === 'partner_agreement' && data.commission_policy === 'classic') {
    const limitIndex=required.indexOf('repeat_order_limit'); if(limitIndex>=0)required.splice(limitIndex,1);
    required.push('repeat_rate_percent');
    if(data.commission_basis!=='profit')errors.commission_basis='Classic tính trên lãi sau chi phí, trước hoa hồng.';
  } else if (templateId === 'partner_agreement' && data.repeat_order_limit > 0) required.push('repeat_rate_percent');
  if (templateId === 'commission_minutes' && data.adjustment_amount !== null && data.adjustment_amount !== 0) required.push('adjustment_reason');
  if (templateId === 'commission_minutes' && data.commission_basis === 'profit') required.push('internal_cost_total');
  if (template?.employee) {
    const { employment_type: type, employment_start: begins, employment_end: finishes, employee_birth: birth } = data;
    if (birth && begins && birth >= begins) errors.employee_birth = 'Ngày sinh phải trước ngày bắt đầu.';
    if (type === 'fixed') {
      required.push('employment_end');
      if (begins && finishes) {
        const latestEnd = String(Number(begins.slice(0, 4)) + 3).padStart(4, '0') + begins.slice(4);
        if (finishes < begins || finishes > latestEnd) errors.employment_end = 'Ngày kết thúc phải từ ngày bắt đầu và trong thời hạn tối đa 36 tháng.';
      }
    } else if (type === 'indefinite' && finishes) {
      errors.employment_end = 'Bỏ trống ngày kết thúc của hợp đồng không xác định thời hạn.';
    }
  }
  if (templateId === 'tea_trade_agreement' && !data.tea_raw_spec && !data.tea_finished_spec) {
    errors.tea_raw_spec = 'Điền ít nhất một phụ lục quy cách phù hợp với loại trà mua bán.';
  }
  const [start, end] = ['commission_minutes', 'distributor_settlement'].includes(templateId) ? ['period_start', 'period_end'] : ['effective_date', 'end_date'];
  if (template?.fields.includes(end) && data[start] && data[end] && data[start] > data[end]) errors[end] = 'Ngày kết thúc không được trước ngày bắt đầu.';
  const missing = [...new Set(required)].filter(name => empty(data[name]));
  const missingFields = missing.map(name => ({ name, label: DOCUMENT_SCHEMA[name].label }));
  if (forExport) for (const name of missing) errors[name] ||= 'Cần xác nhận thông tin trước khi in / xuất để sử dụng.';
  const amounts = reconciliationAmounts(data, errors);
  if (template?.fields.includes('b2b_subtotal') && !errors.b2b_subtotal && !errors.b2b_vat_percent) {
    amounts.b2bTotals = calculateInvoiceTotals([{ qty: 1, price: data.b2b_subtotal }], data.b2b_vat_percent);
  }
  if (templateId === 'commission_minutes' && amounts.proposedCommission !== null && (amounts.proposedCommission < 0 || amounts.proposedCommission > amounts.commissionBase)) {
    errors.adjustment_amount = 'Hoa hồng sau điều chỉnh phải nằm trong cơ sở tính đủ điều kiện.';
    amounts.proposedCommission = null;
  }
  const warnings = [DOCUMENT_DRAFT_WARNING];
  if (missing.length) warnings.push(`Còn thiếu ${missing.length} mục cần xác nhận; bản xem trước dùng chỗ trống, chưa đủ để in / xuất sử dụng.`);
  if (Object.keys(errors).length) warnings.push('Có dữ liệu chưa hợp lệ; cần sửa các mục được đánh dấu.');
  if (templateId === 'commission_minutes') warnings.push('Biên bản này chỉ là số liệu đề xuất đối chiếu, không xác nhận đã trả hoa hồng. Không trừ trùng VAT, vận chuyển, tiền hoàn và tiền đơn hủy; nhóm đơn khác tỷ lệ cần tách bảng kê.');
  return { valid: Boolean(template) && !missing.length && !Object.keys(errors).length, data, errors, missing, missingFields, warnings, amounts };
}

export function buildDocument(templateId, input = {}) {
  const template = templateFor(templateId);
  if (!template) throw new Error('document_template_invalid');
  const validation = validateDocument(templateId, input, { forExport: true });
  const data = validation.data;
  const value = key => {
    const field = DOCUMENT_SCHEMA[key];
    if (empty(data[key])) return `[Chưa điền: ${field.label}]`;
    if (field.type === 'date') return data[key].split('-').reverse().join('/');
    if (key === 'employment_type') return field.options.find(option => option.value === data[key])?.label || '[Chưa chọn loại hợp đồng]';
    return String(data[key]);
  };
  const rate = key => empty(data[key]) ? `[Chưa thống nhất: ${DOCUMENT_SCHEMA[key].label}]` : percent(data[key]);
  const money = key => empty(data[key]) ? `[Chưa xác nhận: ${DOCUMENT_SCHEMA[key].label}]` : cash(data[key]);
  const sections = [
    { title: 'Thông tin văn bản', paragraphs: [`Số / mã: ${value('document_ref')}. Ngày lập: ${value('document_date')}.${template.workingSheet ? '' : ` Địa điểm: ${value('signing_place')}.`}`] },
    { title: template.oneParty ? 'Công ty và chủ sở hữu' : template.workingSheet ? 'Bên bán và bên mua' : 'Các bên giao kết', paragraphs: [
      `${template.employee ? 'NGƯỜI SỬ DỤNG LAO ĐỘNG' : template.oneParty ? 'CÔNG TY' : template.workflowOnly ? 'BÊN A · BÊN BÁN' : 'BÊN A'}: ${value('company_legal_name')}. MST: ${value('company_tax_id')}. Địa chỉ đăng ký: ${value('company_registered_address')}.${template.workingSheet ? '' : ` ${template.oneParty ? 'Chủ sở hữu / người có thẩm quyền' : 'Người ký'}: ${value('company_representative')}. Tư cách / thẩm quyền: ${value('company_representative_title')}.`}`,
    ] },
  ];
  if (template.employee) {
    sections[1].paragraphs.push(
      `NGƯỜI LAO ĐỘNG: ${value('employee_name')}. Ngày sinh: ${value('employee_birth')}. Giới tính: ${value('employee_gender')}.`,
      `Nơi cư trú: ${value('employee_address')}. Giấy tờ định danh: ${value('employee_id')}.`,
    );
  } else if (!template.oneParty) {
    sections[1].paragraphs.push(
      `BÊN B${template.workflowOnly ? ' · BÊN MUA' : ''}: ${value('partner_legal_name')}. ${data.partner_trade_name ? `Tên hoạt động: ${data.partner_trade_name}. ` : ''}${data.partner_tax_id ? `MST: ${data.partner_tax_id}. ` : ''}Địa chỉ: ${value('partner_address')}.${template.workingSheet ? '' : ` Người ký: ${value('partner_representative')}. Tư cách / thẩm quyền: ${value('partner_representative_title')}.`}`,
    );
    const partnerDetails = [data.partner_code && `Mã đối tác: ${data.partner_code}`, data.partner_region && `Khu vực: ${data.partner_region}`, data.partner_contact_name && `Người liên hệ Bên B: ${data.partner_contact_name}`].filter(Boolean).join('. ');
    if (partnerDetails) sections[1].paragraphs.push(partnerDetails);
  }
  for (const [index, section] of (template.sections || []).entries()) {
    sections.push({
      title: `${index + 1}. ${section.title}`,
      paragraphs: [
        ...section.fields
          .filter(key => key !== 'employment_end' || data.employment_type === 'fixed')
          .filter(key => !template.optionalFields?.includes(key) || !empty(data[key]))
          .map(key => `${DOCUMENT_SCHEMA[key].label}: ${key === 'b2b_subtotal' ? money(key) : key === 'b2b_vat_percent' ? rate(key) : value(key)}`),
        section.fields.includes('b2b_subtotal') && validation.amounts.b2bTotals
          ? `Thuế VAT: ${cash(validation.amounts.b2bTotals.vatAmount)}. Tổng thanh toán: ${cash(validation.amounts.b2bTotals.total)}.`
          : null,
        section.note,
      ].filter(Boolean),
    });
  }
  if (templateId === 'partner_agreement') sections.push(
    { title: '1. Phạm vi và ghi nhận giới thiệu', paragraphs: [`Vai trò: ${value('partner_role')}. Phạm vi sản phẩm: ${value('product_scope')}.`, value('referral_scope'), value('lead_ownership_terms'), 'Chỉ chuyển thông tin liên hệ được phép chia sẻ. Hoàng Long đối chiếu khách trùng / khách đã có và xác nhận hồ sơ được tiếp nhận. Bên B không tự cam kết giá, công nợ, chất lượng hoặc thay mặt Bên A ký kết nếu chưa được ủy quyền riêng.'] },
    { title: '2. Điều kiện hoa hồng', paragraphs: [
      data.commission_policy === 'classic' ? `Hai đơn đủ điều kiện đầu của cùng khách: ${rate('first_order_rate_percent')}. Từ đơn đủ điều kiện thứ ba: ${rate('repeat_rate_percent')}. Chỉ tính các đơn do Bên B mang về, được xác nhận nguồn; các đơn trước cần hoàn tất, thu đủ tiền và không hoàn tiền để được tính vào số lần mua.` : `Đơn đầu đủ điều kiện: ${rate('first_order_rate_percent')}.`,
      data.commission_policy === 'classic' ? 'Chính sách áp dụng cho đơn phát sinh từ ngày hiệu lực, không tự thay đổi quyền hưởng hoặc lịch sử đã chi trả trước đó. Hoa hồng theo hạng không cộng chồng với tỷ lệ tái mua; thưởng tháng và thưởng cá nhân được đối soát riêng theo chính sách đã duyệt.' : data.repeat_order_limit === 0 ? 'Không áp dụng hoa hồng cho đơn tái mua theo phạm vi bản nháp này.' : data.repeat_order_limit === null ? 'Quyền hưởng đơn tái mua: chưa thống nhất số đơn và tỷ lệ.' : `Tối đa ${data.repeat_order_limit} đơn tái mua tiếp theo đủ điều kiện, tỷ lệ ${rate('repeat_rate_percent')}; không mặc định hưởng vô thời hạn.`,
      'Doanh thu thực thu đủ điều kiện loại trừ VAT, phí vận chuyển thu của khách, tiền hoàn và doanh thu đơn hủy. Việc giới thiệu, gửi mẫu, ký báo giá hoặc tạo đơn chưa tự tạo quyền nhận hoa hồng. Mỗi khoản loại trừ chỉ tính một lần.',
      data.commission_basis === 'profit' ? 'Cơ sở tính: phần lãi còn lại sau toàn bộ chi phí của đơn đã được xác nhận, trước khi trừ chính hoa hồng. Hoa hồng = tỷ lệ thỏa thuận × max(0, doanh thu thực thu đủ điều kiện - chi phí đã xác nhận). Lãi bằng 0 hoặc âm thì hoa hồng bằng 0; chưa đủ chi phí thì chưa duyệt chi.' : 'Cơ sở tính theo điều kiện doanh thu: tỷ lệ thỏa thuận × doanh thu thực thu đủ điều kiện. Không tự đổi điều kiện đã ký sang tính trên lãi.',
      ...(data.commission_policy_notes ? [value('commission_policy_notes')] : []),
      value('commission_cost_terms'),
      'Nhà phân phối mua để bán lại không tự được cộng hoa hồng vào chiết khấu mua sỉ; trường hợp áp dụng đồng thời cần thỏa thuận riêng bằng văn bản.',
      `Ngân sách chi phí giới thiệu được chấp thuận: ${money('approved_expense_budget')}. Chỉ phát sinh chi phí do Bên A chịu khi được chấp thuận riêng; căn cứ, hạn mức và chứng từ phải được hai bên xác nhận.`,
    ] },
    { title: '3. Đối soát, thuế và thực hiện', paragraphs: [value('settlement_terms'), 'Thay đổi đơn, hoàn tiền hoặc quyền hưởng phải được đối chiếu lại và thống nhất cách xử lý, giữ nguyên lịch sử chi trả. Văn bản thỏa thuận không thay thế chứng từ chuyển / nhận tiền.', value('tax_terms')] },
    { title: '4. Thời gian, chấm dứt và bất đồng', paragraphs: [`Ngày bắt đầu: ${value('effective_date')}. ${data.end_date ? `Ngày kết thúc: ${value('end_date')}.` : 'Ngày kết thúc chưa ghi; hai bên cần xác nhận phạm vi thời gian trước khi ký.'}`, value('termination_terms'), value('dispute_terms')] },
  );
  if (templateId === 'distributor_agreement') sections.push(...distributorAgreementSections(data, { value, money, rate }));
  if (templateId === 'distributor_settlement') sections.push(...distributorSettlementSections(data, { value, money, rate }));
  if (templateId === 'mutual_nda') sections.push(
    { title: '1. Mục đích và phạm vi hai chiều', paragraphs: [value('nda_purpose'), `Nhóm thông tin: ${value('confidentiality_scope')}.`, 'Mỗi bên có thể là bên cung cấp hoặc bên nhận thông tin. Thông tin chỉ được sử dụng cho mục đích đã thống nhất; không tự chuyển giao quyền sở hữu, công thức, nhãn hiệu hoặc quyền khai thác thương mại.'] },
    { title: '2. Sử dụng và giới hạn tiếp cận', paragraphs: [`Người / nhóm được tiếp cận: ${value('permitted_recipients')}.`, 'Bên nhận quản lý truy cập phù hợp, chỉ chia sẻ trong phạm vi cần thiết với người có nghĩa vụ bảo mật tương ứng. Không cung cấp trái phép thông tin khách hàng hoặc dữ liệu cá nhân; việc chia sẻ phải có căn cứ và phạm vi phù hợp.', 'Không coi là thông tin mật nếu có căn cứ chứng minh thông tin đã công khai hợp pháp, đã được biết hợp pháp trước khi nhận, tự phát triển độc lập hoặc được bên thứ ba cung cấp hợp pháp mà không có nghĩa vụ bảo mật. Khi phải cung cấp theo yêu cầu hợp pháp, chỉ cung cấp trong phạm vi cần thiết và thông báo cho bên cung cấp nếu pháp luật cho phép.'] },
    { title: '3. Thời gian, hoàn trả và sự cố', paragraphs: [`Bắt đầu: ${value('effective_date')}. ${data.end_date ? `Kết thúc trao đổi: ${value('end_date')}. ` : ''}Thời hạn bảo mật sau khi kết thúc trao đổi: ${empty(data.confidentiality_duration_months) ? '[Chưa thống nhất số tháng]' : `${data.confidentiality_duration_months} tháng`}.`, value('return_delete_terms'), 'Khi phát hiện truy cập / tiết lộ ngoài phạm vi, thông báo đầu mối bên kia, phối hợp hạn chế ảnh hưởng và lưu bằng chứng xử lý. Hồ sơ phải lưu theo yêu cầu pháp luật được bảo vệ trong thời gian lưu giữ.'] },
    { title: '4. Xử lý bất đồng', paragraphs: [value('dispute_terms')] },
  );
  if (templateId === 'commission_minutes') {
    const amount = key => validation.amounts[key] === null ? '[Chưa đủ số liệu hợp lệ để tính]' : cash(validation.amounts[key]);
    sections.push(
      { title: '1. Kỳ và căn cứ đối chiếu', paragraphs: [`Từ ${value('period_start')} đến ${value('period_end')}. Căn cứ: ${value('agreement_reference')}.`, value('order_references'), 'Chỉ đối chiếu các đơn thuộc phạm vi đã được tiếp nhận và đủ điều kiện theo thỏa thuận. Khác tỷ lệ hoặc khác cơ sở tính phải tách bảng kê, không tự áp dụng một tỷ lệ cho mọi đơn.'] },
      { title: '2. Số liệu đối chiếu (VND)', paragraphs: [
        `Tiền thực thu: ${money('collected_amount')}. VAT còn lại loại trừ: ${money('vat_amount')}. Vận chuyển thu của khách còn lại loại trừ: ${money('billed_shipping_amount')}.`,
        `Tiền thực hoàn: ${money('refunded_amount')}. Phần thu từ đơn hủy chưa nằm trong khoản hoàn: ${money('cancelled_amount')}. Mỗi khoản chỉ loại trừ một lần; không dùng giá trị báo giá hoặc tổng đơn thay cho tiền đã thu.`,
        `Doanh thu đủ điều kiện: ${amount('revenueBase')}. ${data.commission_basis === 'profit' ? `Chi phí trước hoa hồng: ${money('internal_cost_total')}. Lãi đủ điều kiện: ${amount('profitBase')}.` : 'Tính theo điều kiện doanh thu.'} Cơ sở tính hoa hồng: ${amount('commissionBase')}. Tỷ lệ đối chiếu: ${rate('commission_rate_percent')}. Hoa hồng theo tỷ lệ, làm tròn nguyên đồng: ${amount('calculatedCommission')}.`,
        data.commission_basis === 'profit' ? value('commission_cost_terms') : 'Giữ điều kiện doanh thu đã được thống nhất; không đổi cơ sở tính bằng việc lập biên bản này.',
        `Điều chỉnh có căn cứ: ${money('adjustment_amount')}. ${data.adjustment_amount !== null && data.adjustment_amount !== 0 ? `Lý do: ${value('adjustment_reason')}.` : 'Không suy ra một điều chỉnh chưa được nhập / xác nhận.'}`,
        `Hoa hồng sau điều chỉnh: ${amount('proposedCommission')}. Cần hai bên kiểm tra và phê duyệt; không phải thông báo đã chuyển hoặc đã nhận tiền.`,
      ] },
      { title: '3. Điểm cần xác nhận và bước tiếp theo', paragraphs: [value('settlement_terms'), value('tax_terms'), 'Biên bản dự thảo chưa xác nhận số dư công nợ cuối cùng, đã thanh toán hoặc đã hoàn thành nghĩa vụ. Các khoản hoàn / hủy, thay đổi quyền hưởng đơn đầu / tái mua và chênh lệch cần được đối chiếu riêng với chứng từ; lịch sử chi trả không bị sửa bởi việc lập bản này.'] },
    );
  }
  if (data.other_terms) sections.push({ title: 'Nội dung bổ sung do người lập nhập', paragraphs: [data.other_terms] });
  if (!template.workingSheet) sections.push({ title: 'Liên hệ và rà soát trước ký', paragraphs: [
    [
      data.company_contact_phone && `${template.oneParty || template.employee ? 'Công ty' : 'Bên A'}: ${data.company_contact_phone}`,
      data.company_contact_email,
      ...(!template.oneParty && !template.employee ? [data.partner_contact_phone && `Bên B: ${data.partner_contact_phone}`, data.partner_contact_email] : []),
    ].filter(Boolean).join(' · ') || 'Đầu mối liên hệ: [Chưa điền].',
    !template.workflowOnly && `Liên hệ thương hiệu: ${EVENT_CONTACT.name} · ${EVENT_CONTACT.website}. Thông tin thương hiệu / người liên hệ không thay thế pháp nhân và thẩm quyền ký đã xác minh.`,
  ].filter(Boolean) });
  const signatureBlocks = template.workingSheet ? [] : [
    { title: template.employee ? 'NGƯỜI SỬ DỤNG LAO ĐỘNG' : template.oneParty ? 'CHỦ SỞ HỮU CÔNG TY' : 'ĐẠI DIỆN BÊN A', name: data.company_representative, titleRole: data.company_representative_title },
  ];
  if (template.employee) signatureBlocks.push({ title: 'NGƯỜI LAO ĐỘNG', name: data.employee_name, titleRole: 'Người lao động' });
  else if (!template.oneParty && !template.workingSheet) signatureBlocks.push({ title: 'ĐẠI DIỆN BÊN B', name: data.partner_representative, titleRole: data.partner_representative_title });
  const warning = template.workingSheet ? 'BẢNG ĐỐI CHIẾU NỘI BỘ · HÓA ĐƠN CHƯA PHÁT HÀNH' : DOCUMENT_DRAFT_WARNING;
  const plainText = [warning, template.title.toLocaleUpperCase('vi-VN'), ...sections.flatMap(section => ['', section.title, ...section.paragraphs]), '', ...signatureBlocks.flatMap(block => [block.title, 'Ký, ghi rõ họ tên / chức danh; đóng dấu khi áp dụng:', '', '________________________________', block.name || '[Họ tên người ký]', block.titleRole || '[Tư cách / thẩm quyền ký]', 'Ngày ký: ____ / ____ / ______', ''])].join('\n');
  return { templateId, title: template.title, sections, signatureBlocks, plainText, validation, warnings: validation.warnings, draft: true };
}

// ── Hợp đồng hợp tác phân phối (mirrors the Dec 2026 contract, Điều 1–12) ──────────
function distributorAgreementSections(data, { value, money, rate }) {
  const vnd = key => money(key).replace(' VND', ' đồng');
  return [
    { title: 'Điều 1. Định nghĩa', paragraphs: [
      'Sản phẩm: các dòng trà do Bên A cung cấp theo bảng giá đại lý hiện hành, bao gồm trà Shan Tuyết cổ thụ Hoàng Su Phì và các sản phẩm khác Bên A công bố trong từng thời kỳ.',
      'Đội phân phối: Bên B và các cá nhân, tổ chức do Bên B tuyển chọn, quản lý để bán Sản phẩm. Bên B chịu trách nhiệm toàn bộ về Đội phân phối trước Bên A.',
      'Đơn hàng do Bên B xúc tiến: đơn của khách hàng do Bên B hoặc Đội phân phối giới thiệu, đã được Bên B đăng ký với Bên A trước khi phát sinh đơn đầu tiên, bao gồm các đơn mua lại của khách hàng đó trong thời hạn hợp đồng.',
      'Doanh số tính thưởng: tổng giá trị các Đơn hàng do Bên B xúc tiến đã được khách hàng thanh toán đủ cho Bên A, tính theo giá trước chiết khấu, chưa gồm thuế GTGT, trừ giá trị hàng bị trả lại hoặc hủy. Doanh số lũy kế: tổng Doanh số tính thưởng cộng dồn từ ngày hợp đồng có hiệu lực.',
      'Lợi nhuận đơn hàng: doanh thu thực thu (sau chiết khấu, chưa gồm thuế GTGT) của Đơn hàng do Bên B xúc tiến, trừ giá vốn hàng bán, bao bì, vận chuyển, chiết khấu, thưởng tại Điều 3 và các chi phí trực tiếp khác có chứng từ.',
    ] },
    { title: 'Điều 2. Phạm vi hợp tác', paragraphs: [
      'Bên A đồng ý để Bên B phân phối, giới thiệu và bán Sản phẩm của Bên A. Bên B xây dựng và vận hành Đội phân phối để phát triển khách hàng HORECA, quán đồ uống, cửa hàng, doanh nghiệp và khách lẻ.',
      `Khu vực / kênh phân phối: ${data.distribution_scope || 'không giới hạn'}.`,
      'Hợp đồng này không phải là hợp đồng độc quyền, trừ khi hai bên có phụ lục thỏa thuận khác.',
    ] },
    { title: 'Điều 3. Thưởng doanh số theo bậc', paragraphs: [
      'Phân loại đơn hàng: Đơn sỉ (đơn tấn) là trà nguyên liệu bán theo khối lượng lớn, không đóng gói thành phẩm. Đơn thương mại là sản phẩm thành phẩm, đóng gói mang thương hiệu Bên A, bán cho cửa hàng, quán, HORECA, doanh nghiệp, quà tặng, không phụ thuộc giá trị hay khối lượng đơn.',
      `Thưởng đơn sỉ: cứ mỗi ${vnd('wholesale_step_amount')} Doanh số lũy kế đơn sỉ, Bên B được thưởng ${vnd('wholesale_step_bonus')}. Ngoài ra, cứ mỗi ${data.wholesale_volume_step_kg ? new Intl.NumberFormat('vi-VN').format(data.wholesale_volume_step_kg) : value('wholesale_volume_step_kg')} kg khối lượng lũy kế đơn sỉ, Bên B được thưởng thêm ${vnd('wholesale_volume_bonus')}.`,
      `Thưởng đơn thương mại: cứ mỗi ${vnd('commercial_step_amount')} Doanh số lũy kế đơn thương mại, Bên B được thưởng ${vnd('commercial_step_bonus')}.`,
      'Doanh số và khối lượng của mỗi loại đơn được cộng dồn riêng. Phần chưa đủ một mốc được chuyển sang kỳ sau để tiếp tục cộng dồn.',
      'Việc phân chia tiền thưởng trong nội bộ Đội phân phối do Bên B tự quyết định và tự chịu trách nhiệm.',
    ] },
    { title: 'Điều 4. Chia lợi nhuận (cổ phần lợi nhuận)', paragraphs: [
      `Ngoài thưởng tại Điều 3, Bên B được chia Lợi nhuận đơn hàng của mọi Đơn hàng do Bên B xúc tiến thành công, với tỷ lệ ${rate('wholesale_profit_share_percent')} đối với đơn sỉ và ${rate('commercial_profit_share_percent')} đối với đơn thương mại, tính riêng cho từng đơn hàng.`,
      'Khoản chia lợi nhuận được tính khi đơn hàng đã thanh toán đủ, được đối soát và chi trả cùng kỳ với tiền thưởng theo Điều 6. Khi đối soát, Bên A cung cấp bảng tính Lợi nhuận đơn hàng; Bên B có quyền yêu cầu giải trình các khoản chi phí.',
      'Quyền lợi tại Điều này là quyền chia lợi nhuận theo hợp đồng, không phải phần vốn góp hay cổ phần theo Luật Doanh nghiệp, không làm Bên B trở thành thành viên hoặc cổ đông của Bên A và không có quyền biểu quyết hay quản lý đối với Bên A.',
      'Quyền lợi tại Điều này chấm dứt cùng hợp đồng, trừ các đơn hàng đã phát sinh trước ngày chấm dứt.',
    ] },
    { title: 'Điều 5. Giá bán, chiết khấu và đặt hàng', paragraphs: [
      'Bên B mua hoặc chốt đơn theo bảng giá đại lý Bên A ban hành tại từng thời điểm.',
      `Đơn sỉ không áp dụng chiết khấu. Đơn thương mại được chiết khấu tối đa ${rate('commercial_max_discount_percent')} giá trị mỗi đơn; mức cụ thể được ghi trên báo giá hoặc đơn đặt hàng được Bên A xác nhận.`,
      'Bên B không được bán thấp hơn giá bán lẻ niêm yết của Bên A khi chưa có sự đồng ý bằng văn bản của Bên A. Hàng hóa được giao kèm hóa đơn, chứng từ hợp lệ theo quy định.',
    ] },
    { title: 'Điều 6. Đối soát và thanh toán thưởng', paragraphs: [
      `Hai bên đối soát Doanh số tính thưởng hằng tháng, chậm nhất ngày ${value('settlement_day')} của tháng kế tiếp. Bên A thanh toán trong vòng ${value('settlement_payment_days')} ngày kể từ ngày hai bên ký biên bản đối soát, bằng chuyển khoản vào tài khoản của Bên B${data.partner_bank_account ? ` (${data.partner_bank_account})` : ''}.`,
      'Bên A khấu trừ thuế (nếu có) theo quy định pháp luật trước khi chi trả. Trường hợp Bên B là tổ chức, Bên B xuất hóa đơn cho khoản thưởng / hoa hồng nhận được.',
      'Nếu đơn hàng đã tính thưởng sau đó bị trả lại hoặc không thu được tiền, Bên A được trừ phần thưởng tương ứng vào kỳ thanh toán kế tiếp.',
    ] },
    { title: 'Điều 7. Quyền và nghĩa vụ của Bên A', paragraphs: [
      'Cung cấp Sản phẩm đúng chất lượng, đúng hạn, kèm tài liệu sản phẩm, hình ảnh, chứng nhận; hỗ trợ đào tạo kiến thức sản phẩm cho Đội phân phối; đối soát và thanh toán thưởng đúng hạn; được kiểm tra hoạt động bán hàng liên quan đến thương hiệu Trà Hoàng Long.',
    ] },
    { title: 'Điều 8. Quyền và nghĩa vụ của Bên B', paragraphs: [
      'Xây dựng, quản lý Đội phân phối và chịu trách nhiệm về hoạt động của Đội phân phối; sử dụng tên, hình ảnh, thương hiệu Trà Hoàng Long đúng hướng dẫn, không đưa thông tin sai lệch về Sản phẩm; báo cáo danh sách khách hàng và đơn hàng phát sinh làm căn cứ đối soát; được nhận thưởng và các quyền lợi theo hợp đồng.',
    ] },
    { title: 'Điều 9. Bảo mật', paragraphs: [
      `Hai bên giữ bí mật về giá vốn, chính sách chiết khấu, danh sách khách hàng và các thông tin kinh doanh khác của nhau, trong thời hạn hợp đồng và ${value('confidentiality_years')} năm sau khi chấm dứt.`,
    ] },
    { title: 'Điều 10. Thời hạn và chấm dứt hợp đồng', paragraphs: [
      `Hợp đồng có hiệu lực từ ngày ${value('effective_date')}, thời hạn ${value('contract_term_months')} tháng và tự động gia hạn từng kỳ tương ứng nếu không bên nào thông báo chấm dứt trước ${value('renewal_notice_days')} ngày.`,
      `Một bên được đơn phương chấm dứt nếu bên kia vi phạm nghiêm trọng và không khắc phục trong ${value('breach_cure_days')} ngày kể từ ngày nhận thông báo. Khi chấm dứt, Bên A vẫn thanh toán thưởng cho các đơn hàng đã đủ điều kiện trước ngày chấm dứt.`,
    ] },
    { title: 'Điều 11. Giải quyết tranh chấp', paragraphs: ['Tranh chấp được ưu tiên giải quyết bằng thương lượng. Nếu không thương lượng được trong 30 ngày, một bên có quyền đưa ra Tòa án có thẩm quyền tại Hà Nội.'] },
    { title: 'Điều 12. Điều khoản chung', paragraphs: [
      'Mọi sửa đổi, bổ sung phải lập thành phụ lục có chữ ký của hai bên. Hợp đồng lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản.',
      data.company_bank_account ? `Tài khoản Bên A: ${data.company_bank_account}.` : null,
    ].filter(Boolean) },
  ];
}

function distributorSettlementSections(data, { value, money: rawMoney }) {
  const r = settleDistributorPeriod(data);
  const money = key => rawMoney(key).replace(' VND', ' đồng');
  const vnd = n => `${new Intl.NumberFormat('vi-VN').format(n)} đồng`;
  return [
    { title: '1. Kỳ và căn cứ đối soát', paragraphs: [`Từ ${value('period_start')} đến ${value('period_end')}. Căn cứ: ${value('agreement_reference')}.`, data.order_references || 'Bảng kê đơn hàng: [Chưa điền].', 'Chỉ tính các Đơn hàng do Bên B xúc tiến đã được khách thanh toán đủ; doanh số tính trước chiết khấu, chưa gồm thuế GTGT.'] },
    { title: '2. Đơn sỉ (nguyên liệu)', paragraphs: [
      `Doanh số: lũy kế trước kỳ ${money('wholesale_prior_revenue')}, trong kỳ ${money('wholesale_period_revenue')}, lũy kế sau kỳ ${vnd(r.nextPrior.wholesale_revenue)}. Số mốc đạt trong kỳ: ${r.wholesale.revenueSteps} → thưởng ${vnd(r.wholesale.revenueBonus)}.`,
      `Khối lượng: lũy kế trước kỳ ${value('wholesale_prior_kg')} kg, trong kỳ ${value('wholesale_period_kg')} kg, lũy kế sau kỳ ${new Intl.NumberFormat('vi-VN').format(r.nextPrior.wholesale_kg)} kg. Số mốc đạt: ${r.wholesale.volumeSteps} → thưởng thêm ${vnd(r.wholesale.volumeBonus)}.`,
      `Chia lợi nhuận: ${value('wholesale_profit_share_percent')}% × lợi nhuận đơn hàng ${money('wholesale_period_profit')} = ${vnd(r.wholesale.profitShare)}.`,
    ] },
    { title: '3. Đơn thương mại (thành phẩm)', paragraphs: [
      `Doanh số: lũy kế trước kỳ ${money('commercial_prior_revenue')}, trong kỳ ${money('commercial_period_revenue')}, lũy kế sau kỳ ${vnd(r.nextPrior.commercial_revenue)}. Số mốc đạt: ${r.commercial.revenueSteps} → thưởng ${vnd(r.commercial.revenueBonus)}.`,
      `Chia lợi nhuận: ${value('commercial_profit_share_percent')}% × lợi nhuận đơn hàng ${money('commercial_period_profit')} = ${vnd(r.commercial.profitShare)}.`,
    ] },
    { title: '4. Tổng hợp', paragraphs: [
      `Tổng thưởng và chia lợi nhuận: ${vnd(r.gross)}. Trừ do hàng trả lại / không thu được tiền: ${vnd(r.clawback)}. Đề nghị thanh toán: ${vnd(r.payable)}${r.carriedOver ? `; khoản trừ còn lại ${vnd(r.carriedOver)} chuyển sang kỳ sau` : ''}.`,
      `Phần doanh số, khối lượng chưa đủ mốc được chuyển sang kỳ sau. Bên A thanh toán trong ${value('settlement_payment_days')} ngày sau khi hai bên ký biên bản; khấu trừ thuế (nếu có) theo quy định.`,
      'Số liệu đề xuất để hai bên đối chiếu và ký xác nhận; chưa phải chứng từ đã chi trả.',
    ] },
  ];
}
