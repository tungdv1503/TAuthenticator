import type { TranslationDictionary } from "./types";

export const vi: TranslationDictionary = {
  meta: {
    pageTitle: "TAuthenticator — Tạo mã 2FA TOTP & REST API không cần DB",
  },
  header: {
    statelessBadge: "Stateless · Không DB",
    tabs: {
      generator: "Tạo mã",
      saved: "Đã lưu",
      verify: "Xác thực",
      api: "REST API",
    },
    cooldownBadge: (seconds) => `Chờ ${seconds}s`,
    cooldownTooltip: (seconds) =>
      `Chống spam: có thể gửi yêu cầu tiếp theo từ Web sau ${seconds} giây`,
    languageLabel: "Chuyển đổi ngôn ngữ",
  },
  hero: {
    eyebrow: "RFC 6238 TOTP · Không Database · Chống Spam Web 15s",
    title: "Tạo mã xác thực 2FA qua Giao diện Web & REST API.",
    descriptionBeforeCode:
      "Dùng trực tiếp trên giao diện Web không cần nhập token, hoặc tích hợp hệ thống ngoài qua",
    descriptionMiddle: "kèm",
    descriptionAfterCode: "(không giới hạn 15s).",
  },
  footer: {
    left: "TAuthenticator — Bộ sinh mã TOTP stateless dùng Node.js crypto thuần.",
    right: "SHA-1 · SHA-256 · SHA-512",
  },
  generator: {
    inputTitle: "Khóa bí mật 2FA",
    inputHintBefore: "Mỗi dòng 1 khóa: Base32,",
    inputHintOr: "hoặc",
    revealSecrets: "Hiện khóa bí mật",
    maskSecrets: "Làm mờ khóa trên màn hình",
    generateButton: "Tạo mã OTP",
    generating: "Đang tạo...",
    waitCooldown: (sec) => `Chờ ${sec}s`,
    loadDemo: "Dùng mẫu thử",
    options: "Tùy chọn",
    clear: "Xóa",
    digits: "Số chữ số",
    digitsOption: (n) => `${n} chữ số`,
    period: "Chu kỳ",
    periodOption: (sec) => `${sec} giây`,
    hash: "Thuật toán",
    privacyNoteBefore: "Không cần nhập API token trên Web UI. Bảo vệ bằng",
    privacyNoteAfter: (sec) =>
      `và giới hạn ${sec} giây/lần gửi yêu cầu từ web để chống spam.`,
    outputTitle: "Mã xác thực trực tiếp",
    sync: "Đồng bộ",
    syncTooltip: "Làm mới mã từ server",
    copyAll: "Sao chép tất cả",
    copiedAll: "Đã sao chép",
    emptyTitle: "Dán khóa 2FA để bắt đầu",
    emptyDescriptionBefore:
      "Hỗ trợ khóa Base32 chuẩn, nhập hàng loạt nhiều dòng và link",
    emptyDescriptionAfter:
      'Nhấn "Tạo mã OTP" (hoặc Ctrl+Enter) để lấy mã trực tiếp.',
    pendingChangesHint:
      'Nhấn "Tạo mã OTP" để sinh mã cho danh sách khóa bạn vừa nhập.',
    trySample: "Thử với khóa mẫu",
    fallbackSecret: (i) => `Khóa #${i}`,
    fallbackAccount: (i) => `Tài khoản #${i}`,
    fallbackLine: (i) => `Dòng ${i}`,
  },
  otpCard: {
    clickToCopy: "Nhấn để sao chép mã OTP",
    copy: "Sao chép",
    copied: "Đã chép",
    savedTooltip: "Đã lưu trong bộ nhớ trình duyệt",
    saveTooltip: "Lưu vào localStorage của trình duyệt",
    deleteTooltip: "Xóa khỏi bộ nhớ trình duyệt",
    removeItemTooltip: "Xóa mục này",
    countdownTooltip: (remaining, period) =>
      `Còn ${remaining} giây trong chu kỳ ${period} giây`,
  },
  savedVault: {
    bannerBefore: "Lưu cục bộ trên trình duyệt (",
    bannerAfter:
      "). Dữ liệu chỉ nằm trên thiết bị này và không bao giờ lưu vào database phía server.",
    importJson: "Nhập JSON",
    exportJson: "Xuất JSON",
    importInvalidFormat:
      "Định dạng JSON không hợp lệ: cần mảng các đối tượng { label, input }.",
    importSuccess: (count) =>
      `Đã nhập ${count} tài khoản vào bộ nhớ trình duyệt.`,
    importParseError: "Không thể đọc tệp sao lưu JSON.",
    labelField: "Tên tài khoản",
    labelPlaceholder: "VD: GitHub Công ty",
    secretField: "Khóa Base32 hoặc link otpauth://",
    saveButton: "Lưu",
    searchPlaceholder: "Tìm tài khoản đã lưu...",
    refreshCodes: "Lấy / Làm mới mã",
    waitCooldown: (sec) => `Chờ ${sec}s`,
    clearAll: "Xóa toàn bộ",
    emptyTitle: "Chưa có tài khoản nào được lưu",
    emptySubtitle:
      "Thêm khóa 2FA ở khung trên hoặc nhấn nút lưu ở bất kỳ thẻ mã nào trong mục Tạo mã.",
    notLoadedYet:
      'Nhấn "Lấy / Làm mới mã" sau khi hết thời gian chờ để tải danh sách mã đã lưu.',
    defaultAccountName: "Tài khoản chưa đặt tên",
    importedAccountName: "Đã nhập",
    fallbackSaved: (i) => `Đã lưu #${i}`,
  },
  verifier: {
    title: "Xác thực mã TOTP",
    descriptionBefore:
      "Kiểm tra mã OTP người dùng nhập với khóa bí mật bằng so sánh an toàn thời gian (không cần token trên Web UI, áp dụng chống spam 15 giây/lần).",
    secretField: "Khóa bí mật hoặc link otpauth://",
    codeField: "Mã OTP cần kiểm tra",
    driftField: "Cửa sổ lệch giờ",
    driftExact: "Chỉ khung giờ hiện tại (±0)",
    driftRecommended: "±1 chu kỳ (khuyến nghị)",
    driftSteps: (n) => `±${n} chu kỳ`,
    digits: "Số chữ số",
    period: "Chu kỳ",
    hash: "Thuật toán",
    verifyButton: "Kiểm tra mã",
    verifying: "Đang kiểm tra...",
    waitCooldown: (sec) => `Chờ ${sec}s`,
    validTitle: "Mã xác thực hợp lệ",
    invalidTitle: "Mã xác thực không hợp lệ",
    deltaCurrent: "Khớp đúng khung thời gian hiện tại (delta 0).",
    deltaAdjacent: (delta) =>
      `Khớp với khung thời gian liền kề (delta ${delta}).`,
    invalidDetail:
      "Mã không khớp với bất kỳ chu kỳ nào trong cửa sổ lệch giờ đã chọn.",
    requestFailed: "Yêu cầu xác thực thất bại.",
  },
  apiDocs: {
    sectionTitle: "REST API cho hệ thống tích hợp",
    sectionSubtitle:
      "Các endpoint này dành cho hệ thống bên ngoài và bắt buộc dùng API_TOKEN (không bị giới hạn chờ 15s của Web UI).",
    externalOnlyNotice:
      "API Token chỉ áp dụng khi gọi API trực tiếp (/api/totp/* và /tok/*), không cần nhập khi dùng giao diện Web.",
    runRequest: "Chạy thử",
    running: "Đang gọi...",
    apiTokenLabel: "API Token (dùng để test trên Playground)",
    apiTokenPlaceholder:
      "Dán API_TOKEN từ file .env (để trống để test lỗi 401)",
    testSecret: "Khóa bí mật thử nghiệm",
    authHeaderStyle: "Kiểu Header xác thực",
    candidateToken: "Mã OTP kiểm tra",
    curlCommand: "Lệnh cURL",
    copy: "Sao chép",
    copied: "Đã chép",
    jsonPayload: "Dữ liệu JSON",
    liveResponse: "Phản hồi thực tế",
    responsePlaceholder:
      '// Nhấn "Chạy thử" để gửi request trực tiếp tới API tích hợp',
    endpoints: {
      tok: "Endpoint GET nhanh trả về mã OTP hiện tại và số giây còn lại.",
      "totp-get":
        "Endpoint GET chuẩn REST hỗ trợ tham số tùy chọn ?digits, ?period và ?algorithm.",
      generate:
        "Tạo mã OTP qua JSON body (khuyến nghị để khóa bí mật không xuất hiện trên URL).",
      batch:
        "Tạo tối đa 100 mã OTP trong 1 lần gọi, cô lập lỗi theo từng dòng.",
      verify:
        "Xác thực mã OTP an toàn thời gian (timing-safe) hỗ trợ cửa sổ lệch giờ.",
      parse:
        "Kiểm tra hợp lệ và tách thông tin từ link otpauth:// mà không trả về khóa gốc.",
    },
  },
  errors: {
    UNAUTHORIZED:
      "Chưa được xác thực (401). API tích hợp bên ngoài bắt buộc phải có API_TOKEN hợp lệ.",
    AUTH_NOT_CONFIGURED:
      "Server chưa cấu hình API_TOKEN. Vui lòng thiết lập API_TOKEN trong file .env.",
    WEB_COOLDOWN:
      "Giao diện Web giới hạn tối đa 1 yêu cầu mỗi 15 giây để chống spam. Vui lòng chờ giây lát.",
    WEB_ORIGIN_ONLY:
      "Endpoint này chỉ dành riêng cho giao diện Web. Hãy gọi /api/totp/* kèm API_TOKEN.",
    INVALID_SECRET:
      "Khóa Base32 không hợp lệ hoặc link otpauth:// bị sai định dạng.",
    INVALID_OPTION:
      "Tham số TOTP không hợp lệ (digits, period, algorithm hoặc window).",
    MISSING_TOKEN: "Vui lòng nhập mã OTP cần kiểm tra.",
    RATE_LIMITED: "Gửi quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.",
  },
};
