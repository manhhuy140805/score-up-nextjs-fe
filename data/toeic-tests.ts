import { ToeicTest } from "@/types";
import { suffixRulesTest } from "./suffix-rules";
import { passiveVoiceTest } from "./passive-voice";
import { specialPosTest } from "./special-pos";
import { wordformFullTest } from "./wordform-full";

// ==========================================
// 1. CHUYÊN ĐỀ 01: WORD FORM CƠ BẢN (PART 5)
// ==========================================
export const wordformBasicTest: ToeicTest = {
  id: "toeic-grammar-wordform-basic",
  title: "Chuyên Đề 01: Word Form Cơ Bản (Part 5)",
  description: "10 câu trắc nghiệm trọng tâm nhận diện vị trí Danh từ, Động từ, Tính từ, Trạng từ trong câu hỏi TOEIC Part 5.",
  timeLimit: 15,
  lesson: "Word Form",
  subtopic: "Nhận diện vị trí từ loại trong câu",
  category: "Word Form",
  categoryType: "word-form",
  lessonType: "word-form",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Cơ bản",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "The director was extremely pleased with the sales team's outstanding _______ this quarter.",
      options: [
        "A. perform",
        "B. performance",
        "C. performed",
        "D. performing"
      ],
      answer: 1,
      explanation: "Vị trí sau tính từ 'outstanding' (nổi bật) và sở hữu cách 'sales team's' cần một Danh từ (Noun). 'performance' (sự thể hiện, thành tích) là danh từ chính xác. Dịch: Giám đốc cực kỳ hài lòng với thành tích xuất sắc của đội ngũ kinh doanh trong quý này.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "Employees are required to inspect all outgoing shipments _______ before dispatching.",
      options: [
        "A. care",
        "B. careful",
        "C. carefully",
        "D. carelessness"
      ],
      answer: 2,
      explanation: "Vị trí sau ngoại động từ 'inspect' và tân ngữ 'all outgoing shipments' cần một Trạng từ (Adverb) để bổ nghĩa cho động từ 'inspect'. 'carefully' (một cách cẩn thận) là trạng từ. Dịch: Nhân viên được yêu cầu kiểm tra tất cả các chuyến hàng gửi đi một cách cẩn thận trước khi xuất kho.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "Ms. Tanaka provided a _______ explanation of the new health insurance policy.",
      options: [
        "A. clear",
        "B. clearly",
        "C. clarity",
        "D. clearness"
      ],
      answer: 0,
      explanation: "Vị trí giữa mạo từ 'a' và danh từ 'explanation' cần một Tính từ (Adjective) để bổ nghĩa cho danh từ. 'clear' (rõ ràng, mạch lạc) là tính từ. Dịch: Cô Tanaka đã đưa ra lời giải thích rõ ràng về chính sách bảo hiểm y tế mới.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "The newly renovated auditorium can _______ seat up to five hundred guests.",
      options: [
        "A. comfortable",
        "B. comfortably",
        "C. comfort",
        "D. comforting"
      ],
      answer: 1,
      explanation: "Vị trí giữa trợ động từ khiếm khuyết 'can' và động từ chính 'seat' cần một Trạng từ (Adverb) để bổ nghĩa cho hành động. 'comfortably' (một cách thoải mái) là trạng từ. Dịch: Khán phòng mới được tân trang có thể sắp xếp chỗ ngồi thoải mái cho tới năm trăm khách.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "Our customer service hotline has achieved high levels of customer _______.",
      options: [
        "A. satisfy",
        "B. satisfactory",
        "C. satisfied",
        "D. satisfaction"
      ],
      answer: 3,
      explanation: "Cụm danh từ ghép 'customer satisfaction' (sự hài lòng của khách hàng). Vị trí sau danh từ 'customer' làm bổ ngữ cần một danh từ để tạo thành cụm từ cố định trong TOEIC. Dịch: Đường dây nóng chăm sóc khách hàng của chúng tôi đã đạt mức độ hài lòng khách hàng rất cao.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "The supervisor asked whether the budget report was _______ accurate.",
      options: [
        "A. finance",
        "B. financial",
        "C. financially",
        "D. financier"
      ],
      answer: 2,
      explanation: "Vị trí trước tính từ 'accurate' (chính xác) cần một Trạng từ (Adverb) để bổ nghĩa cho tính từ đó. 'financially' (về mặt tài chính) là trạng từ. Dịch: Người giám sát đã hỏi liệu báo cáo ngân sách có chính xác về mặt tài chính hay không.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "The rapid _______ of mobile banking has transformed consumer payment behavior.",
      options: [
        "A. expand",
        "B. expansive",
        "C. expansion",
        "D. expansively"
      ],
      answer: 2,
      explanation: "Vị trí sau tính từ 'rapid' (nhanh chóng) và làm chủ ngữ cho động từ 'has transformed' cần một Danh từ (Noun). 'expansion' (sự mở rộng) là danh từ. Dịch: Sự mở rộng nhanh chóng của ngân hàng di động đã thay đổi hành vi thanh toán của người tiêu dùng.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "Candidates must demonstrate the _______ to solve complex technical problems independently.",
      options: [
        "A. able",
        "B. ability",
        "C. ably",
        "D. enable"
      ],
      answer: 1,
      explanation: "Cấu trúc 'the ability to V' (khả năng làm gì). Vị trí sau mạo từ 'the' cần một Danh từ. 'ability' là danh từ chính xác. Dịch: Các ứng viên phải chứng minh được khả năng giải quyết độc lập các bài toán kỹ thuật phức tạp.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "All confidential files must be stored _______ in the encrypted server vault.",
      options: [
        "A. secure",
        "B. securely",
        "C. security",
        "D. secured"
      ],
      answer: 1,
      explanation: "Động từ bị động 'must be stored' cần một Trạng từ (Adverb) để bổ nghĩa cho cách thức lưu trữ. 'securely' (một cách an toàn/bảo mật) là trạng từ. Dịch: Tất cả các tài liệu mật phải được lưu trữ một cách an toàn trong két máy chủ đã được mã hóa.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Word Form Cơ Bản",
      question: "The marketing team launched an _______ promotional campaign across Southeast Asia.",
      options: [
        "A. impress",
        "B. impression",
        "C. impressive",
        "D. impressively"
      ],
      answer: 2,
      explanation: "Vị trí đứng trước cụm danh từ 'promotional campaign' cần một Tính từ (Adjective) để bổ nghĩa. 'impressive' (ấn tượng) là tính từ. Dịch: Đội ngũ tiếp thị đã tung ra một chiến dịch quảng bá đầy ấn tượng trên khắp khu vực Đông Nam Á.",
      transcript: null
    }
  ]
};

// ==========================================
// 4. CHUYÊN ĐỀ 04: THÌ CỦA ĐỘNG TỪ (VERB TENSES)
// ==========================================
export const verbTensesTest: ToeicTest = {
  id: "toeic-grammar-verb-tenses",
  title: "Chuyên Đề 04: Thì Của Động Từ (Verb Tenses Part 5)",
  description: "10 câu hỏi then chốt về các thì động từ hay thi trong TOEIC: Hiện tại đơn, Quá khứ đơn, Hiện tại hoàn thành, Tương lai, Tiếp diễn và Phối hợp thì.",
  timeLimit: 15,
  lesson: "Thì động từ",
  subtopic: "Phối hợp thì & Dấu hiệu nhận biết",
  category: "Thì động từ",
  categoryType: "verb-tenses",
  lessonType: "verb-tenses",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Cơ bản - Trung cấp",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "Dr. Evans _______ three research papers on artificial intelligence since joining the faculty in 2021.",
      options: [
        "A. published",
        "B. has published",
        "C. is publishing",
        "D. will publish"
      ],
      answer: 1,
      explanation: "Dấu hiệu 'since joining the faculty in 2021' (kể từ khi gia nhập khoa vào năm 2021) là dấu hiệu kinh điển của thì Hiện tại hoàn thành (has/have + V3/ed). Chủ ngữ số ít 'Dr. Evans' đi với 'has published'. Dịch: Tiến sĩ Evans đã xuất bản ba bài báo nghiên cứu về trí tuệ nhân tạo kể từ khi gia nhập khoa vào năm 2021.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "The accounting firm _______ all annual tax returns before the official April deadline last year.",
      options: [
        "A. finalized",
        "B. finalizes",
        "C. will finalize",
        "D. has finalized"
      ],
      answer: 0,
      explanation: "Dấu hiệu 'last year' (năm ngoái) chỉ hành động đã xảy ra và chấm dứt hoàn toàn trong quá khứ -> Dùng Quá khứ đơn (V2/ed): 'finalized'. Dịch: Công ty kế toán đã hoàn thiện tất cả các tờ khai thuế hàng năm trước thời hạn chính thức tháng Tư năm ngoái.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "By the time the new headquarters opens next spring, construction crews _______ on the project for two full years.",
      options: [
        "A. will have worked",
        "B. are working",
        "C. have worked",
        "D. worked"
      ],
      answer: 0,
      explanation: "Cấu trúc phối hợp thì: 'By the time + S + Hiện tại đơn (opens), S + Tương lai hoàn thành (will have + V3/ed)'. Dịch: Vào thời điểm trụ sở mới mở cửa vào mùa xuân tới, các đội thi công sẽ đã làm việc trong dự án này tròn hai năm.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "The IT support department routinely _______ network maintenance between 2:00 AM and 4:00 AM on Sundays.",
      options: [
        "A. conducts",
        "B. conducted",
        "C. is conducting",
        "D. will conduct"
      ],
      answer: 0,
      explanation: "Dấu hiệu trạng từ tần suất 'routinely' (thường lệ, định kỳ) và 'on Sundays' chỉ một thói quen hoặc lịch trình cố định -> Dùng thì Hiện tại đơn. Chủ ngữ 'department' số ít đi với 'conducts'. Dịch: Bộ phận hỗ trợ IT thường lệ tiến hành bảo trì mạng trong khoảng từ 2 giờ đến 4 giờ sáng vào các ngày Chủ nhật.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "Mr. Henderson _______ with regional suppliers in Singapore when the contract announcement arrived.",
      options: [
        "A. meets",
        "B. was meeting",
        "C. will meet",
        "D. has met"
      ],
      answer: 1,
      explanation: "Cấu trúc hành động đang xảy ra thì có hành động khác xen vào trong quá khứ: 'S + was/were + V-ing when S + V2/ed (arrived)'. Dịch: Ông Henderson đang gặp gỡ các nhà cung cấp khu vực tại Singapore thì thông báo hợp đồng được gửi tới.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "The pharmaceutical firm _______ its new medication as soon as government regulators grant approval.",
      options: [
        "A. distributes",
        "B. distributed",
        "C. will distribute",
        "D. had distributed"
      ],
      answer: 2,
      explanation: "Mệnh đề trạng ngữ chỉ thời gian với 'as soon as': 'Mệnh đề chính (Tương lai đơn: will + V) + as soon as + Mệnh đề thời gian (Hiện tại đơn: regulators grant approval)'. Không dùng thì tương lai trong mệnh đề sau as soon as. Dịch: Công ty dược phẩm sẽ phân phối loại thuốc mới ngay khi các cơ quan quản lý của chính phủ cấp phép phê duyệt.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "Over the past five years, renewable energy investments _______ at an unprecedented rate.",
      options: [
        "A. expand",
        "B. have expanded",
        "C. were expanding",
        "D. will expand"
      ],
      answer: 1,
      explanation: "Dấu hiệu 'Over the past/last + khoảng thời gian' (Trong suốt 5 năm qua) là dấu hiệu kinh điển của thì Hiện tại hoàn thành (have/has + V3/ed). Chủ ngữ số nhiều 'investments' đi với 'have expanded'. Dịch: Trong suốt năm năm qua, các khoản đầu tư vào năng lượng tái tạo đã mở rộng với tốc độ chưa từng có.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "Before the merger was announced yesterday, executives _______ multiple nondisclosure agreements.",
      options: [
        "A. had signed",
        "B. have signed",
        "C. sign",
        "D. will sign"
      ],
      answer: 0,
      explanation: "Cấu trúc 'Before + Quá khứ đơn (was announced), Mệnh đề chính (Quá khứ hoàn thành: had + V3/ed)'. Hành động ký thỏa thuận xảy ra trước sự kiện sáp nhập được công bố ngày hôm qua. Dịch: Trước khi vụ sáp nhập được công bố hôm qua, các giám đốc điều hành đã ký nhiều thỏa thuận không tiết lộ thông tin.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "At present, the research and development division _______ alternative eco-friendly packaging materials.",
      options: [
        "A. tests",
        "B. is testing",
        "C. tested",
        "D. will test"
      ],
      answer: 1,
      explanation: "Dấu hiệu 'At present' (Hiện tại, ngay lúc này) chỉ hành động đang diễn ra tại thời điểm nói -> Dùng thì Hiện tại tiếp diễn (is/are + V-ing). 'is testing' là đáp án đúng. Dịch: Hiện tại, bộ phận nghiên cứu và phát triển đang thử nghiệm các vật liệu đóng gói thân thiện với môi trường thay thế.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Thì Của Động Từ",
      question: "The board members _______ the newly revised corporate bylaws during their meeting next Thursday.",
      options: [
        "A. review",
        "B. will review",
        "C. reviewed",
        "D. have reviewed"
      ],
      answer: 1,
      explanation: "Dấu hiệu thời gian trong tương lai 'next Thursday' (thứ Năm tới) -> Dùng thì Tương lai đơn (will + V): 'will review'. Dịch: Các thành viên hội đồng quản trị sẽ xem xét các quy chế công ty mới được sửa đổi trong cuộc họp của họ vào thứ Năm tới.",
      transcript: null
    }
  ]
};

// ==========================================
// 5. CHUYÊN ĐỀ 05: GIỚI TỪ (PREPOSITIONS)
// ==========================================
export const prepositionsTest: ToeicTest = {
  id: "toeic-grammar-prepositions",
  title: "Chuyên Đề 05: Giới Từ Trọng Tâm TOEIC (Prepositions Part 5)",
  description: "10 câu trắc nghiệm các giới từ chỉ thời gian, nơi chốn, cụm giới từ cố định thường gặp nhất trong đề thi TOEIC: prior to, throughout, within, despite...",
  timeLimit: 15,
  lesson: "Giới từ",
  subtopic: "Giới từ thời gian, nơi chốn & Cụm giới từ",
  category: "Giới từ",
  categoryType: "prepositions",
  lessonType: "prepositions",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Trung cấp",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "All conference participants must register online _______ attending any of the workshops.",
      options: [
        "A. prior to",
        "B. during",
        "C. according to",
        "D. apart from"
      ],
      answer: 0,
      explanation: "'prior to + V-ing/Noun' mang nghĩa 'trước khi'. Cụm 'prior to attending' (trước khi tham dự). Dịch: Tất cả những người tham gia hội nghị phải đăng ký trực tuyến trước khi tham dự bất kỳ buổi hội thảo nào.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "The company maintained robust profitability _______ the challenging economic downturn.",
      options: [
        "A. although",
        "B. despite",
        "C. even though",
        "D. because"
      ],
      answer: 1,
      explanation: "Phía sau là cụm danh từ 'the challenging economic downturn' nên phải dùng Giới từ chỉ sự nhượng bộ 'despite' (+ Noun/V-ing: mặc dù). 'although' và 'even though' là liên từ cần đi với một mệnh đề (S + V). Dịch: Công ty vẫn duy trì khả năng sinh lời vững chắc bất chấp đợt suy thoái kinh tế đầy thách thức.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "Customer service inquiries are usually answered _______ twenty-four business hours.",
      options: [
        "A. within",
        "B. between",
        "C. along",
        "D. toward"
      ],
      answer: 0,
      explanation: "'within + khoảng thời gian' mang nghĩa 'trong vòng / trong thời hạn bao lâu'. 'within twenty-four business hours' (trong vòng 24 giờ làm việc). Dịch: Các thắc mắc dịch vụ khách hàng thường được giải đáp trong vòng hai mươi tư giờ làm việc.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "The software company has branch offices located _______ Europe and East Asia.",
      options: [
        "A. throughout",
        "B. among",
        "C. through",
        "D. against"
      ],
      answer: 0,
      explanation: "'throughout + địa điểm' mang nghĩa 'trên khắp, khắp mọi nơi ở...'. 'throughout Europe and East Asia' (khắp châu Âu và Đông Á). Dịch: Công ty phần mềm có các văn phòng chi nhánh đặt tại khắp châu Âu và Đông Á.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "_______ the CEO's retirement announcement, the company has begun a nationwide search for a successor.",
      options: [
        "A. Following",
        "B. Since",
        "C. Regarding",
        "D. Except"
      ],
      answer: 0,
      explanation: "'Following + Noun' là giới từ mang nghĩa 'sau khi, tiếp sau...'. 'Following the CEO's retirement announcement' (Tiếp sau thông báo nghỉ hưu của CEO). Dịch: Tiếp sau thông báo nghỉ hưu của Tổng giám đốc, công ty đã bắt đầu cuộc tìm kiếm người kế nhiệm trên toàn quốc.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "Free shuttle bus transportation is provided _______ the airport and the downtown convention center.",
      options: [
        "A. between",
        "B. among",
        "C. through",
        "D. during"
      ],
      answer: 0,
      explanation: "Cấu trúc 'between A and B' (ở giữa hai đối tượng A và B). 'among' dùng cho từ ba đối tượng trở lên. Dịch: Xe buýt đưa đón miễn phí được cung cấp giữa sân bay và trung tâm hội nghị khu trung tâm thành phố.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "Please keep all original receipts _______ the duration of your business trip for reimbursement purposes.",
      options: [
        "A. for",
        "B. at",
        "C. by",
        "D. off"
      ],
      answer: 0,
      explanation: "Cụm 'for the duration of...' (trong suốt khoảng thời gian...). Dịch: Vui lòng giữ lại tất cả hóa đơn gốc trong suốt thời gian chuyến công tác của bạn để phục vụ mục đích thanh toán hoàn trả chi phí.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "_______ the terms of the lease agreement, tenants must give 60 days' notice before vacating the property.",
      options: [
        "A. In accordance with",
        "B. In spite of",
        "C. On behalf of",
        "D. In charge of"
      ],
      answer: 0,
      explanation: "'In accordance with' mang nghĩa 'phù hợp với, chiểu theo, tuân theo (điều khoản, quy định)'. 'In accordance with the terms...' (Theo các điều khoản của hợp đồng thuê...). Dịch: Theo các điều khoản của hợp đồng thuê, người thuê phải thông báo trước 60 ngày trước khi trả phòng.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "The marketing director spoke _______ the entire executive committee at the annual press briefing.",
      options: [
        "A. on behalf of",
        "B. in place of",
        "C. in case of",
        "D. with regard to"
      ],
      answer: 0,
      explanation: "'on behalf of' mang nghĩa 'thay mặt cho, đại diện cho ai đó'. Dịch: Giám đốc tiếp thị đã phát biểu thay mặt cho toàn thể ban điều hành tại buổi họp báo thường niên.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Giới Từ Trọng Tâm",
      question: "Payment must be received in full _______ the fifteenth day of the following calendar month.",
      options: [
        "A. by",
        "B. until",
        "C. on",
        "D. during"
      ],
      answer: 0,
      explanation: "'by + mốc thời gian' mang nghĩa 'trước hoặc muộn nhất vào thời điểm đó' (nhấn mạnh thời hạn hoàn thành hành động). Phân biệt với 'until' (chỉ hành động kéo dài liên tục tới lúc đó). Dịch: Khoản thanh toán phải được nhận đầy đủ trước hoặc muộn nhất vào ngày 15 của tháng dương lịch tiếp theo.",
      transcript: null
    }
  ]
};

// ==========================================
// 6. CHUYÊN ĐỀ 06: LIÊN TỪ & TỪ NỐI (CONJUNCTIONS)
// ==========================================
export const conjunctionsTest: ToeicTest = {
  id: "toeic-grammar-conjunctions",
  title: "Chuyên Đề 06: Liên Từ & Trạng Từ Liên Kết (Conjunctions Part 5)",
  description: "10 câu hỏi phân biệt liên từ phụ thuộc (although, because, unless), liên từ đẳng lập (and, but, so), và trạng từ liên kết (however, furthermore, therefore).",
  timeLimit: 15,
  lesson: "Liên từ",
  subtopic: "Liên từ phụ thuộc & Trạng từ liên kết",
  category: "Liên từ",
  categoryType: "conjunctions",
  lessonType: "conjunctions",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Trung cấp - Hay bẫy",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "_______ the shipment was delayed by severe weather, the supplier informed the client immediately.",
      options: [
        "A. Because",
        "B. Because of",
        "C. Due to",
        "D. Owing to"
      ],
      answer: 0,
      explanation: "Phía sau chỗ trống là một mệnh đề hoàn chỉnh có chủ ngữ và động từ: 'the shipment was delayed'. Vì vậy cần liên từ 'Because' (+ S + V). 'Because of', 'Due to', 'Owing to' là các cụm giới từ chỉ đi với Noun/V-ing. Dịch: Bởi vì chuyến hàng bị chậm trễ do thời tiết xấu, nhà cung cấp đã thông báo cho khách hàng ngay lập tức.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "The prototype showed promising lab test results; _______, additional real-world field trials are necessary.",
      options: [
        "A. however",
        "B. although",
        "C. whereas",
        "D. despite"
      ],
      answer: 0,
      explanation: "Đứng sau dấu chấm phẩy (;) và trước dấu phẩy (,) nối hai mệnh đề độc lập là trạng từ liên kết (Conjunctive Adverb): 'however' (tuy nhiên). 'although' và 'whereas' là liên từ phụ thuộc không đứng sau chấm phẩy tách biệt như vậy. Dịch: Mẫu thử nghiệm đã cho thấy kết quả thử nghiệm trong phòng lab đầy hứa hẹn; tuy nhiên, các thử nghiệm thực tế bổ sung vẫn là cần thiết.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "The outdoor company picnic will take place as scheduled _______ it rains heavily.",
      options: [
        "A. unless",
        "B. without",
        "C. except",
        "D. despite"
      ],
      answer: 0,
      explanation: "'unless' = if not (trừ phi / nếu không). Phía sau là mệnh đề 'it rains heavily' (trời mưa to). 'without', 'except', 'despite' là giới từ không đi với mệnh đề S + V. Dịch: Buổi dã ngoại ngoài trời của công ty sẽ diễn ra đúng lịch trừ phi trời mưa to.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "Employees may work remotely on Fridays, _______ they obtain prior approval from their department head.",
      options: [
        "A. provided that",
        "B. in order that",
        "C. as though",
        "D. even if"
      ],
      answer: 0,
      explanation: "'provided that' / 'providing that' mang nghĩa 'với điều kiện là, miễn là' (= as long as / if). Dịch: Nhân viên có thể làm việc từ xa vào các ngày thứ Sáu, với điều kiện là họ nhận được sự chấp thuận trước từ trưởng bộ phận.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "The manufacturing facility upgraded its machinery _______ reduce operational downtime and power consumption.",
      options: [
        "A. in order to",
        "B. so that",
        "C. as a result",
        "D. because"
      ],
      answer: 0,
      explanation: "Phía sau là động từ nguyên mẫu 'reduce' -> dùng cụm chỉ mục đích 'in order to + V_bare' (để làm gì). 'so that' phải đi kèm với một mệnh đề (S + modal verb + V). Dịch: Cơ sở sản xuất đã nâng cấp máy móc nhằm giảm thời gian ngừng hoạt động và mức tiêu thụ điện năng.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "_______ the design team worked through the weekend, the project was delivered ahead of schedule.",
      options: [
        "A. Since",
        "B. In spite of",
        "C. Whether",
        "D. During"
      ],
      answer: 0,
      explanation: "'Since' = Because/As (Bởi vì). Phía sau là mệnh đề 'the design team worked through the weekend'. 'In spite of' và 'During' là giới từ. Dịch: Vì đội ngũ thiết kế đã làm việc suốt dịp cuối tuần, dự án đã được bàn giao trước tiến độ.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "The software update improves security protocols _______ enhancing system speed.",
      options: [
        "A. as well as",
        "B. also",
        "C. both",
        "D. furthermore"
      ],
      answer: 0,
      explanation: "'as well as + V-ing/Noun' mang nghĩa 'cũng như / và còn'. 'both' phải đi cặp với 'and'. 'furthermore' là trạng từ chuyển ý. Dịch: Bản cập nhật phần mềm vừa cải thiện các giao thức bảo mật cũng như nâng cao tốc độ hệ thống.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "The legal department must review the terms _______ either party signs the binding contract.",
      options: [
        "A. before",
        "B. prior",
        "C. ahead",
        "D. previous"
      ],
      answer: 0,
      explanation: "'before' đóng vai trò là liên từ chỉ thời gian đứng trước một mệnh đề 'either party signs...'. 'prior' phải có 'to' (prior to + Noun/V-ing) chứ không làm liên từ nối mệnh đề trực tiếp. Dịch: Phòng pháp chế phải rà soát các điều khoản trước khi một trong hai bên ký hợp đồng ràng buộc.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "Neither the marketing manager _______ the sales director was present at the morning status briefing.",
      options: [
        "A. nor",
        "B. or",
        "C. and",
        "D. but"
      ],
      answer: 0,
      explanation: "Liên từ tương quan: 'neither... nor...' (không... mà cũng không...). Phân biệt với 'either... or...' (hoặc... hoặc...). Dịch: Cả giám đốc tiếp thị lẫn giám đốc bán hàng đều không có mặt tại buổi họp giao ban tiến độ buổi sáng.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Liên Từ & Từ Nối",
      question: "Please confirm _______ you will attend the awards banquet in person or via the live stream.",
      options: [
        "A. whether",
        "B. that",
        "C. unless",
        "D. what"
      ],
      answer: 0,
      explanation: "Cấu trúc tương quan 'whether... or...' (liệu... hay là...). Dịch: Vui lòng xác nhận liệu bạn sẽ tham dự tiệc trao giải trực tiếp hay thông qua buổi phát trực tiếp.",
      transcript: null
    }
  ]
};

// ==========================================
// 7. CHUYÊN ĐỀ 07: MỆNH ĐỀ QUAN HỆ (RELATIVE CLAUSES)
// ==========================================
export const relativeClausesTest: ToeicTest = {
  id: "toeic-grammar-relative-clauses",
  title: "Chuyên Đề 07: Mệnh Đề Quan Hệ (Relative Clauses Part 5)",
  description: "10 câu trắc nghiệm đại từ và trạng từ quan hệ trong TOEIC: who, whom, whose, which, that, where, when, why kèm các bẫy dấu phẩy và giới từ.",
  timeLimit: 15,
  lesson: "Mệnh đề quan hệ",
  subtopic: "Đại từ & Trạng từ quan hệ",
  category: "Mệnh đề quan hệ",
  categoryType: "relative-clauses",
  lessonType: "relative-clauses",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Trung cấp",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The architectural consultant _______ designed the community center will receive a prestigious award.",
      options: [
        "A. who",
        "B. which",
        "C. whom",
        "D. whose"
      ],
      answer: 0,
      explanation: "Tiền từ 'The architectural consultant' là danh từ chỉ người, làm chủ ngữ cho động từ 'designed' phía sau -> Đại từ quan hệ chỉ người làm chủ ngữ là 'who'. Dịch: Chuyên gia tư vấn kiến trúc người đã thiết kế trung tâm cộng đồng sẽ nhận được một giải thưởng danh giá.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "Any applicant _______ resume meets the minimum criteria will be contacted for an initial screening call.",
      options: [
        "A. whose",
        "B. who",
        "C. that",
        "D. whom"
      ],
      answer: 0,
      explanation: "Chỗ trống đứng giữa danh từ chỉ người 'Any applicant' và danh từ thuộc quyền sở hữu 'resume' (hồ sơ của ứng viên) -> Dùng đại từ quan hệ sở hữu 'whose + Noun'. Dịch: Bất kỳ ứng viên nào có hồ sơ lý lịch đáp ứng các tiêu chuẩn tối thiểu sẽ được liên hệ cho cuộc gọi sàng lọc ban đầu.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The newly adopted project management software, _______ was developed internally, has streamlined our workflow.",
      options: [
        "A. which",
        "B. that",
        "C. who",
        "D. where"
      ],
      answer: 0,
      explanation: "Mệnh đề quan hệ không xác định (có dấu phẩy bao quanh) thay thế cho vật 'software' -> Bắt buộc dùng 'which', tuyệt đối không được dùng 'that' sau dấu phẩy. Dịch: Phần mềm quản lý dự án mới được áp dụng, thứ mà được phát triển nội bộ, đã tối ưu hóa quy trình làm việc của chúng tôi.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The international trade conference provides an ideal venue _______ industry professionals can network.",
      options: [
        "A. where",
        "B. which",
        "C. whose",
        "D. whom"
      ],
      answer: 0,
      explanation: "Tiền từ 'an ideal venue' chỉ nơi chốn/địa điểm, phía sau là mệnh đề đầy đủ (S + V) 'industry professionals can network' -> Dùng trạng từ quan hệ nơi chốn 'where'. Dịch: Hội nghị thương mại quốc tế cung cấp một địa điểm lý tưởng nơi các chuyên gia trong ngành có thể kết nối giao lưu.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "Mr. Davies is the senior technician with _______ our team worked during the factory installation.",
      options: [
        "A. whom",
        "B. who",
        "C. that",
        "D. which"
      ],
      answer: 0,
      explanation: "Đứng sau giới từ 'with' chỉ người (the senior technician) thì bắt buộc phải dùng đại từ tân ngữ 'whom' ('with whom'). Không dùng 'who' hay 'that' ngay sau giới từ. Dịch: Ông Davies là kỹ thuật viên cao cấp người mà đội ngũ của chúng tôi đã cùng làm việc trong quá trình lắp đặt nhà máy.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The logistics company invested in twenty new electric delivery trucks, all of _______ were manufactured locally.",
      options: [
        "A. which",
        "B. whom",
        "C. that",
        "D. them"
      ],
      answer: 0,
      explanation: "Cấu trúc định lượng với giới từ: 'all of / none of / neither of + which (chỉ vật) hoặc whom (chỉ người)'. 'twenty new electric delivery trucks' là vật nên dùng 'all of which'. Không dùng 'that' hay 'them' để nối câu. Dịch: Công ty hậu cần đã đầu tư vào hai mươi chiếc xe tải giao hàng chạy điện mới, tất cả chúng đều được sản xuất trong nước.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The quarter _______ our financial profits peaked coincided with the global launch of our flagship product.",
      options: [
        "A. when",
        "B. which",
        "C. who",
        "D. where"
      ],
      answer: 0,
      explanation: "Tiền từ 'The quarter' chỉ thời gian (quý trong năm), phía sau là mệnh đề hoàn chỉnh 'our financial profits peaked' -> Dùng trạng từ quan hệ chỉ thời gian 'when'. Dịch: Quý mà lợi nhuận tài chính của chúng tôi đạt đỉnh đã trùng khớp với đợt ra mắt toàn cầu của sản phẩm chủ lực.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "Those _______ wish to participate in the mentoring program must submit their registration by Friday.",
      options: [
        "A. who",
        "B. whose",
        "C. which",
        "D. whom"
      ],
      answer: 0,
      explanation: "Cấu trúc phổ biến trong đề thi TOEIC: 'Those who + V (số nhiều)' mang nghĩa 'Những người mà...'. Dịch: Những ai muốn tham gia vào chương trình cố vấn phải nộp đơn đăng ký trước thứ Sáu.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The reason _______ consumer demand dropped abruptly remains under rigorous investigation by analysts.",
      options: [
        "A. why",
        "B. which",
        "C. how",
        "D. whose"
      ],
      answer: 0,
      explanation: "'The reason why + S + V' (lý do tại sao...). Dịch: Lý do tại sao nhu cầu của người tiêu dùng giảm đột ngột vẫn đang được các nhà phân tích điều tra kỹ lưỡng.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Mệnh Đề Quan Hệ",
      question: "The committee accepted the proposal _______ promised the most significant cost reductions.",
      options: [
        "A. that",
        "B. who",
        "C. whom",
        "D. whose"
      ],
      answer: 0,
      explanation: "Đại từ quan hệ 'that' (hoặc 'which') làm chủ ngữ thay thế cho danh từ chỉ vật 'the proposal' đứng trước. Dịch: Ủy ban đã chấp thuận bản đề xuất mà hứa hẹn mang lại mức giảm chi phí đáng kể nhất.",
      transcript: null
    }
  ]
};

// ==========================================
// 8. CHUYÊN ĐỀ 08: CÂU ĐIỀU KIỆN (CONDITIONALS)
// ==========================================
export const conditionalsTest: ToeicTest = {
  id: "toeic-grammar-conditionals",
  title: "Chuyên Đề 08: Câu Điều Kiện & Đảo Ngữ (Conditionals Part 5)",
  description: "10 câu hỏi câu điều kiện loại 1, 2, 3 và đặc biệt là dạng đảo ngữ (Should, Were, Had) thường xuyên xuất hiện ở các câu điểm 700+ TOEIC.",
  timeLimit: 15,
  lesson: "Câu điều kiện",
  subtopic: "Điều kiện loại 1, 2, 3 & Đảo ngữ",
  category: "Câu điều kiện",
  categoryType: "conditionals",
  lessonType: "conditionals",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Nâng cao (Target 700+)",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "_______ you require further assistance with your airline booking, please contact our help desk.",
      options: [
        "A. Should",
        "B. Were",
        "C. Had",
        "D. Would"
      ],
      answer: 0,
      explanation: "Đảo ngữ câu điều kiện loại 1: 'Should + S + V_bare, (mệnh đề mệnh lệnh/tương lai)'. Thay thế cho 'If you require...'. 'Should you require' là mẫu câu cực kỳ phổ biến trong email và đề thi TOEIC. Dịch: Nếu bạn cần thêm sự hỗ trợ về việc đặt vé máy bay, vui lòng liên hệ bàn trợ giúp của chúng tôi.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "If the current shipment _______ on schedule tomorrow, the production line will avoid costly delays.",
      options: [
        "A. arrives",
        "B. will arrive",
        "C. arrived",
        "D. had arrived"
      ],
      answer: 0,
      explanation: "Câu điều kiện loại 1 (có thể xảy ra ở hiện tại/tương lai): Mệnh đề If dùng thì Hiện tại đơn ('arrives'), mệnh đề chính dùng Tương lai đơn ('will avoid'). Dịch: Nếu chuyến hàng hiện tại đến đúng lịch vào ngày mai, dây chuyền sản xuất sẽ tránh được sự chậm trễ tốn kém.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "_______ we known about the scheduling conflict earlier, we would have rescheduled the meeting.",
      options: [
        "A. Had",
        "B. Have",
        "C. Should",
        "D. Were"
      ],
      answer: 0,
      explanation: "Đảo ngữ câu điều kiện loại 3 (trái với thực tế trong quá khứ): 'Had + S + V3/ed, S + would have + V3/ed'. Thay thế cho 'If we had known...'. Dịch: Giá như chúng tôi biết về sự xung đột lịch trình sớm hơn, chúng tôi đã xếp lại lịch cho cuộc họp.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "If Mr. Gomez _______ more fluent in Japanese, he would represent our firm at the Tokyo expo.",
      options: [
        "A. were",
        "B. is",
        "C. will be",
        "D. has been"
      ],
      answer: 0,
      explanation: "Câu điều kiện loại 2 (giả định trái ngược hiện tại): Mệnh đề If dùng quá khứ giả định 'were' cho mọi ngôi, mệnh đề chính 'would + V_bare'. Dịch: Nếu ông Gomez nói tiếng Nhật lưu loát hơn, ông ấy sẽ đại diện cho công ty chúng tôi tại hội chợ triển lãm Tokyo.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "_______ the company to expand its operations in Europe, it would need to recruit fifty multilingual engineers.",
      options: [
        "A. Were",
        "B. Had",
        "C. Should",
        "D. If"
      ],
      answer: 0,
      explanation: "Đảo ngữ câu điều kiện loại 2 với động từ thường: 'Were + S + to V_bare, S + would + V_bare'. 'Were the company to expand...' = 'If the company expanded...'. Dịch: Nếu công ty mở rộng hoạt động ở châu Âu, công ty sẽ cần tuyển dụng năm mươi kỹ sư đa ngôn ngữ.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "Unless the supplier _______ the components by Friday, we will cancel the purchase order.",
      options: [
        "A. delivers",
        "B. will deliver",
        "C. delivered",
        "D. had delivered"
      ],
      answer: 0,
      explanation: "'Unless' tương đương 'If not' trong câu điều kiện loại 1. Mệnh đề sau Unless chia thì Hiện tại đơn: 'supplier delivers'. Không dùng thì tương lai will sau unless. Dịch: Trừ phi nhà cung cấp giao các linh kiện trước thứ Sáu, chúng tôi sẽ hủy đơn đặt hàng.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "If the marketing budget had been approved last month, our campaign _______ launched already.",
      options: [
        "A. would have been",
        "B. will be",
        "C. is",
        "D. would be"
      ],
      answer: 0,
      explanation: "Câu điều kiện loại 3: 'If + S + had + V3/ed, S + would have been + V3/ed' (dạng bị động). Hành động đã không xảy ra trong quá khứ. Dịch: Nếu ngân sách tiếp thị đã được phê duyệt vào tháng trước, chiến dịch của chúng tôi đã được khởi động rồi.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "You can receive an additional corporate discount, provided that your order _______ 100 units.",
      options: [
        "A. exceeds",
        "B. will exceed",
        "C. exceeded",
        "D. exceeding"
      ],
      answer: 0,
      explanation: "'provided that' đóng vai trò như liên từ điều kiện loại 1: Mệnh đề sau provided that chia thì Hiện tại đơn: 'order exceeds'. Dịch: Bạn có thể nhận thêm khoản chiết khấu doanh nghiệp, với điều kiện đơn hàng của bạn vượt quá 100 đơn vị.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "_______ the emergency generator fail, backup batteries will immediately supply power to the server room.",
      options: [
        "A. Should",
        "B. Had",
        "C. Were",
        "D. Could"
      ],
      answer: 0,
      explanation: "Đảo ngữ điều kiện loại 1: 'Should + S (the emergency generator) + V_bare (fail)'. Dịch: Nếu máy phát điện khẩn cấp gặp sự cố, pin dự phòng sẽ ngay lập tức cung cấp năng lượng cho phòng máy chủ.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Câu Điều Kiện",
      question: "Without your invaluable mentoring, I _______ able to achieve my annual sales targets.",
      options: [
        "A. would not have been",
        "B. will not be",
        "C. am not",
        "D. had not been"
      ],
      answer: 0,
      explanation: "Cấu trúc 'Without + Noun' tương đương điều kiện loại 3 'If it had not been for...': vế chính chia 'would not have been able to V'. Dịch: Nếu không có sự hướng dẫn vô giá của bạn, tôi đã không thể hoàn thành các chỉ tiêu doanh số hàng năm của mình.",
      transcript: null
    }
  ]
};

// ==========================================
// 9. CHUYÊN ĐỀ 09: RÚT GỌN MỆNH ĐỀ (REDUCED CLAUSES)
// ==========================================
export const reducedClausesTest: ToeicTest = {
  id: "toeic-grammar-reduced-clauses",
  title: "Chuyên Đề 09: Rút Gọn Mệnh Đề & Phân Từ (Reduced Clauses Part 5)",
  description: "10 câu hỏi phân từ hiện tại (V-ing), quá khứ phân từ (V-ed/V3) và kỹ thuật rút gọn mệnh đề quan hệ, mệnh đề trạng ngữ cùng chủ ngữ trong TOEIC.",
  timeLimit: 15,
  lesson: "Rút gọn mệnh đề",
  subtopic: "Rút gọn chủ động V-ing & Bị động V-ed",
  category: "Rút gọn mệnh đề",
  categoryType: "reduced-clauses",
  lessonType: "reduced-clauses",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Nâng cao",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "_______ the final inspection report, the project manager submitted the invoice to the client.",
      options: [
        "A. Having completed",
        "B. Completed",
        "C. Complete",
        "D. Was completing"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề trạng ngữ cùng chủ ngữ dạng chủ động hoàn thành (Perfect Participle): 'Having + V3/ed' nhấn mạnh hành động hoàn thành báo cáo đã xong trước khi nộp hóa đơn. Chủ ngữ chính 'the project manager' là người thực hiện hành động 'complete'. Dịch: Sau khi đã hoàn tất báo cáo nghiệm thu cuối cùng, giám đốc dự án đã gửi hóa đơn cho khách hàng.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "All passengers _______ to board flight AF340 must proceed immediately to Gate 12.",
      options: [
        "A. wishing",
        "B. wished",
        "C. wish",
        "D. were wishing"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề quan hệ dạng chủ động: 'All passengers who wish to board...' rút gọn thành 'All passengers wishing to board...'. Dịch: Tất cả các hành khách mong muốn lên chuyến bay AF340 phải di chuyển ngay lập tức tới Cửa số 12.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "Items _______ during the seasonal clearance sale cannot be returned or exchanged.",
      options: [
        "A. purchased",
        "B. purchasing",
        "C. purchase",
        "D. to purchase"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề quan hệ dạng bị động: 'Items which were purchased...' rút gọn thành 'Items purchased...'. Hàng hóa được mua (mang nghĩa bị động). Dịch: Các mặt hàng được mua trong đợt giảm giá xả hàng theo mùa không thể đổi hoặc trả lại.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "When _______ the software installation, make sure all background applications are closed.",
      options: [
        "A. performing",
        "B. performed",
        "C. performance",
        "D. perform"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề trạng ngữ chỉ thời gian với 'When/While': 'When (you are) performing...'. Người dùng chủ động thực hiện việc cài đặt nên dùng V-ing. Dịch: Khi thực hiện cài đặt phần mềm, hãy đảm bảo rằng tất cả các ứng dụng chạy ngầm đã được đóng.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "_______ in downtown Seoul, the hotel offers convenient access to major shopping districts.",
      options: [
        "A. Located",
        "B. Locating",
        "C. Location",
        "D. Locate"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề chỉ lý do/nơi chốn dạng bị động: '(Because it is) located in downtown Seoul, the hotel...'. Khách sạn được định vị/tọa lạc tại trung tâm thành phố -> dùng Quá khứ phân từ 'Located'. Dịch: Tọa lạc tại trung tâm Seoul, khách sạn mang lại sự tiếp cận thuận tiện đến các khu mua sắm lớn.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "Anyone _______ questions regarding the retirement pension plan should contact the HR coordinator.",
      options: [
        "A. having",
        "B. had",
        "C. have",
        "D. is having"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề quan hệ chủ động: 'Anyone who has questions...' rút gọn thành 'Anyone having questions...'. Dịch: Bất kỳ ai có thắc mắc liên quan đến kế hoạch lương hưu nên liên hệ với điều phối viên nhân sự.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "Unless _______ indicated otherwise, all staff meetings are held in Conference Room B.",
      options: [
        "A. clearly",
        "B. clear",
        "C. clarity",
        "D. clearness"
      ],
      answer: 0,
      explanation: "Cụm rút gọn bị động cố định: 'Unless clearly indicated otherwise' (Trừ phi được chỉ dẫn rõ ràng khác đi). Vị trí trước quá khứ phân từ 'indicated' cần một Trạng từ (Adverb) để bổ nghĩa: 'clearly'. Dịch: Trừ phi có chỉ dẫn rõ ràng khác đi, tất cả các cuộc họp nhân viên đều được tổ chức tại Phòng hội nghị B.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "The keynote speaker arrived late _______ traffic congestion on the central expressway.",
      options: [
        "A. because of",
        "B. because",
        "C. although",
        "D. as"
      ],
      answer: 0,
      explanation: "Phía sau là cụm danh từ 'traffic congestion on the central expressway' -> Dùng cụm giới từ chỉ nguyên nhân 'because of' (+ Noun phrase). Dịch: Diễn giả chính đã đến muộn vì tình trạng tắc nghẽn giao thông trên đường cao tốc trung tâm.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "_______ by the board of directors, the new environmental sustainability policy takes effect on July 1.",
      options: [
        "A. Approved",
        "B. Approving",
        "C. Approval",
        "D. Approve"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề bị động có 'by the board of directors': '(Having been) approved by the board of directors, the new policy...'. Bản chính sách được phê duyệt nên dùng V3/ed 'Approved'. Dịch: Được phê duyệt bởi hội đồng quản trị, chính sách bền vững môi trường mới sẽ có hiệu lực từ ngày 1 tháng Bảy.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Rút Gọn Mệnh Đề",
      question: "The research team published a report _______ the potential economic benefits of green energy technologies.",
      options: [
        "A. detailing",
        "B. detailed",
        "C. detail",
        "D. details"
      ],
      answer: 0,
      explanation: "Rút gọn mệnh đề quan hệ chủ động: 'a report which details the potential economic benefits...' rút gọn thành 'a report detailing...'. Bản báo cáo trình bày chi tiết các lợi ích. Dịch: Nhóm nghiên cứu đã xuất bản một báo cáo trình bày chi tiết những lợi ích kinh tế tiềm năng của các công nghệ năng lượng xanh.",
      transcript: null
    }
  ]
};

// ==========================================
// 10. CHUYÊN ĐỀ 10: BẪY PART 5 THƯỜNG GẶP (PART 5 TRAPS)
// ==========================================
export const part5TrapsTest: ToeicTest = {
  id: "toeic-grammar-part5-traps",
  title: "Chuyên Đề 10: Tổng Hợp Bẫy Ngữ Pháp & Từ Vựng Part 5 (TOEIC Traps)",
  description: "10 câu hỏi bẫy kinh điển trong TOEIC Part 5: danh từ không đếm được, đại từ phản thân, cấu trúc đảo ngữ phủ định, từ loại nhìn giống đuôi khác.",
  timeLimit: 15,
  lesson: "Bẫy TOEIC",
  subtopic: "10 bẫy điểm cao Part 5",
  category: "Bẫy TOEIC Part 5",
  categoryType: "part5-traps",
  lessonType: "part5-traps",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Hay bẫy (Target 750+)",
  isPublic: true,
  questions: [
    {
      id: 1,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The director asked the regional managers to prepare the quarterly sales forecasts _______.",
      options: [
        "A. themselves",
        "B. their",
        "C. theirs",
        "D. them"
      ],
      answer: 0,
      explanation: "Bẫy Đại từ phản thân (Reflexive Pronoun) đứng cuối câu để nhấn mạnh hành động tự thân thực hiện: 'prepare ... themselves' (tự tay họ chuẩn bị). 'their' là tính từ sở hữu cần danh từ theo sau; 'theirs' là đại từ sở hữu; 'them' là tân ngữ thường. Dịch: Giám đốc đã yêu cầu các nhà quản lý khu vực tự tay chuẩn bị các dự báo doanh số hàng quý.",
      transcript: null
    },
    {
      id: 2,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "A comprehensive _______ of the manufacturing facility will be conducted next Monday.",
      options: [
        "A. inspection",
        "B. inspector",
        "C. inspect",
        "D. inspected"
      ],
      answer: 0,
      explanation: "Bẫy Danh từ chỉ người vs Danh từ chỉ vật/sự việc: Cả 'inspection' (sự thanh tra) và 'inspector' (thanh tra viên) đều là danh từ. Tuy nhiên động từ phía sau là 'will be conducted' (được tiến hành/tiến hành cuộc thanh tra) nên chủ ngữ phải là vật/sự việc: 'inspection'. Dịch: Một cuộc thanh tra toàn diện cơ sở sản xuất sẽ được tiến hành vào thứ Hai tới.",
      transcript: null
    },
    {
      id: 3,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "Hardly _______ the keynote address when audience members began asking questions.",
      options: [
        "A. had the speaker concluded",
        "B. the speaker concluded",
        "C. did the speaker conclude",
        "D. the speaker had concluded"
      ],
      answer: 0,
      explanation: "Bẫy Đảo ngữ phủ định với 'Hardly... when...': 'Hardly + had + S + V3/ed when S + V2/ed' (Vừa mới... thì...). Đảo trợ động từ 'had' lên trước chủ ngữ 'the speaker'. Dịch: Diễn giả vừa mới kết thúc bài phát biểu quan trọng thì các thính giả đã bắt đầu đặt câu hỏi.",
      transcript: null
    },
    {
      id: 4,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The newly renovated library acquired state-of-the-art office _______ for its research center.",
      options: [
        "A. equipment",
        "B. equipments",
        "C. an equipment",
        "D. equip"
      ],
      answer: 0,
      explanation: "Bẫy Danh từ không đếm được: 'equipment' (thiết bị/trang thiết bị) trong tiếng Anh là danh từ không đếm được (Uncountable Noun), KHÔNG BAO GIỜ thêm 's' thành 'equipments' và không đi với 'an'. Dịch: Thư viện mới được tu sửa đã mua sắm trang thiết bị văn phòng tối tân cho trung tâm nghiên cứu của mình.",
      transcript: null
    },
    {
      id: 5,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The board recommends that every regional branch _______ the updated compliance protocol.",
      options: [
        "A. adopt",
        "B. adopts",
        "C. adopted",
        "D. adopting"
      ],
      answer: 0,
      explanation: "Bẫy Thể giả định (Subjunctive Mood): Sau các động từ yêu cầu/đề xuất như 'recommend, suggest, insist, demand that + S + (should) + V_bare (nguyên thể không chia)'. Dù chủ ngữ 'every regional branch' là số ít, động từ vẫn phải giữ nguyên mẫu là 'adopt'. Dịch: Hội đồng quản trị khuyến nghị rằng mọi chi nhánh khu vực áp dụng quy thức tuân thủ đã cập nhật.",
      transcript: null
    },
    {
      id: 6,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The revised employee handbook is available to _______ who registers on the internal portal.",
      options: [
        "A. anyone",
        "B. someone",
        "C. those",
        "D. all"
      ],
      answer: 0,
      explanation: "Bẫy Đại từ bất định: Động từ sau mệnh đề quan hệ là 'registers' (chia số ít) -> Đại từ đứng trước phải là số ít: 'anyone who registers' (bất kỳ ai đăng ký). 'those' và 'all' đi với động từ số nhiều 'register'. Dịch: Sổ tay nhân viên sửa đổi có sẵn cho bất kỳ ai đăng ký trên cổng thông tin nội bộ.",
      transcript: null
    },
    {
      id: 7,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "Our customer service specialists are _______ courteous and attentive to client feedback.",
      options: [
        "A. always",
        "B. almost",
        "C. most",
        "D. mostly"
      ],
      answer: 0,
      explanation: "Bẫy Phân biệt 'almost' (hầu như), 'mostly' (chủ yếu là), 'always' (luôn luôn): Vị trí sau to be 'are' và trước tính từ 'courteous' (lịch thiệp), trạng từ tần suất 'always' thể hiện tiêu chuẩn thái độ làm việc của nhân viên. Dịch: Các chuyên viên chăm sóc khách hàng của chúng tôi luôn lịch thiệp và chú ý lắng nghe phản hồi của khách hàng.",
      transcript: null
    },
    {
      id: 8,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The newly hired accountant has remarkably _______ errors in her monthly ledger audits.",
      options: [
        "A. few",
        "B. little",
        "C. much",
        "D. less"
      ],
      answer: 0,
      explanation: "Bẫy Lượng từ đi với danh từ đếm được vs không đếm được: 'errors' (lỗi sai) là danh từ số nhiều đếm được -> dùng 'few' (rất ít). 'little' và 'much' chỉ đi với danh từ không đếm được. Dịch: Kế toán viên mới được tuyển dụng có rất ít sai sót đáng ngạc nhiên trong các đợt kiểm toán sổ cái hàng tháng.",
      transcript: null
    },
    {
      id: 9,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "Due to the storm, only a small number of attendees _______ able to arrive on time.",
      options: [
        "A. were",
        "B. was",
        "C. is",
        "D. has been"
      ],
      answer: 0,
      explanation: "Bẫy Hòa hợp chủ-vị: Cụm 'A number of / A small number of + Noun số nhiều' luôn đi với Động từ số nhiều -> dùng 'were able to'. Tránh nhầm lẫn với 'The number of + Noun số nhiều' (đi với động từ số ít). Dịch: Do cơn bão, chỉ một số lượng nhỏ người tham dự có thể đến đúng giờ.",
      transcript: null
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Bẫy Điểm Cao",
      question: "The sales representatives managed to finish the demanding presentation all by _______.",
      options: [
        "A. themselves",
        "B. their own",
        "C. them",
        "D. theirs"
      ],
      answer: 0,
      explanation: "Bẫy Cụm từ cố định chỉ sự tự lực: 'by oneself' = 'on one's own'. Ở đây có 'all by' nên phải đi với đại từ phản thân: 'all by themselves'. Nếu dùng 'own' thì cấu trúc phải là 'on their own'. Dịch: Các đại diện bán hàng đã xoay xở hoàn thành bài thuyết trình đầy áp lực hoàn toàn tự sức mình.",
      transcript: null
    }
  ]
};

// ==========================================
// 11. ĐỀ THI MẪU CHUẨN ĐỊNH DẠNG ETS (FULL PRACTICE TEST)
// ==========================================
export const etsFullPracticeTest: ToeicTest = {
  id: "toeic-ets-actual-test-01",
  title: "ETS TOEIC 2024 Actual Practice Test 01 (Chuẩn Định Dạng ETS)",
  description: "Bộ đề thi thử mô phỏng chuẩn định dạng ETS mới nhất bao gồm đầy đủ cả phần Listening (Part 1, 2, 3, 4) và Reading (Part 5, 6, 7) kèm transcript nghe, audioText, bài đọc hiểu và đáp án chi tiết.",
  timeLimit: 120,
  lesson: "ETS Actual Test",
  subtopic: "Mô phỏng kỳ thi TOEIC chuẩn quốc tế",
  category: "Đề thi TOEIC Chuẩn",
  categoryType: "full-test",
  lessonType: "full-test",
  moduleType: "real_exam",
  testType: "multiple_choice",
  difficulty: "Chuẩn ETS (Tổng hợp Listening & Reading)",
  isPublic: true,
  questions: [
    // PART 1: PHOTOGRAPHS
    {
      id: 1,
      part: 1,
      partName: "Part 1: Photographs",
      question: "Look at the picture and choose the statement that best describes what you see.",
      audioText: "Statement A: A woman is typing on a computer keyboard. Statement B: A woman is walking through a doorway. Statement C: A woman is shelving books in a library. Statement D: A woman is drinking from a coffee mug.",
      transcript: "(A) A woman is typing on a computer keyboard. (B) A woman is walking through a doorway. (C) A woman is shelving books in a library. (D) A woman is drinking from a coffee mug.",
      imageUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
      options: [
        "A. A woman is typing on a computer keyboard.",
        "B. A woman is walking through a doorway.",
        "C. A woman is shelving books in a library.",
        "D. A woman is drinking from a coffee mug."
      ],
      answer: 0,
      explanation: "Trong hình ảnh, người phụ nữ đang ngồi tại bàn làm việc và gõ bàn phím máy tính. Phương án A miêu tả chính xác hành động trực quan. Dịch: Một người phụ nữ đang gõ bàn phím máy tính."
    },
    {
      id: 2,
      part: 1,
      partName: "Part 1: Photographs",
      question: "Look at the picture and choose the statement that best describes what you see.",
      audioText: "Statement A: Some people are gathered around a conference table. Statement B: Some people are getting into an elevator. Statement C: Some people are eating at an outdoor restaurant. Statement D: Some people are packing suitcases.",
      transcript: "(A) Some people are gathered around a conference table. (B) Some people are getting into an elevator. (C) Some people are eating at an outdoor restaurant. (D) Some people are packing suitcases.",
      imageUrl: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80",
      options: [
        "A. Some people are gathered around a conference table.",
        "B. Some people are getting into an elevator.",
        "C. Some people are eating at an outdoor restaurant.",
        "D. Some people are packing suitcases."
      ],
      answer: 0,
      explanation: "Hình ảnh thể hiện các đồng nghiệp đang ngồi xung quanh một bàn họp hội nghị cùng thảo luận. Phương án A phản ánh đúng bối cảnh. Dịch: Một vài người đang tụ tập xung quanh bàn hội nghị."
    },

    // PART 2: QUESTION - RESPONSE
    {
      id: 3,
      part: 2,
      partName: "Part 2: Question-Response",
      question: "Where did you leave the keys to the storage room?",
      audioText: "Where did you leave the keys to the storage room? (A) Yes, I locked it securely. (B) They are on top of the filing cabinet. (C) We have plenty of office supplies.",
      transcript: "Question: Where did you leave the keys to the storage room? (A) Yes, I locked it securely. (B) They are on top of the filing cabinet. (C) We have plenty of office supplies.",
      options: [
        "A. Yes, I locked it securely.",
        "B. They are on top of the filing cabinet.",
        "C. We have plenty of office supplies."
      ],
      answer: 1,
      explanation: "Câu hỏi bắt đầu bằng từ để hỏi 'Where' (Ở đâu?) yêu cầu câu trả lời chỉ vị trí nơi chốn. Không trả lời Yes/No cho câu hỏi Wh-. Phương án B ('Chúng ở trên đỉnh tủ hồ sơ') là câu trả lời trực tiếp chính xác."
    },
    {
      id: 4,
      part: 2,
      partName: "Part 2: Question-Response",
      question: "When is the new software update going to be installed?",
      audioText: "When is the new software update going to be installed? (A) During the weekend maintenance window. (B) On the company server. (C) By the technical team.",
      transcript: "Question: When is the new software update going to be installed? (A) During the weekend maintenance window. (B) On the company server. (C) By the technical team.",
      options: [
        "A. During the weekend maintenance window.",
        "B. On the company server.",
        "C. By the technical team."
      ],
      answer: 0,
      explanation: "Câu hỏi bắt đầu bằng 'When' (Khi nào?) cần thông tin chỉ thời gian. Phương án A ('Trong khoảng thời gian bảo trì cuối tuần') đưa ra mốc thời gian phù hợp."
    },

    // PART 3: SHORT CONVERSATIONS
    {
      id: 5,
      part: 3,
      partName: "Part 3: Conversations",
      question: "What problem is the woman describing?",
      audioText: "Woman: Mark, our client in Chicago hasn't received the marketing brochures we sent on Monday. Man: That's unusual. Did you check the tracking number with the courier service? Woman: Yes, the website says the package was held up at the regional transit hub due to heavy snowfall. Man: In that case, let me email them digital PDF copies right now so they have the materials for tomorrow's meeting.",
      transcript: "Woman: Mark, our client in Chicago hasn't received the marketing brochures we sent on Monday.\nMan: That's unusual. Did you check the tracking number with the courier service?\nWoman: Yes, the website says the package was held up at the regional transit hub due to heavy snowfall.\nMan: In that case, let me email them digital PDF copies right now so they have the materials for tomorrow's meeting.",
      options: [
        "A. A delayed shipment of marketing materials",
        "B. A malfunctioning computer monitor",
        "C. An error in a client's invoice",
        "D. A cancelled flight to Chicago"
      ],
      answer: 0,
      explanation: "Người phụ nữ nói 'our client in Chicago hasn't received the marketing brochures... package was held up', chỉ ra sự cố bưu phẩm tài liệu tiếp thị bị chậm trễ do bão tuyết. Phương án A đúng."
    },
    {
      id: 6,
      part: 3,
      partName: "Part 3: Conversations",
      question: "What does the man offer to do to solve the issue?",
      audioText: "Woman: Mark, our client in Chicago hasn't received the marketing brochures we sent on Monday. Man: In that case, let me email them digital PDF copies right now so they have the materials for tomorrow's meeting.",
      transcript: "Man: In that case, let me email them digital PDF copies right now so they have the materials for tomorrow's meeting.",
      options: [
        "A. Call the courier service manager",
        "B. Email digital PDF copies to the client",
        "C. Travel to Chicago in person",
        "D. Postpone the meeting until next week"
      ],
      answer: 1,
      explanation: "Người đàn ông đề xuất: 'let me email them digital PDF copies right now'. Phương án B chính xác."
    },

    // PART 4: SHORT TALKS
    {
      id: 7,
      part: 4,
      partName: "Part 4: Short Talks",
      question: "What is the purpose of the airport announcement?",
      audioText: "Attention all passengers waiting for flight Pacific Air 402 with nonstop service to Sydney. Due to unscheduled runway maintenance at our departure airport, our boarding process will be delayed by approximately forty-five minutes. Please remain seated in the terminal waiting area near Gate 24. Complementary beverage vouchers are available at the customer assistance counter.",
      transcript: "Attention all passengers waiting for flight Pacific Air 402 with nonstop service to Sydney. Due to unscheduled runway maintenance at our departure airport, our boarding process will be delayed by approximately forty-five minutes. Please remain seated in the terminal waiting area near Gate 24. Complementary beverage vouchers are available at the customer assistance counter.",
      options: [
        "A. To announce a delay in flight boarding",
        "B. To redirect passengers to a new gate",
        "C. To cancel an international flight",
        "D. To report a lost piece of baggage"
      ],
      answer: 0,
      explanation: "Thông báo nêu rõ: 'our boarding process will be delayed by approximately forty-five minutes' (quá trình lên máy bay sẽ bị hoãn khoảng 45 phút). Phương án A đúng."
    },
    {
      id: 8,
      part: 4,
      partName: "Part 4: Short Talks",
      question: "What are passengers invited to collect at the counter?",
      audioText: "Complementary beverage vouchers are available at the customer assistance counter.",
      transcript: "Complementary beverage vouchers are available at the customer assistance counter.",
      options: [
        "A. Free drink vouchers",
        "B. New boarding passes",
        "C. Hotel reservation slips",
        "D. Luggage claim tickets"
      ],
      answer: 0,
      explanation: "Người phát ngôn cho biết 'Complementary beverage vouchers are available' (phiếu đồ uống miễn phí có sẵn). Phương án A tương đương với 'Free drink vouchers'."
    },

    // PART 5: INCOMPLETE SENTENCES
    {
      id: 9,
      part: 5,
      partName: "Part 5: Incomplete Sentences",
      question: "Customer reviews indicate that the updated mobile app operates far more _______ than the previous version.",
      options: [
        "A. smooth",
        "B. smoothly",
        "C. smoothness",
        "D. smoothest"
      ],
      answer: 1,
      explanation: "Động từ 'operates' (vận hành) cần một Trạng từ (Adverb) để bổ nghĩa: 'operates smoothly' (vận hành trơn tru). Dịch: Đánh giá của khách hàng chỉ ra rằng ứng dụng di động cập nhật vận hành trơn tru hơn nhiều so với phiên bản trước."
    },
    {
      id: 10,
      part: 5,
      partName: "Part 5: Incomplete Sentences",
      question: "The director requested that all staff members _______ their timesheets prior to 5:00 PM on Friday.",
      options: [
        "A. submit",
        "B. submits",
        "C. submitted",
        "D. submission"
      ],
      answer: 0,
      explanation: "Cấu trúc giả định thức: 'requested that + S + (should) + V_bare': 'submit' giữ nguyên thể. Dịch: Giám đốc yêu cầu tất cả các nhân viên nộp bảng chấm công trước 5 giờ chiều thứ Sáu."
    },

    // PART 6: TEXT COMPLETION
    {
      id: 11,
      part: 6,
      partName: "Part 6: Text Completion",
      passageTitle: "Memorandum: Internal Promotion Announcement",
      passage: "MEMORANDUM\nTo: All Personnel\nFrom: Human Resources Directorate\nDate: October 14\nSubject: Executive Leadership Update\n\nWe are pleased to announce the promotion of Ms. Karen White to Vice President of Global Operations. Ms. White has been with our firm for over a decade, during which she has demonstrated exceptional leadership and strategic vision. In her new role, she will _______ all manufacturing and supply chain facilities worldwide.",
      question: "Choose the word that best completes the blank in the memorandum.",
      options: [
        "A. oversee",
        "B. oversees",
        "C. oversaw",
        "D. oversight"
      ],
      answer: 0,
      explanation: "Vị trí sau trợ động từ tương lai 'will' cần một Động từ nguyên mẫu (V_bare): 'oversee' (giám sát, quản lý). Dịch: Trong vai trò mới của mình, cô ấy sẽ giám sát tất cả các cơ sở sản xuất và chuỗi cung ứng trên toàn thế giới."
    },

    // PART 7: READING COMPREHENSION
    {
      id: 12,
      part: 7,
      partName: "Part 7: Reading Comprehension",
      passageTitle: "Press Release: GreenEnergy Corp Milestone",
      passage: "GREENENERGY CORP ANNOUNCES RECORD SOLAR PANEL EFFICIENCY\nSEATTLE — GreenEnergy Corp, a leading developer of renewable power equipment, revealed today that its next-generation photovoltaic cells achieved an unprecedented 27.5% energy conversion efficiency in certified independent laboratory tests.\n\nCommercial manufacturing of the new panels is scheduled to commence at the company's Reno, Nevada production facility in January. Initial distribution will prioritize commercial building developers before expanding to residential homeowners later in the year.\n\n\"This technological breakthrough represents five years of focused research,\" said Chief Technology Officer Dr. Elena Vance. \"Our clients will be able to generate significantly more electricity while utilizing less rooftop surface area.\"",
      question: "When is commercial production of the new solar panels scheduled to begin?",
      options: [
        "A. In January",
        "B. In five years",
        "C. Later this month",
        "D. Next summer"
      ],
      answer: 0,
      explanation: "Đoạn văn nêu rõ: 'Commercial manufacturing of the new panels is scheduled to commence at the company's Reno, Nevada production facility in January.' (Việc sản xuất thương mại các tấm pin mới dự kiến bắt đầu vào tháng Một). Phương án A đúng."
    },
    {
      id: 13,
      part: 7,
      partName: "Part 7: Reading Comprehension",
      passageTitle: "Press Release: GreenEnergy Corp Milestone",
      passage: "GREENENERGY CORP ANNOUNCES RECORD SOLAR PANEL EFFICIENCY\nSEATTLE — GreenEnergy Corp, a leading developer of renewable power equipment, revealed today that its next-generation photovoltaic cells achieved an unprecedented 27.5% energy conversion efficiency in certified independent laboratory tests.\n\nCommercial manufacturing of the new panels is scheduled to commence at the company's Reno, Nevada production facility in January. Initial distribution will prioritize commercial building developers before expanding to residential homeowners later in the year.\n\n\"This technological breakthrough represents five years of focused research,\" said Chief Technology Officer Dr. Elena Vance. \"Our clients will be able to generate significantly more electricity while utilizing less rooftop surface area.\"",
      question: "According to Dr. Vance, what is a primary advantage of the new technology?",
      options: [
        "A. Producing more electricity with less surface area",
        "B. Lower installation costs for residential homes",
        "C. Complete elimination of all battery storage units",
        "D. Faster shipping times across Nevada"
      ],
      answer: 0,
      explanation: "Tiến sĩ Vance tuyên bố: 'Our clients will be able to generate significantly more electricity while utilizing less rooftop surface area' (Khách hàng sẽ có thể tạo ra nhiều điện hơn đáng kể trong khi sử dụng ít diện tích bề mặt mái nhà hơn). Phương án A phản ánh chính xác thông tin này."
    }
  ]
};

// ==========================================
// 12. DANH SÁCH TẤT CẢ CÁC BỘ ĐỀ THI CHUYÊN ĐỀ & ETS
// ==========================================
export const THEMATIC_PART5_TESTS: ToeicTest[] = [
  wordformBasicTest,
  suffixRulesTest,
  passiveVoiceTest,
  verbTensesTest,
  prepositionsTest,
  conjunctionsTest,
  relativeClausesTest,
  conditionalsTest,
  reducedClausesTest,
  part5TrapsTest,
];

export const ALL_THEMATIC_AND_ETS_TESTS: ToeicTest[] = [
  ...THEMATIC_PART5_TESTS,
  specialPosTest,
  wordformFullTest,
  etsFullPracticeTest,
];
