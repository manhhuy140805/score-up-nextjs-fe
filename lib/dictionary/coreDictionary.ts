/**
 * Core Structured English-Vietnamese TOEIC & Oxford Business Dictionary Dataset
 *
 * Provides instant in-memory O(1) dictionary lookups for high-frequency business,
 * office, financial, logistical, and workplace vocabulary.
 *
 * Each entry conforms strictly to DictionaryEntry from lib/dictionary/types.ts.
 */

import { DictionaryEntry } from "./types";
import { lemmatizeWord } from "./lemmatizer";

export const CORE_DICTIONARY_ENTRIES: DictionaryEntry[] = [
  {
    "word": "address",
    "ipa": "/əˈdres/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "địa chỉ (nơi ở, email, web)",
          "bài diễn văn, bài phát biểu trang trọng"
        ],
        "examples": [
          "Please verify your mailing address.",
          "The CEO delivered an inspiring keynote address."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giải quyết, xử lý (vấn đề, mối lo ngại)",
          "gửi thư/hàng đến ai",
          "phát biểu, diễn thuyết trước đám đông"
        ],
        "examples": [
          "We must address these customer complaints promptly.",
          "He addressed the annual shareholders meeting."
        ]
      }
    ]
  },
  {
    "word": "interest",
    "ipa": "/ˈɪntrəst/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự quan tâm, sở thích",
          "tiền lãi, lãi suất ngân hàng",
          "quyền lợi, cổ phần kinh doanh"
        ],
        "examples": [
          "The project generated immense public interest.",
          "The current interest rate is 5.5% per annum.",
          "She holds a controlling interest in the enterprise."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "làm cho quan tâm, gây hứng thú"
        ],
        "examples": [
          "Can I interest you in our premium subscription plan?"
        ]
      }
    ]
  },
  {
    "word": "contract",
    "ipa": "/ˈkɒntrækt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hợp đồng, giao kèo, khế ước pháp lý"
        ],
        "examples": [
          "Both parties signed a three-year employment contract."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ký kết hợp đồng, giao thầu",
          "thu nhỏ lại, co lại, thu hẹp"
        ],
        "examples": [
          "The firm contracted an external marketing consultant.",
          "The domestic economy contracted by two percent last quarter."
        ]
      }
    ]
  },
  {
    "word": "record",
    "ipa": "/ˈrekɔːd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kỷ lục, mức cao nhất",
          "hồ sơ, sổ sách ghi chép, biên bản"
        ],
        "examples": [
          "The company achieved record sales this month.",
          "Please keep a detailed record of all travel expenses."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ghi âm, thu hình",
          "ghi chép, lưu trữ vào sổ sách/dữ liệu"
        ],
        "examples": [
          "The interview was recorded for training purposes.",
          "The system automatically records every financial transaction."
        ]
      }
    ]
  },
  {
    "word": "produce",
    "ipa": "/prəˈdjuːs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nông sản, sản vật nông nghiệp tươi sống"
        ],
        "examples": [
          "The supermarket stocks fresh local produce daily."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sản xuất, chế tạo, tạo ra",
          "xuất trình, đưa ra (giấy tờ chứng minh)"
        ],
        "examples": [
          "The factory produces 5,000 electric vehicles each week.",
          "You must produce a valid passport at border control."
        ]
      }
    ]
  },
  {
    "word": "schedule",
    "ipa": "/ˈʃedjuːl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lịch trình, thời gian biểu, tiến độ công việc"
        ],
        "examples": [
          "The construction project is running ahead of schedule."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lên lịch, sắp xếp thời gian làm việc"
        ],
        "examples": [
          "The board meeting is scheduled for next Monday afternoon."
        ]
      }
    ]
  },
  {
    "word": "present",
    "ipa": "/ˈpreznt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "món quà tặng",
          "hiện tại, thời nay"
        ],
        "examples": [
          "Employees gave their manager a retirement present.",
          "At present, our customer support team is operating remotely."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "trình bày, thuyết trình",
          "xuất trình, đưa ra",
          "trao tặng giải thưởng"
        ],
        "examples": [
          "The finance director will present the quarterly budget.",
          "Please present your boarding pass at gate 4.",
          "She was presented with the Employee of the Year award."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "hiện diện, có mặt",
          "hiện thời, hiện hành"
        ],
        "examples": [
          "All committee members were present at the session.",
          "Under present regulations, international travel requires a visa."
        ]
      }
    ]
  },
  {
    "word": "object",
    "ipa": "/ˈɒbdʒɪkt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đồ vật, vật thể",
          "mục tiêu, mục đích hướng tới"
        ],
        "examples": [
          "Do not leave personal objects unattended.",
          "The object of this seminar is to enhance team leadership."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "phản đối, chống lại, không tán thành"
        ],
        "examples": [
          "Several board members objected to the sudden budget cut."
        ]
      }
    ]
  },
  {
    "word": "project",
    "ipa": "/ˈprɒdʒekt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "dự án, đề án, kế hoạch lớn"
        ],
        "examples": [
          "She was assigned to manage the regional infrastructure project."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "dự kiến, ước tính cho tương lai",
          "phóng chiếu, chiếu hình ảnh lên màn"
        ],
        "examples": [
          "Analysts project a 12% revenue growth next fiscal year.",
          "The slides were projected onto the auditorium screen."
        ]
      }
    ]
  },
  {
    "word": "conduct",
    "ipa": "/ˈkɒndʌkt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hạnh kiểm, tư cách đạo đức, quy tắc ứng xử"
        ],
        "examples": [
          "All staff must adhere strictly to the company code of conduct."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tiến hành, thực hiện (nghiên cứu, khảo sát)",
          "chỉ đạo, hướng dẫn, dẫn dắt"
        ],
        "examples": [
          "We will conduct a comprehensive market survey next month.",
          "The tour guide conducted visitors through the modern production facility."
        ]
      }
    ]
  },
  {
    "word": "permit",
    "ipa": "/ˈpɜːmɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giấy phép, sự cấp phép chính thức"
        ],
        "examples": [
          "You must obtain a municipal building permit before renovating."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cho phép, chấp thuận"
        ],
        "examples": [
          "Photography is not permitted inside the exhibition hall."
        ]
      }
    ]
  },
  {
    "word": "refund",
    "ipa": "/ˈriːfʌnd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản tiền hoàn lại, tiền trả lại cho khách"
        ],
        "examples": [
          "Customers are eligible for a full refund within 30 days."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hoàn tiền, trả lại tiền đã thanh toán"
        ],
        "examples": [
          "The airline refunded our flight tickets due to inclement weather."
        ]
      }
    ]
  },
  {
    "word": "discount",
    "ipa": "/ˈdɪskaʊnt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản chiết khấu, sự giảm giá"
        ],
        "examples": [
          "We offer an attractive 15% discount for bulk orders."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giảm giá, chiết khấu",
          "khấu trừ",
          "coi nhẹ, bỏ qua"
        ],
        "examples": [
          "The retailer discounted all seasonal winter clothing.",
          "Management cannot discount the likelihood of supply delays."
        ]
      }
    ]
  },
  {
    "word": "process",
    "ipa": "/ˈprəʊses/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "quy trình, tiến trình, quá trình xử lý"
        ],
        "examples": [
          "The recruitment process typically takes three to four weeks."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xử lý, giải quyết (hồ sơ, dữ liệu, giao dịch thanh toán)"
        ],
        "examples": [
          "Our accounts department will process your invoice immediately."
        ]
      }
    ]
  },
  {
    "word": "access",
    "ipa": "/ˈækses/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự tiếp cận, quyền truy cập, lối vào"
        ],
        "examples": [
          "Only authorized personnel have access to the server room."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "truy cập, tiếp cận, vào được hệ thống"
        ],
        "examples": [
          "Users can access their account details from any mobile device."
        ]
      }
    ]
  },
  {
    "word": "monitor",
    "ipa": "/ˈmɒnɪtə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "màn hình máy tính hiển thị",
          "giám sát viên, người theo dõi"
        ],
        "examples": [
          "Each workstation is equipped with a high-resolution dual monitor.",
          "Safety monitors inspect the factory floor every morning."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giám sát, theo dõi, kiểm tra thường xuyên"
        ],
        "examples": [
          "Engineers continuously monitor equipment temperature during operation."
        ]
      }
    ]
  },
  {
    "word": "sponsor",
    "ipa": "/ˈspɒnsə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà tài trợ, bên bảo trợ tài chính"
        ],
        "examples": [
          "The international conference secured a major corporate sponsor."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tài trợ, bảo trợ kinh phí, đứng ra tổ chức"
        ],
        "examples": [
          "The bank sponsored a nationwide entrepreneurship competition."
        ]
      }
    ]
  },
  {
    "word": "notice",
    "ipa": "/ˈnəʊtɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thông báo, yết thị",
          "sự chú ý, nhận biết",
          "thông báo thôi việc (đủ thời hạn trước)"
        ],
        "examples": [
          "A maintenance notice was posted in the main office elevator.",
          "Employees must give two weeks' written notice prior to resigning."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chú ý, nhận thấy, để ý thấy"
        ],
        "examples": [
          "The supervisor noticed a discrepancy in the inventory figures."
        ]
      }
    ]
  },
  {
    "word": "review",
    "ipa": "/rɪˈvjuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự xem xét, đánh giá",
          "bài nhận xét, bài phê bình",
          "cuộc duyệt lại"
        ],
        "examples": [
          "The annual performance review will take place next month.",
          "The new accounting software received overwhelmingly positive reviews."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xem xét lại, duyệt lại",
          "đánh giá, phê bình nhận xét"
        ],
        "examples": [
          "Please review the draft agreement before signing.",
          "The executive board reviews financial performance every quarter."
        ]
      }
    ]
  },
  {
    "word": "report",
    "ipa": "/rɪˈpɔːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "báo cáo, bản tin, bài tường thuật"
        ],
        "examples": [
          "The auditor submitted a detailed financial report."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "báo cáo, tường thuật",
          "trình diện, đến nhận việc (report to)",
          "chịu trách nhiệm trước cấp trên (report to)"
        ],
        "examples": [
          "Staff must report any workplace hazard immediately.",
          "New recruits should report to human resources at 8:30 AM."
        ]
      }
    ]
  },
  {
    "word": "reserve",
    "ipa": "/rɪˈzɜːv/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khu bảo tồn thiên nhiên",
          "nguồn dự trữ, quỹ dự phòng khẩn cấp"
        ],
        "examples": [
          "The company maintains a healthy financial reserve for unexpected contingencies."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đặt trước, giữ chỗ (phòng, bàn, vé)",
          "để dành, bảo lưu quyền"
        ],
        "examples": [
          "We reserved a private conference room for the client presentation.",
          "We reserve the right to alter flight schedules without prior notice."
        ]
      }
    ]
  },
  {
    "word": "order",
    "ipa": "/ˈɔːdə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đơn đặt hàng",
          "thứ tự, trật tự",
          "mệnh lệnh, chỉ thị"
        ],
        "examples": [
          "Your purchase order has been shipped.",
          "Items should be sorted in alphabetical order.",
          "The manager gave clear orders regarding safety protocols."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đặt mua hàng hóa",
          "gọi món ăn/thức uống",
          "ra lệnh, chỉ thị"
        ],
        "examples": [
          "We ordered additional office supplies this morning.",
          "He ordered lunch from the nearby cafeteria."
        ]
      }
    ]
  },
  {
    "word": "offer",
    "ipa": "/ˈɒfə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lời đề nghị, chào hàng",
          "mức giảm giá đặc biệt",
          "lời mời làm việc (job offer)"
        ],
        "examples": [
          "We received a lucrative acquisition offer from an investor.",
          "Take advantage of our limited-time promotional offer."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đề nghị, đưa ra",
          "cung cấp, mang lại"
        ],
        "examples": [
          "The airline offers complimentary snacks on domestic flights."
        ]
      }
    ]
  },
  {
    "word": "request",
    "ipa": "/rɪˈkwest/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lời thỉnh cầu, yêu cầu, đơn xin"
        ],
        "examples": [
          "We received a formal request for information from the client."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "yêu cầu, đề nghị, xin phép"
        ],
        "examples": [
          "The supervisor requested an updated copy of the project schedule."
        ]
      }
    ]
  },
  {
    "word": "estimate",
    "ipa": "/ˈestɪmət/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bảng dự toán kinh phí, sự ước tính"
        ],
        "examples": [
          "The contractor provided a cost estimate for the renovation."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ước tính, ước lượng, dự đoán"
        ],
        "examples": [
          "We estimate that the project will take roughly six months to complete."
        ]
      }
    ]
  },
  {
    "word": "survey",
    "ipa": "/ˈsɜːveɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc khảo sát, phiếu điều tra ý kiến"
        ],
        "examples": [
          "Customer satisfaction surveys show positive ratings."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "khảo sát, thăm dò ý kiến, đo đạc đất đai"
        ],
        "examples": [
          "The research team surveyed over 1,000 consumers nationwide."
        ]
      }
    ]
  },
  {
    "word": "increase",
    "ipa": "/ɪnˈkriːs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự gia tăng, mức tăng trưởng"
        ],
        "examples": [
          "There was a steady increase in retail sales throughout Q4."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gia tăng, tăng lên, mở rộng"
        ],
        "examples": [
          "The board agreed to increase the departmental marketing budget."
        ]
      }
    ]
  },
  {
    "word": "decrease",
    "ipa": "/dɪˈkriːs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự suy giảm, mức sụt giảm"
        ],
        "examples": [
          "We noted a decrease in operating expenditures this quarter."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giảm bớt, suy giảm, hạ thấp"
        ],
        "examples": [
          "The company plans to decrease travel expenses next year."
        ]
      }
    ]
  },
  {
    "word": "decline",
    "ipa": "/dɪˈklaɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự suy thoái, đà sụt giảm"
        ],
        "examples": [
          "A sharp decline in manufacturing output was observed."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sụt giảm, suy yếu",
          "từ chối lịch sự (lời mời, đơn đề nghị)"
        ],
        "examples": [
          "Sales declined slightly in June.",
          "The candidate declined the job offer due to relocation issues."
        ]
      }
    ]
  },
  {
    "word": "finance",
    "ipa": "/ˈfaɪnæns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tài chính, nguồn tài chính tiền tệ"
        ],
        "examples": [
          "She holds a master's degree in corporate finance."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tài trợ, cấp vốn cho dự án"
        ],
        "examples": [
          "A commercial bank agreed to finance the property development."
        ]
      }
    ]
  },
  {
    "word": "fund",
    "ipa": "/fʌnd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "quỹ, nguồn vốn tiền tệ"
        ],
        "examples": [
          "The research fund is managed by an independent committee."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cấp kinh phí, tài trợ vốn cho"
        ],
        "examples": [
          "The municipal government funded the public transit expansion."
        ]
      }
    ]
  },
  {
    "word": "ship",
    "ipa": "/ʃɪp/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tàu thủy, tàu chở hàng lớn"
        ],
        "examples": [
          "The cargo ship docked at port early this morning."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "vận chuyển hàng hóa, gửi hàng đi"
        ],
        "examples": [
          "Your package will be shipped via priority express courier."
        ]
      }
    ]
  },
  {
    "word": "issue",
    "ipa": "/ˈɪʃuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "vấn đề, mối lo ngại cần giải quyết",
          "số phát hành (tạp chí, báo chí)"
        ],
        "examples": [
          "Management addressed several workplace safety issues.",
          "The interview appeared in the latest issue of Forbes."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "phát hành, cấp phát (thẻ, giấy tờ, thông cáo)"
        ],
        "examples": [
          "Human resources will issue security badges to new personnel tomorrow."
        ]
      }
    ]
  },
  {
    "word": "charge",
    "ipa": "/tʃɑːdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền phí, chi phí dịch vụ",
          "sự phụ trách, trách nhiệm quản lý"
        ],
        "examples": [
          "Delivery is provided free of charge.",
          "Who is in charge of customer support operations?"
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tính tiền, đòi phí",
          "sạc pin thiết bị",
          "giao phó trọng trách"
        ],
        "examples": [
          "The hotel charged twenty dollars for high-speed Wi-Fi.",
          "Remember to charge the tablet before the presentation."
        ]
      }
    ]
  },
  {
    "word": "cost",
    "ipa": "/kɒst/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chi phí, giá cả, giá thành sản xuất"
        ],
        "examples": [
          "We succeeded in lowering manufacturing costs significantly."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "có giá là, tốn kém khoản tiền/thời gian"
        ],
        "examples": [
          "The office equipment upgrade will cost around ten thousand dollars."
        ]
      }
    ]
  },
  {
    "word": "price",
    "ipa": "/praɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giá bán, giá tiền"
        ],
        "examples": [
          "The retail price includes all local taxes."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "định giá sản phẩm"
        ],
        "examples": [
          "The new smartphone model is competitively priced."
        ]
      }
    ]
  },
  {
    "word": "value",
    "ipa": "/ˈvæljuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giá trị, tầm quan trọng, giá trị kinh tế"
        ],
        "examples": [
          "Property values have appreciated substantially in this district."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "định giá tài sản",
          "coi trọng, đánh giá cao"
        ],
        "examples": [
          "We value our long-standing business relationship with your firm."
        ]
      }
    ]
  },
  {
    "word": "measure",
    "ipa": "/ˈmeʒə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "biện pháp, phương sách",
          "thước đo tiêu chuẩn"
        ],
        "examples": [
          "The company introduced strict cost-cutting measures."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đo đạc, đo lường kích thước/hiệu quả"
        ],
        "examples": [
          "It is essential to measure customer retention accurately."
        ]
      }
    ]
  },
  {
    "word": "rate",
    "ipa": "/reɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tỷ lệ, tốc độ",
          "mức giá, định mức phí"
        ],
        "examples": [
          "We negotiated a discounted group rate at the hotel.",
          "Inflation rates remained remarkably stable this year."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đánh giá, xếp hạng chất lượng"
        ],
        "examples": [
          "Clients consistently rate our technical support as excellent."
        ]
      }
    ]
  },
  {
    "word": "change",
    "ipa": "/tʃeɪndʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự thay đổi, biến đổi",
          "tiền lẻ, tiền thừa trả lại"
        ],
        "examples": [
          "Any change in flight itinerary must be approved by the agent.",
          "Don't forget your change at the cashier counter."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thay đổi, đổi tiền, biến đổi"
        ],
        "examples": [
          "We decided to change the conference venue to accommodate more delegates."
        ]
      }
    ]
  },
  {
    "word": "exchange",
    "ipa": "/ɪksˈtʃeɪndʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự trao đổi, sàn giao dịch"
        ],
        "examples": [
          "The currency exchange rate fluctuated wildly yesterday."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "trao đổi thông tin",
          "đổi hàng hóa đã mua"
        ],
        "examples": [
          "Customers may exchange defective merchandise within fourteen days."
        ]
      }
    ]
  },
  {
    "word": "return",
    "ipa": "/rɪˈtɜːn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự trở về",
          "hàng hóa bị trả lại",
          "lợi nhuận thu về (return on investment)"
        ],
        "examples": [
          "Upon your return from the business trip, please submit receipts.",
          "The mutual fund generated an exceptional annual return."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "quay trở lại",
          "trả lại hàng",
          "hoàn trả tiền"
        ],
        "examples": [
          "The technician will return tomorrow morning.",
          "Please return the signed agreement to legal affairs."
        ]
      }
    ]
  },
  {
    "word": "grant",
    "ipa": "/ɡrɑːnt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản trợ cấp, tài trợ nghiên cứu của chính phủ/tổ chức"
        ],
        "examples": [
          "The university secured a government research grant."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ban cho, cấp phép, chấp thuận lời thỉnh cầu"
        ],
        "examples": [
          "The supervisor granted her request for family leave."
        ]
      }
    ]
  },
  {
    "word": "delay",
    "ipa": "/dɪˈleɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự chậm trễ, hoãn lại, ách tắc tiến độ"
        ],
        "examples": [
          "We apologize for the unexpected shipping delay."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hoãn lại, làm chậm tiến độ"
        ],
        "examples": [
          "Bad weather delayed the scheduled departure of flight 402."
        ]
      }
    ]
  },
  {
    "word": "plan",
    "ipa": "/plæn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kế hoạch, phương án tác chiến",
          "bản đồ quy hoạch mặt bằng"
        ],
        "examples": [
          "We formulated a strategic expansion plan for Asia."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lên kế hoạch, dự định"
        ],
        "examples": [
          "The committee plans to unveil the new product next month."
        ]
      }
    ]
  },
  {
    "word": "design",
    "ipa": "/dɪˈzaɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản thiết kế, kiểu dáng, mẫu mã"
        ],
        "examples": [
          "The minimalist packaging design won an international award."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thiết kế, tạo mẫu, xây dựng mô hình"
        ],
        "examples": [
          "Architects designed an environmentally sustainable headquarters."
        ]
      }
    ]
  },
  {
    "word": "draft",
    "ipa": "/drɑːft/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản thảo, bản nháp sơ bộ",
          "hối phiếu ngân hàng"
        ],
        "examples": [
          "Please submit a first draft of the press release by Friday."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "soạn thảo văn bản, phác thảo kế hoạch"
        ],
        "examples": [
          "The legal department drafted the non-disclosure agreement."
        ]
      }
    ]
  },
  {
    "word": "launch",
    "ipa": "/lɔːntʃ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "buổi ra mắt sản phẩm mới, sự khai trương"
        ],
        "examples": [
          "The international product launch generated unprecedented buzz."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ra mắt sản phẩm, khởi động chiến dịch, phóng tàu"
        ],
        "examples": [
          "The startup launched its cloud analytics platform yesterday."
        ]
      }
    ]
  },
  {
    "word": "target",
    "ipa": "/ˈtɑːɡɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mục tiêu, chỉ tiêu định mức"
        ],
        "examples": [
          "The sales department surpassed its annual revenue target."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nhắm vào, hướng đến đối tượng"
        ],
        "examples": [
          "The digital campaign specifically targets working professionals."
        ]
      }
    ]
  },
  {
    "word": "market",
    "ipa": "/ˈmɑːkɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thị trường mua bán, chợ"
        ],
        "examples": [
          "Emerging markets offer substantial growth potential."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tiếp thị, quảng bá ra thị trường"
        ],
        "examples": [
          "The company successfully marketed its organic beverage nationwide."
        ]
      }
    ]
  },
  {
    "word": "trade",
    "ipa": "/treɪd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thương mại, hoạt động buôn bán giao thương",
          "nghề thủ công"
        ],
        "examples": [
          "International trade agreements stimulate economic growth."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "buôn bán, giao dịch thương mại, trao đổi hàng hóa"
        ],
        "examples": [
          "The company trades commodity goods with several European partners."
        ]
      }
    ]
  },
  {
    "word": "hire",
    "ipa": "/ˈhaɪə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhân viên mới được tuyển dụng"
        ],
        "examples": [
          "New hires are required to complete orientation this week."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thuê mướn, tuyển dụng nhân sự"
        ],
        "examples": [
          "We plan to hire five experienced software engineers."
        ]
      }
    ]
  },
  {
    "word": "recruit",
    "ipa": "/rɪˈkruːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tân binh, người mới gia nhập tổ chức"
        ],
        "examples": [
          "New recruits undergo three weeks of rigorous training."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tuyển dụng, chiêu mộ nhân tài"
        ],
        "examples": [
          "The agency specializes in recruiting senior technology executives."
        ]
      }
    ]
  },
  {
    "word": "train",
    "ipa": "/treɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đoàn tàu hỏa, xe lửa"
        ],
        "examples": [
          "The commuter train arrives every fifteen minutes."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đào tạo, huấn luyện nhân viên"
        ],
        "examples": [
          "Senior engineers train junior staff on safety compliance."
        ]
      }
    ]
  },
  {
    "word": "host",
    "ipa": "/həʊst/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chủ nhà, người chủ trì chương trình/sự kiện"
        ],
        "examples": [
          "Our host greeted all international attendees warmly."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chủ trì, đăng cai tổ chức sự kiện"
        ],
        "examples": [
          "Tokyo will host the annual global technology summit next year."
        ]
      }
    ]
  },
  {
    "word": "feature",
    "ipa": "/ˈfiːtʃə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đặc điểm, tính năng sản phẩm"
        ],
        "examples": [
          "A notable feature of this software is its offline lookup."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "có đặc tính nổi bật là, bao gồm"
        ],
        "examples": [
          "The new luxury sedan features voice-controlled navigation."
        ]
      }
    ]
  },
  {
    "word": "function",
    "ipa": "/ˈfʌŋkʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chức năng, công dụng",
          "buổi tiệc/sự kiện trọng thể"
        ],
        "examples": [
          "The main function of this valve is to regulate pressure.",
          "We attended a corporate dinner function last night."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hoạt động, vận hành ổn định"
        ],
        "examples": [
          "The cooling system is functioning normally after the inspection."
        ]
      }
    ]
  },
  {
    "word": "form",
    "ipa": "/fɔːm/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mẫu đơn, tờ khai",
          "hình thức, dạng thức"
        ],
        "examples": [
          "Please fill out the reimbursement claim form."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thành lập, hình thành liên minh/công ty"
        ],
        "examples": [
          "The two enterprises agreed to form a strategic partnership."
        ]
      }
    ]
  },
  {
    "word": "file",
    "ipa": "/faɪl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tập tin điện tử, hồ sơ lưu trữ tài liệu"
        ],
        "examples": [
          "Keep all confidential client files in an encrypted folder."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nộp hồ sơ, đệ trình đơn từ",
          "sắp xếp cất vào hồ sơ"
        ],
        "examples": [
          "The attorney filed a motion with the court.",
          "Please file these receipts under travel expenses."
        ]
      }
    ]
  },
  {
    "word": "detail",
    "ipa": "/ˈdiːteɪl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chi tiết, tiểu tiết cụ thể"
        ],
        "examples": [
          "The brochure contains further details regarding warranty coverage."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "trình bày chi tiết, liệt kê cặn kẽ"
        ],
        "examples": [
          "The appendix details all proposed capital expenditures."
        ]
      }
    ]
  },
  {
    "word": "contact",
    "ipa": "/ˈkɒntækt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự liên lạc",
          "đầu mối liên hệ, người quen"
        ],
        "examples": [
          "He maintains valuable business contacts in Southeast Asia."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "liên hệ, liên lạc qua điện thoại/email"
        ],
        "examples": [
          "Do not hesitate to contact our customer support desk if you need assistance."
        ]
      }
    ]
  },
  {
    "word": "transfer",
    "ipa": "/trænsˈfɜː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự chuyển giao, chuyển nhượng",
          "chuyển khoản tiền tệ",
          "sự thuyên chuyển công tác"
        ],
        "examples": [
          "The wire transfer was completed within two business hours.",
          "She requested a transfer to the London regional office."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chuyển giao",
          "chuyển tiền tài khoản",
          "thuyên chuyển nhân viên"
        ],
        "examples": [
          "Funds were transferred directly to your checking account."
        ]
      }
    ]
  },
  {
    "word": "transport",
    "ipa": "/ˈtrænspɔːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "phương tiện chuyên chở, ngành giao thông vận tải"
        ],
        "examples": [
          "Public transport in this metropolitan area is efficient and affordable."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "vận chuyển, chuyên chở hàng hóa/hành khách"
        ],
        "examples": [
          "Raw materials are transported by rail from the mine to the refinery."
        ]
      }
    ]
  },
  {
    "word": "service",
    "ipa": "/ˈsɜːvɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "dịch vụ, sự phục vụ khách hàng"
        ],
        "examples": [
          "Customer service is our highest corporate priority."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bảo dưỡng, bảo trì máy móc/xe cộ"
        ],
        "examples": [
          "All company vehicles are serviced regularly every six months."
        ]
      }
    ]
  },
  {
    "word": "supply",
    "ipa": "/səˈplaɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nguồn cung ứng, đồ dùng vật tư văn phòng"
        ],
        "examples": [
          "We keep an inventory of essential office supplies in the storage room."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cung cấp, tiếp tế hàng hóa/nguyên liệu"
        ],
        "examples": [
          "A local vendor supplies all our cafeteria produce."
        ]
      }
    ]
  },
  {
    "word": "demand",
    "ipa": "/dɪˈmɑːnd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhu cầu tiêu thụ",
          "sự đòi hỏi mạnh mẽ"
        ],
        "examples": [
          "There is a growing consumer demand for energy-efficient appliances."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đòi hỏi, yêu cầu quyết liệt"
        ],
        "examples": [
          "Union representatives demanded higher overtime wages."
        ]
      }
    ]
  },
  {
    "word": "need",
    "ipa": "/niːd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhu cầu thiết yếu, sự cần thiết"
        ],
        "examples": [
          "Our priority is satisfying the immediate needs of clients."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cần, cần thiết phải có"
        ],
        "examples": [
          "We need additional information before approving the loan."
        ]
      }
    ]
  },
  {
    "word": "claim",
    "ipa": "/kleɪm/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "yêu cầu bồi thường bảo hiểm",
          "sự khiếu nại, tuyên bố xác nhận"
        ],
        "examples": [
          "Submit your insurance claim along with doctor receipts."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "yêu cầu bồi thường",
          "tuyên bố, khẳng định"
        ],
        "examples": [
          "Passengers may claim compensation for canceled flights."
        ]
      }
    ]
  },
  {
    "word": "bill",
    "ipa": "/bɪl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hóa đơn thanh toán",
          "dự luật pháp lý",
          "tiền giấy"
        ],
        "examples": [
          "Electricity bills must be settled by the 25th of the month."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gửi hóa đơn tính tiền, lập hóa đơn"
        ],
        "examples": [
          "You will be billed automatically at the end of each billing cycle."
        ]
      }
    ]
  },
  {
    "word": "invoice",
    "ipa": "/ˈɪnvɔɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hóa đơn thương mại giao hàng"
        ],
        "examples": [
          "Payment terms are 30 days from the date of the invoice."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xuất hóa đơn cho khách"
        ],
        "examples": [
          "The vendor invoiced us for the delivered materials."
        ]
      }
    ]
  },
  {
    "word": "interview",
    "ipa": "/ˈɪntəvjuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "buổi phỏng vấn tuyển dụng",
          "cuộc phỏng vấn báo chí"
        ],
        "examples": [
          "She performed exceptionally well in the second-round interview."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "phỏng vấn ứng viên"
        ],
        "examples": [
          "The hiring panel will interview eight shortlisted candidates."
        ]
      }
    ]
  },
  {
    "word": "position",
    "ipa": "/pəˈzɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "vị trí công việc, chức vụ",
          "vị trí địa lý, tư thế",
          "lập trường quan điểm"
        ],
        "examples": [
          "He applied for the senior marketing manager position.",
          "The firm adopted a competitive market position."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "định vị sản phẩm/thương hiệu",
          "đặt vào vị trí"
        ],
        "examples": [
          "The agency positioned the brand as an affordable luxury."
        ]
      }
    ]
  },
  {
    "word": "staff",
    "ipa": "/stɑːf/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đội ngũ nhân viên, tập thể cán bộ"
        ],
        "examples": [
          "Our medical staff is available around the clock."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bố trí nhân sự, cung cấp nhân lực"
        ],
        "examples": [
          "The customer call center is fully staffed 24/7."
        ]
      }
    ]
  },
  {
    "word": "fire",
    "ipa": "/ˈfaɪə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ngọn lửa, vụ cháy hỏa hoạn"
        ],
        "examples": [
          "A fire drill is conducted biannually in the office complex."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sa thải nhân viên vi phạm",
          "bắn súng"
        ],
        "examples": [
          "Management fired the rogue employee for gross misconduct."
        ]
      }
    ]
  },
  {
    "word": "raise",
    "ipa": "/reɪz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự tăng lương, khoản tăng lương"
        ],
        "examples": [
          "Employees who surpass quotas will receive a pay raise."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nâng cao, gia tăng",
          "gây quỹ, huy động vốn",
          "nêu ra vấn đề"
        ],
        "examples": [
          "The company plans to raise prices next month.",
          "The startup raised five million dollars in seed capital.",
          "She raised valid concerns during the meeting."
        ]
      }
    ]
  },
  {
    "word": "rise",
    "ipa": "/raɪz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự gia tăng, sự đi lên"
        ],
        "examples": [
          "A steady rise in consumer confidence was reported."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tăng lên, mọc lên, nổi dậy"
        ],
        "examples": [
          "Operating profits rose by 8% over the previous period."
        ]
      }
    ]
  },
  {
    "word": "leave",
    "ipa": "/liːv/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kỳ nghỉ phép, sự cho phép vắng mặt"
        ],
        "examples": [
          "She is currently on maternity leave.",
          "Staff are entitled to twenty days of paid annual leave."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "rời đi, khởi hành",
          "để lại, bỏ quên"
        ],
        "examples": [
          "The train leaves at 7:15 AM sharp.",
          "Please leave your feedback in the suggestion box."
        ]
      }
    ]
  },
  {
    "word": "shift",
    "ipa": "/ʃɪft/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ca làm việc",
          "sự dịch chuyển, thay đổi xu hướng"
        ],
        "examples": [
          "Factory technicians work in eight-hour rotating shifts.",
          "We observed a significant shift in consumer preferences."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "dịch chuyển, thay đổi trọng tâm"
        ],
        "examples": [
          "The company shifted its strategic focus toward renewable energy."
        ]
      }
    ]
  },
  {
    "word": "benefit",
    "ipa": "/ˈbenɪfɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lợi ích, phúc lợi lao động (bảo hiểm, hưu trí...)"
        ],
        "examples": [
          "The employment package includes comprehensive health benefits."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "được hưởng lợi từ",
          "mang lại lợi ích cho"
        ],
        "examples": [
          "Small business owners will benefit from the new tax reduction."
        ]
      }
    ]
  },
  {
    "word": "check",
    "ipa": "/tʃek/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự kiểm tra, xem xét",
          "tấm séc ngân hàng",
          "hóa đơn thanh toán tại quán ăn"
        ],
        "examples": [
          "Routine safety checks are performed every morning.",
          "Please pay by credit card or personal check."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "kiểm tra, rà soát lại",
          "ký gửi hành lý (check luggage)"
        ],
        "examples": [
          "Check the accuracy of all figures before submitting the spreadsheet.",
          "Passengers must check their oversized bags at the ticket counter."
        ]
      }
    ]
  },
  {
    "word": "balance",
    "ipa": "/ˈbæləns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "số dư tài khoản ngân hàng",
          "sự cân bằng, trạng thái cân bằng"
        ],
        "examples": [
          "Your remaining account balance is displayed on the screen.",
          "Maintaining a healthy work-life balance is essential."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cân bằng, quyết toán sổ sách kế toán"
        ],
        "examples": [
          "The accountant worked late to balance the annual ledger."
        ]
      }
    ]
  },
  {
    "word": "account",
    "ipa": "/əˈkaʊnt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tài khoản ngân hàng/dịch vụ",
          "khách hàng thân thiết",
          "lời giải trình, bản tường trình"
        ],
        "examples": [
          "He opened a corporate checking account yesterday.",
          "She handles several major corporate accounts."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chiếm tỷ lệ (account for)",
          "giải trình, chịu trách nhiệm cho (account for)"
        ],
        "examples": [
          "Digital sales account for 60% of total revenue.",
          "You must account for every expenditure during the trip."
        ]
      }
    ]
  },
  {
    "word": "credit",
    "ipa": "/ˈkredɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tín dụng, uy tín vay mượn",
          "sự công nhận, tán dương"
        ],
        "examples": [
          "The bank approved a substantial line of credit for the business.",
          "Give credit to the engineering team for their diligent work."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ghi có vào tài khoản",
          "công nhận đóng góp của ai"
        ],
        "examples": [
          "The refund amount will be credited to your credit card account."
        ]
      }
    ]
  },
  {
    "word": "debit",
    "ipa": "/ˈdebɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản ghi nợ, số tiền trừ khỏi tài khoản"
        ],
        "examples": [
          "All monthly debits are listed in the account statement."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ghi nợ, trừ tiền khỏi tài khoản"
        ],
        "examples": [
          "The subscription fee is debited automatically every month."
        ]
      }
    ]
  },
  {
    "word": "loan",
    "ipa": "/ləʊn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản vay ngân hàng"
        ],
        "examples": [
          "They applied for a commercial business loan."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cho vay mượn"
        ],
        "examples": [
          "The foundation loaned money to promising local cooperatives."
        ]
      }
    ]
  },
  {
    "word": "stock",
    "ipa": "/stɒk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cổ phiếu chứng khoán",
          "hàng tồn kho, nguồn hàng dự trữ"
        ],
        "examples": [
          "The company's stock rose 5% following the announcement.",
          "We have this popular model in stock."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tích trữ, nhập hàng vào kho/quầy"
        ],
        "examples": [
          "The department store stocks a diverse range of imported cosmetics."
        ]
      }
    ]
  },
  {
    "word": "share",
    "ipa": "/ʃeə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cổ phần, cổ phiếu",
          "phần chia sẻ, thị phần (market share)"
        ],
        "examples": [
          "Our market share expanded by four percentage points.",
          "He bought 500 shares in the tech conglomerate."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chia sẻ thông tin",
          "dùng chung, phân chia"
        ],
        "examples": [
          "Colleagues shared their insights during the retrospective meeting."
        ]
      }
    ]
  },
  {
    "word": "yield",
    "ipa": "/jiːld/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lợi suất tài chính",
          "sản lượng thu hoạch nông sản/công nghiệp"
        ],
        "examples": [
          "The treasury bond yields an attractive 4.8% annual return.",
          "Crop yields decreased due to the prolonged summer drought."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "mang lại lợi nhuận/kết quả",
          "nhượng bộ, chịu thua"
        ],
        "examples": [
          "The aggressive marketing campaign yielded immediate sales gains."
        ]
      }
    ]
  },
  {
    "word": "audit",
    "ipa": "/ˈɔːdɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc kiểm toán tài chính sổ sách độc lập"
        ],
        "examples": [
          "The annual audit revealed strict compliance with accounting guidelines."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "kiểm toán sổ sách tài chính",
          "dự thính khóa học"
        ],
        "examples": [
          "An independent accounting firm audits our books every winter."
        ]
      }
    ]
  },
  {
    "word": "sample",
    "ipa": "/ˈsɑːmpl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mẫu thử sản phẩm, vật mẫu đại diện"
        ],
        "examples": [
          "Free perfume samples were distributed to shoppers."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "dùng thử mẫu, nếm thử",
          "lấy mẫu kiểm nghiệm"
        ],
        "examples": [
          "Attendees sampled various specialty cheeses at the expo."
        ]
      }
    ]
  },
  {
    "word": "bargain",
    "ipa": "/ˈbɑːɡɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "món hời, hàng giá rẻ chất lượng tốt",
          "sự thỏa thuận mua bán"
        ],
        "examples": [
          "At that promotional price, the luxury laptop is a real bargain."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "mặc cả giá, thương lượng điều kiện"
        ],
        "examples": [
          "Union delegates bargained for improved working conditions."
        ]
      }
    ]
  },
  {
    "word": "damage",
    "ipa": "/ˈdæmɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự hư hại, tổn thất vật chất",
          "tiền bồi thường thiệt hại (damages)"
        ],
        "examples": [
          "Inspect the package for physical damage upon arrival."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "làm hỏng hóc, gây thiệt hại"
        ],
        "examples": [
          "Rough transit damaged several fragile electronic components."
        ]
      }
    ]
  },
  {
    "word": "repair",
    "ipa": "/rɪˈpeə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "việc sửa chữa, chỗ sửa chữa"
        ],
        "examples": [
          "The office printer is undergoing emergency repairs."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sửa chữa máy móc/thiết bị"
        ],
        "examples": [
          "A certified technician arrived promptly to repair the elevator."
        ]
      }
    ]
  },
  {
    "word": "install",
    "ipa": "/ɪnˈstɔːl/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cài đặt phần mềm",
          "lắp đặt thiết bị máy móc"
        ],
        "examples": [
          "The IT team will install the new firewall software tonight."
        ]
      }
    ]
  },
  {
    "word": "upgrade",
    "ipa": "/ˌʌpˈɡreɪd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự nâng cấp phiên bản/phần cứng, hạng ghế cao hơn"
        ],
        "examples": [
          "We received a complimentary first-class upgrade on the flight."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nâng cấp hệ thống, thăng hạng"
        ],
        "examples": [
          "Management decided to upgrade all office desktop computers."
        ]
      }
    ]
  },
  {
    "word": "update",
    "ipa": "/ˌʌpˈdeɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản cập nhật tin tức/phần mềm mới nhất"
        ],
        "examples": [
          "The director gave a brief update on the merger progress."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cập nhật dữ liệu, hiện đại hóa"
        ],
        "examples": [
          "Please update your contact phone number in the employee directory."
        ]
      }
    ]
  },
  {
    "word": "replace",
    "ipa": "/rɪˈpleɪs/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thay thế linh kiện/nhân sự",
          "đặt lại chỗ cũ"
        ],
        "examples": [
          "We must replace the toner cartridge before printing the contract."
        ]
      }
    ]
  },
  {
    "word": "spare",
    "ipa": "/speə/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "dự phòng, để dành khi khẩn cấp",
          "thừa thãi, rảnh rỗi"
        ],
        "examples": [
          "Do you keep a spare key to the conference room in the drawer?"
        ]
      },
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "phụ tùng dự phòng"
        ],
        "examples": [
          "The warehouse keeps an inventory of essential spares."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "dành thời gian cho ai",
          "tiết kiệm, dung thứ"
        ],
        "examples": [
          "Could you spare five minutes to review this draft?"
        ]
      }
    ]
  },
  {
    "word": "guide",
    "ipa": "/ɡaɪd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sách cẩm nang chỉ dẫn",
          "người hướng dẫn viên"
        ],
        "examples": [
          "Refer to the user guide for installation instructions."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chỉ đường, dẫn dắt, hướng dẫn"
        ],
        "examples": [
          "The mentor guided the trainee through the compliance checklist."
        ]
      }
    ]
  },
  {
    "word": "plant",
    "ipa": "/plɑːnt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà máy xí nghiệp sản xuất công nghiệp",
          "cây cối, thực vật"
        ],
        "examples": [
          "The automobile assembly plant employs over 3,000 workers."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gieo trồng, đặt để vững chắc"
        ],
        "examples": [
          "Volunteers planted trees around the corporate campus."
        ]
      }
    ]
  },
  {
    "word": "lease",
    "ipa": "/liːs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hợp đồng thuê mặt bằng/văn phòng dài hạn"
        ],
        "examples": [
          "The commercial office lease will expire at the end of December."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cho thuê hoặc đi thuê mặt bằng"
        ],
        "examples": [
          "The company leases two floors in the downtown financial tower."
        ]
      }
    ]
  },
  {
    "word": "rent",
    "ipa": "/rent/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền thuê nhà, văn phòng hàng tháng"
        ],
        "examples": [
          "Office rent is due on the first day of each calendar month."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thuê hoặc cho thuê tài sản ngắn/dài hạn"
        ],
        "examples": [
          "We decided to rent an audiovisual projector for the conference."
        ]
      }
    ]
  },
  {
    "word": "book",
    "ipa": "/bʊk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuốn sách, sổ sách ghi chép kế toán"
        ],
        "examples": [
          "The auditor examined the accounting books."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đặt trước vé, phòng khách sạn, chỗ ngồi"
        ],
        "examples": [
          "I booked two round-trip flight tickets to Singapore yesterday."
        ]
      }
    ]
  },
  {
    "word": "commute",
    "ipa": "/kəˈmjuːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "quãng đường đi lại đều đặn hàng ngày từ nhà đến cơ quan"
        ],
        "examples": [
          "Her morning commute takes approximately forty-five minutes."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đi làm, đi lại hàng ngày giữa nhà và chỗ làm"
        ],
        "examples": [
          "Thousands of suburban professionals commute by express train daily."
        ]
      }
    ]
  },
  {
    "word": "board",
    "ipa": "/bɔːd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ban giám đốc điều hành (board of directors)",
          "tấm bảng thông tin"
        ],
        "examples": [
          "The board of directors unanimously approved the merger proposal."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lên tàu, máy bay, xe buýt"
        ],
        "examples": [
          "Passengers may board the aircraft through gate 12."
        ]
      }
    ]
  },
  {
    "word": "meet",
    "ipa": "/miːt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gặp gỡ trao đổi",
          "đáp ứng tiêu chuẩn, thỏa mãn yêu cầu, kịp hạn chót (meet deadline)"
        ],
        "examples": [
          "We met the clients at their regional headquarters.",
          "The candidate easily meets all our professional qualifications.",
          "We worked overtime to meet the project deadline."
        ]
      }
    ]
  },
  {
    "word": "call",
    "ipa": "/kɔːl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc gọi điện thoại",
          "sự kêu gọi, quyết định"
        ],
        "examples": [
          "I received a phone call from the regional director."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gọi điện thoại",
          "triệu tập cuộc họp (call a meeting)"
        ],
        "examples": [
          "The committee chair called a special meeting to address the crisis."
        ]
      }
    ]
  },
  {
    "word": "vote",
    "ipa": "/vəʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lá phiếu bầu cử, sự biểu quyết"
        ],
        "examples": [
          "The resolution passed with twenty votes in favor."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bỏ phiếu, biểu quyết thông qua"
        ],
        "examples": [
          "Shareholders voted to approve the dividend distribution plan."
        ]
      }
    ]
  },
  {
    "word": "chair",
    "ipa": "/tʃeə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chủ tọa cuộc họp, chủ tịch hội đồng",
          "chiếc ghế"
        ],
        "examples": [
          "The chair opened the annual shareholder assembly at 9:00 AM."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chủ trì, điều hành cuộc họp"
        ],
        "examples": [
          "Dr. Harrison will chair the upcoming symposium on artificial intelligence."
        ]
      }
    ]
  },
  {
    "word": "partner",
    "ipa": "/ˈpɑːtnə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đối tác kinh doanh, cộng sự"
        ],
        "examples": [
          "Our logistics partner ensures reliable nationwide deliveries."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hợp tác kinh doanh, liên kết với"
        ],
        "examples": [
          "We partnered with a prominent European university for research."
        ]
      }
    ]
  },
  {
    "word": "merge",
    "ipa": "/mɜːdʒ/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sáp nhập, hợp nhất doanh nghiệp/dữ liệu"
        ],
        "examples": [
          "The two regional carriers decided to merge into a single airline."
        ]
      }
    ]
  },
  {
    "word": "firm",
    "ipa": "/fɜːm/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "công ty dịch vụ chuyên nghiệp (luật, kế toán, tư vấn)"
        ],
        "examples": [
          "She was hired by a renowned international accounting firm."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "vững chắc, kiên quyết, dứt khoát"
        ],
        "examples": [
          "The management maintained a firm commitment to workplace safety."
        ]
      }
    ]
  },
  {
    "word": "secure",
    "ipa": "/sɪˈkjʊə/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "an toàn, được bảo vệ cẩn mật",
          "chắc chắn"
        ],
        "examples": [
          "Our server ensures secure credit card transactions."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giành được, đạt được hợp đồng",
          "bảo vệ an toàn, buộc chặt"
        ],
        "examples": [
          "The sales representative secured a lucrative long-term contract."
        ]
      }
    ]
  },
  {
    "word": "breach",
    "ipa": "/briːtʃ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự vi phạm hợp đồng",
          "vụ rò rỉ an ninh dữ liệu (security breach)"
        ],
        "examples": [
          "The leaked email constituted a serious breach of confidentiality."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "vi phạm thỏa thuận, chọc thủng phòng thủ"
        ],
        "examples": [
          "The supplier breached the delivery terms specified in clause 5."
        ]
      }
    ]
  },
  {
    "word": "prompt",
    "ipa": "/prɒmpt/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "nhanh chóng, tức thì, đúng giờ"
        ],
        "examples": [
          "Thank you for your prompt reply to our inquiry."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thúc giục, xui khiến, gây ra"
        ],
        "examples": [
          "Rising fuel prices prompted the airline to adjust surcharge rates."
        ]
      }
    ]
  },
  {
    "word": "concern",
    "ipa": "/kənˈsɜːn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mối lo ngại, sự bận tâm",
          "doanh nghiệp kinh doanh"
        ],
        "examples": [
          "Residents voiced environmental concerns about the factory expansion."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "liên quan đến",
          "làm cho lo lắng"
        ],
        "examples": [
          "The new safety regulation concerns all production floor personnel."
        ]
      }
    ]
  },
  {
    "word": "experience",
    "ipa": "/ɪkˈspɪəriəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kinh nghiệm làm việc",
          "trải nghiệm thực tế"
        ],
        "examples": [
          "Applicants must possess at least three years of managerial experience."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "trải qua, gặp phải tình huống"
        ],
        "examples": [
          "Our regional branch experienced unprecedented growth last quarter."
        ]
      }
    ]
  },
  {
    "word": "impact",
    "ipa": "/ˈɪmpækt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự tác động, ảnh hưởng mạnh mẽ"
        ],
        "examples": [
          "The economic slowdown had a noticeable impact on consumer spending."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tác động đến, ảnh hưởng tới"
        ],
        "examples": [
          "Supply chain bottlenecks impacted delivery times nationwide."
        ]
      }
    ]
  },
  {
    "word": "influence",
    "ipa": "/ˈɪnfluəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tầm ảnh hưởng, uy thế"
        ],
        "examples": [
          "Her advice exercised a major influence on the board's decision."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ảnh hưởng đến, chi phối"
        ],
        "examples": [
          "Market trends heavily influence our quarterly product strategy."
        ]
      }
    ]
  },
  {
    "word": "focus",
    "ipa": "/ˈfəʊkəs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "trọng tâm, tiêu điểm chú ý"
        ],
        "examples": [
          "The primary focus of this workshop is enhancing customer engagement."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tập trung chú ý vào điều gì"
        ],
        "examples": [
          "We must focus our resources on expanding online distribution."
        ]
      }
    ]
  },
  {
    "word": "aim",
    "ipa": "/eɪm/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mục tiêu, mục đích hướng đến"
        ],
        "examples": [
          "The aim of the new policy is to reduce workplace absenteeism."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nhắm tới, đặt mục tiêu"
        ],
        "examples": [
          "The campaign aims to attract environmentally conscious millennials."
        ]
      }
    ]
  },
  {
    "word": "display",
    "ipa": "/dɪˈspleɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "gian trưng bày hàng mẫu",
          "màn hình hiển thị"
        ],
        "examples": [
          "The new product line was featured in an eye-catching window display."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "trưng bày, triển lãm, hiển thị"
        ],
        "examples": [
          "Certified organic certificates are displayed clearly at the entrance."
        ]
      }
    ]
  },
  {
    "word": "support",
    "ipa": "/səˈpɔːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự hỗ trợ kỹ thuật/khách hàng",
          "sự ủng hộ giúp đỡ"
        ],
        "examples": [
          "Contact technical support if the device fails to restart."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hỗ trợ, giúp đỡ, ủng hộ"
        ],
        "examples": [
          "The management board fully supports the proposed restructuring."
        ]
      }
    ]
  },
  {
    "word": "help",
    "ipa": "/help/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự giúp đỡ, trợ giúp"
        ],
        "examples": [
          "Thank you very much for your kind help during the conference."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giúp đỡ, trợ lực"
        ],
        "examples": [
          "The assistant helped the speaker set up the projection screen."
        ]
      }
    ]
  },
  {
    "word": "work",
    "ipa": "/wɜːk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "công việc, việc làm",
          "tác phẩm, công trình"
        ],
        "examples": [
          "She arrived at work early to finalize the quarterly review."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "làm việc, lao động",
          "hoạt động, vận hành tốt"
        ],
        "examples": [
          "He works in the human resources department.",
          "The automated backup system works seamlessly."
        ]
      }
    ]
  },
  {
    "word": "pay",
    "ipa": "/peɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền lương, thù lao chi trả"
        ],
        "examples": [
          "Employees received equal pay for equal work."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thanh toán tiền, chi trả",
          "dành sự chú ý (pay attention)"
        ],
        "examples": [
          "You can pay invoices by electronic wire transfer.",
          "Please pay close attention to the safety briefing."
        ]
      }
    ]
  },
  {
    "word": "visit",
    "ipa": "/ˈvɪzɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chuyến thăm quan, chuyến công tác"
        ],
        "examples": [
          "The foreign delegation concluded a productive three-day visit."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đến thăm, ghé thăm trang web/cơ sở"
        ],
        "examples": [
          "Prospective investors visited our advanced manufacturing facility."
        ]
      }
    ]
  },
  {
    "word": "stay",
    "ipa": "/steɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thời gian lưu trú tại khách sạn/địa phương"
        ],
        "examples": [
          "We hope you enjoyed your stay at the Grand Peninsula Hotel."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ở lại, lưu trú",
          "giữ nguyên trạng thái (stay competitive)"
        ],
        "examples": [
          "The executive stayed at a hotel near the convention center.",
          "Firms must innovate continuously to stay competitive."
        ]
      }
    ]
  },
  {
    "word": "travel",
    "ipa": "/ˈtrævl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chuyến đi, ngành du lịch/công tác"
        ],
        "examples": [
          "All corporate travel expenses must be pre-approved by finance."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đi lại, di chuyển, đi công tác"
        ],
        "examples": [
          "Our sales representatives travel frequently across the region."
        ]
      }
    ]
  },
  {
    "word": "dispute",
    "ipa": "/dɪˈspjuːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc tranh chấp, bất đồng hợp đồng"
        ],
        "examples": [
          "The legal dispute between the partners was resolved through arbitration."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tranh chấp, phản đối tính xác thực của hóa đơn"
        ],
        "examples": [
          "The client disputed several unexpected charges on the final bill."
        ]
      }
    ]
  },
  {
    "word": "challenge",
    "ipa": "/ˈtʃælɪndʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thử thách cam go, nhiệm vụ khó khăn"
        ],
        "examples": [
          "Rising material costs present a significant challenge for builders."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thách thức, nghi ngờ tính đúng đắn"
        ],
        "examples": [
          "The competitor challenged the patent in federal district court."
        ]
      }
    ]
  },
  {
    "word": "risk",
    "ipa": "/rɪsk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "rủi ro, nguy cơ tổn thất tài chính"
        ],
        "examples": [
          "Diversification helps investors mitigate portfolio risk."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "liều lĩnh mạo hiểm"
        ],
        "examples": [
          "No executive wants to risk company reputation over cutting corners."
        ]
      }
    ]
  },
  {
    "word": "guarantee",
    "ipa": "/ˌɡærənˈtiː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự bảo đảm cam kết, giấy cam đoan"
        ],
        "examples": [
          "All electronics come with a two-year manufacturer guarantee."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cam đoan, bảo đảm chất lượng/thời hạn"
        ],
        "examples": [
          "We guarantee delivery within three working days."
        ]
      }
    ]
  },
  {
    "word": "note",
    "ipa": "/nəʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ghi chú, lời nhắc nhở ngắn",
          "tiền giấy"
        ],
        "examples": [
          "Leave a note on the bulletin board for incoming shifts."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ghi nhớ, lưu ý rằng"
        ],
        "examples": [
          "Please note that the office will be closed on official holidays."
        ]
      }
    ]
  },
  {
    "word": "track",
    "ipa": "/træk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đường ray, đường chạy",
          "tiến độ tiến triển (on track)"
        ],
        "examples": [
          "The construction timeline remains strictly on track."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "theo dõi lộ trình kiện hàng/tiến độ"
        ],
        "examples": [
          "Customers can track their delivery status in real time online."
        ]
      }
    ]
  },
  {
    "word": "step",
    "ipa": "/step/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bước tiến hành trong quy trình",
          "bậc thang"
        ],
        "examples": [
          "The first step in applying is submitting an updated resume."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bước đi",
          "rút lui, từ chức (step down)"
        ],
        "examples": [
          "The founder decided to step down as CEO after twenty years."
        ]
      }
    ]
  },
  {
    "word": "limit",
    "ipa": "/ˈlɪmɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giới hạn, hạn mức tối đa"
        ],
        "examples": [
          "The credit card has a $5,000 monthly spending limit."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hạn chế, giới hạn phạm vi"
        ],
        "examples": [
          "We must limit expenditure on non-essential travel."
        ]
      }
    ]
  },
  {
    "word": "rank",
    "ipa": "/ræŋk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cấp bậc, thứ hạng vị trí trong tổ chức"
        ],
        "examples": [
          "He rose through the managerial ranks rapidly."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xếp hạng, đứng thứ bậc"
        ],
        "examples": [
          "Our university ranks among the top twenty worldwide for business."
        ]
      }
    ]
  },
  {
    "word": "list",
    "ipa": "/lɪst/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "danh sách liệt kê"
        ],
        "examples": [
          "Refer to the enclosed list of approved equipment vendors."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "liệt kê vào danh sách",
          "niêm yết cổ phiếu trên sàn"
        ],
        "examples": [
          "All candidate names are listed alphabetically in the program."
        ]
      }
    ]
  },
  {
    "word": "chart",
    "ipa": "/tʃɑːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "biểu đồ, đồ thị số liệu"
        ],
        "examples": [
          "The organizational chart outlines departmental reporting lines."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "vạch ra phương hướng, lập biểu đồ"
        ],
        "examples": [
          "The strategic planning committee charted a path for digital transformation."
        ]
      }
    ]
  },
  {
    "word": "brief",
    "ipa": "/briːf/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "ngắn gọn, vắn tắt"
        ],
        "examples": [
          "The CEO gave a brief introductory speech at the kickoff."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tóm tắt chỉ dẫn nhiệm vụ cho ai"
        ],
        "examples": [
          "The project manager briefed the team on client requirements."
        ]
      },
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản tóm tắt chỉ thị ngắn gọn"
        ],
        "examples": [
          "Read the project brief carefully before commencing design work."
        ]
      }
    ]
  },
  {
    "word": "applicant",
    "ipa": "/ˈæplɪkənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người nộp đơn xin việc, ứng viên ứng tuyển"
        ],
        "examples": [
          "Over 200 applicants applied for the administrative assistant vacancy."
        ]
      }
    ]
  },
  {
    "word": "application",
    "ipa": "/ˌæplɪˈkeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đơn xin việc, hồ sơ dự tuyển",
          "ứng dụng phần mềm",
          "sự áp dụng thực tiễn"
        ],
        "examples": [
          "Please submit your employment application online.",
          "This mobile application streamlines warehouse inventory management."
        ]
      }
    ]
  },
  {
    "word": "apply",
    "ipa": "/əˈplaɪ/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nộp đơn xin việc/học bổng (apply for)",
          "áp dụng chính sách/quy định (apply to)"
        ],
        "examples": [
          "She decided to apply for the senior marketing manager vacancy.",
          "These building safety standards apply to all commercial properties."
        ]
      }
    ]
  },
  {
    "word": "candidate",
    "ipa": "/ˈkændɪdət/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ứng viên sáng giá, người dự tuyển"
        ],
        "examples": [
          "The selection committee shortlisted four outstanding candidates."
        ]
      }
    ]
  },
  {
    "word": "resume",
    "ipa": "/ˈrezjuːmeɪ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hồ sơ lý lịch, bản lý lịch trích ngang, CV"
        ],
        "examples": [
          "Attach an updated resume and two professional references."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tiếp tục lại sau khi tạm dừng (resume work/negotiations)"
        ],
        "examples": [
          "The board agreed to resume talks after the weekend recess."
        ]
      }
    ]
  },
  {
    "word": "qualification",
    "ipa": "/ˌkwɒlɪfɪˈkeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "văn bằng, chứng chỉ năng lực chuyên môn",
          "điều kiện tiêu chuẩn đáp ứng"
        ],
        "examples": [
          "Do you possess the necessary qualifications for this executive position?"
        ]
      }
    ]
  },
  {
    "word": "qualify",
    "ipa": "/ˈkwɒlɪfaɪ/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đủ tiêu chuẩn, đủ điều kiện tham gia/hưởng quyền lợi"
        ],
        "examples": [
          "Employees qualify for health coverage after three consecutive months."
        ]
      }
    ]
  },
  {
    "word": "qualified",
    "ipa": "/ˈkwɒlɪfaɪd/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "đủ năng lực, có trình độ chuyên môn cao"
        ],
        "examples": [
          "We are seeking highly qualified candidates in data analytics."
        ]
      }
    ]
  },
  {
    "word": "vacancy",
    "ipa": "/ˈveɪkənsi/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "vị trí việc làm còn trống",
          "phòng khách sạn còn trống"
        ],
        "examples": [
          "The company announced two vacancies in the accounting division."
        ]
      }
    ]
  },
  {
    "word": "vacant",
    "ipa": "/ˈveɪkənt/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "còn trống, chưa có người đảm nhiệm/ở"
        ],
        "examples": [
          "The desk has remained vacant since his recent retirement."
        ]
      }
    ]
  },
  {
    "word": "personnel",
    "ipa": "/ˌpɜːsəˈnel/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhân sự, tập thể công nhân viên",
          "phòng tổ chức cán bộ"
        ],
        "examples": [
          "Only authorized maintenance personnel may enter this laboratory."
        ]
      }
    ]
  },
  {
    "word": "employee",
    "ipa": "/ɪmˈplɔɪiː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhân viên, người làm công ăn lương"
        ],
        "examples": [
          "The enterprise employs over 5,000 full-time employees."
        ]
      }
    ]
  },
  {
    "word": "employer",
    "ipa": "/ɪmˈplɔɪə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người sử dụng lao động, công ty tuyển dụng"
        ],
        "examples": [
          "As an equal opportunity employer, we encourage diverse applicants."
        ]
      }
    ]
  },
  {
    "word": "employment",
    "ipa": "/ɪmˈplɔɪmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "việc làm, sự tuyển dụng lao động"
        ],
        "examples": [
          "The national unemployment rate dropped as tech employment rose."
        ]
      }
    ]
  },
  {
    "word": "colleague",
    "ipa": "/ˈkɒliːɡ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đồng nghiệp cơ quan"
        ],
        "examples": [
          "She collaborated closely with colleagues from marketing and legal."
        ]
      }
    ]
  },
  {
    "word": "coworker",
    "ipa": "/ˈkəʊwɜːkə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bạn cùng làm việc, đồng nghiệp"
        ],
        "examples": [
          "He was well respected by his coworkers for his strong work ethic."
        ]
      }
    ]
  },
  {
    "word": "supervisor",
    "ipa": "/ˈsuːpəvaɪzə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người giám sát, quản đốc trực tiếp"
        ],
        "examples": [
          "Report any immediate safety hazard to your shift supervisor."
        ]
      }
    ]
  },
  {
    "word": "supervise",
    "ipa": "/ˈsuːpəvaɪz/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giám sát, chỉ đạo công việc"
        ],
        "examples": [
          "The director supervises a multidisciplinary team of thirty specialists."
        ]
      }
    ]
  },
  {
    "word": "executive",
    "ipa": "/ɪɡˈzekjətɪv/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giám đốc điều hành, ủy viên quản trị cấp cao"
        ],
        "examples": [
          "Top company executives gathered for an emergency strategy session."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "thuộc ban điều hành, cao cấp"
        ],
        "examples": [
          "The executive suite is located on the forty-second floor."
        ]
      }
    ]
  },
  {
    "word": "manager",
    "ipa": "/ˈmænɪdʒə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người quản lý, trưởng phòng ban"
        ],
        "examples": [
          "The regional sales manager will review this month's revenue metrics."
        ]
      }
    ]
  },
  {
    "word": "terminate",
    "ipa": "/ˈtɜːmɪneɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "chấm dứt, hủy bỏ (hợp đồng, việc làm)"
        ],
        "examples": [
          "The company reserved the right to terminate the agreement for default."
        ]
      }
    ]
  },
  {
    "word": "dismiss",
    "ipa": "/dɪsˈmɪs/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sa thải, bãi nhiệm",
          "bác bỏ ý kiến"
        ],
        "examples": [
          "The employee was dismissed for repeated safety violations."
        ]
      }
    ]
  },
  {
    "word": "resign",
    "ipa": "/rɪˈzaɪn/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "từ chức, xin thôi việc"
        ],
        "examples": [
          "The chief financial officer decided to resign due to personal reasons."
        ]
      }
    ]
  },
  {
    "word": "resignation",
    "ipa": "/ˌrezɪɡˈneɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đơn từ chức, sự xin thôi việc"
        ],
        "examples": [
          "He submitted his formal letter of resignation to human resources."
        ]
      }
    ]
  },
  {
    "word": "retire",
    "ipa": "/rɪˈtaɪə/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nghỉ hưu, rút lui khỏi sự nghiệp"
        ],
        "examples": [
          "Mr. Reynolds plans to retire at the end of this academic year."
        ]
      }
    ]
  },
  {
    "word": "retirement",
    "ipa": "/rɪˈtaɪəmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự nghỉ hưu, quãng đời hưu trí"
        ],
        "examples": [
          "We hosted a farewell dinner to celebrate her upcoming retirement."
        ]
      }
    ]
  },
  {
    "word": "pension",
    "ipa": "/ˈpenʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền lương hưu, trợ cấp hưu trí"
        ],
        "examples": [
          "Long-term employees receive a guaranteed corporate pension plan."
        ]
      }
    ]
  },
  {
    "word": "salary",
    "ipa": "/ˈsæləri/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền lương định kỳ tháng/năm"
        ],
        "examples": [
          "The company offers a competitive starting salary and performance bonuses."
        ]
      }
    ]
  },
  {
    "word": "wage",
    "ipa": "/weɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền công chi trả theo giờ/ngày/tuần"
        ],
        "examples": [
          "The minimum hourly wage was increased by local legislation."
        ]
      }
    ]
  },
  {
    "word": "payroll",
    "ipa": "/ˈpeɪrəʊl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bảng lương, tổng quỹ lương công ty"
        ],
        "examples": [
          "Our accounting software processes payroll automatically on the 28th."
        ]
      }
    ]
  },
  {
    "word": "compensation",
    "ipa": "/ˌkɒmpenˈseɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền bồi thường thiệt hại",
          "gói thù lao chi trả công việc (lương + thưởng)"
        ],
        "examples": [
          "The executive compensation package includes stock options and health benefits."
        ]
      }
    ]
  },
  {
    "word": "compensate",
    "ipa": "/ˈkɒmpenseɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bồi thường thiệt hại",
          "trả thù lao tương xứng"
        ],
        "examples": [
          "The carrier agreed to compensate passengers for lost luggage."
        ]
      }
    ]
  },
  {
    "word": "bonus",
    "ipa": "/ˈbəʊnəs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền thưởng thêm, khoản hoa hồng đặc biệt"
        ],
        "examples": [
          "Sales executives earned an end-of-year performance bonus."
        ]
      }
    ]
  },
  {
    "word": "incentive",
    "ipa": "/ɪnˈsentɪv/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự khích lệ, phần thưởng khuyến khích thành tích"
        ],
        "examples": [
          "Financial incentives were offered to staff who exceed quarterly goals."
        ]
      }
    ]
  },
  {
    "word": "promote",
    "ipa": "/prəˈməʊt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thăng chức cho nhân viên",
          "quảng bá, xúc tiến sản phẩm"
        ],
        "examples": [
          "She was promoted to senior vice president of operations.",
          "The agency was hired to promote the luxury eco-resort."
        ]
      }
    ]
  },
  {
    "word": "promotion",
    "ipa": "/prəˈməʊʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự thăng quan tiến chức",
          "chương trình khuyến mãi tiếp thị"
        ],
        "examples": [
          "His promotion to branch manager was officially announced today.",
          "Our summer promotional campaign boosted showroom foot traffic."
        ]
      }
    ]
  },
  {
    "word": "appraisal",
    "ipa": "/əˈpreɪzl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự đánh giá, thẩm định năng lực/giá trị"
        ],
        "examples": [
          "Annual staff performance appraisals will commence next week."
        ]
      }
    ]
  },
  {
    "word": "evaluate",
    "ipa": "/ɪˈvæljueɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đánh giá, thẩm định chất lượng/hiệu quả"
        ],
        "examples": [
          "The committee will evaluate all submitted contractor proposals."
        ]
      }
    ]
  },
  {
    "word": "evaluation",
    "ipa": "/ɪˌvæljuˈeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản đánh giá, sự thẩm định"
        ],
        "examples": [
          "Client evaluations demonstrated widespread satisfaction with service."
        ]
      }
    ]
  },
  {
    "word": "feedback",
    "ipa": "/ˈfiːdbæk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ý kiến phản hồi, đóng góp nhận xét"
        ],
        "examples": [
          "Constructive employee feedback helps refine management practices."
        ]
      }
    ]
  },
  {
    "word": "punctual",
    "ipa": "/ˈpʌŋktʃuəl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "đúng giờ, chuẩn xác về thời gian"
        ],
        "examples": [
          "Train services in Tokyo are renowned for being exceptionally punctual."
        ]
      }
    ]
  },
  {
    "word": "productive",
    "ipa": "/prəˈdʌktɪv/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "năng suất cao, mang lại hiệu quả lớn"
        ],
        "examples": [
          "We held an exceptionally productive brainstorming session this morning."
        ]
      }
    ]
  },
  {
    "word": "productivity",
    "ipa": "/ˌprɒdʌkˈtɪvəti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "năng suất lao động, hiệu suất làm việc"
        ],
        "examples": [
          "Automation on the factory floor improved overall plant productivity."
        ]
      }
    ]
  },
  {
    "word": "efficient",
    "ipa": "/ɪˈfɪʃnt/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "hiệu quả, tiết kiệm thời gian và kinh phí"
        ],
        "examples": [
          "Our new sorting algorithm offers a more efficient workflow."
        ]
      }
    ]
  },
  {
    "word": "efficiency",
    "ipa": "/ɪˈfɪʃnsi/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tính hiệu quả, hiệu suất cao"
        ],
        "examples": [
          "Upgrading machinery significantly boosted factory energy efficiency."
        ]
      }
    ]
  },
  {
    "word": "performance",
    "ipa": "/pəˈfɔːməns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hiệu suất làm việc",
          "buổi biểu diễn nghệ thuật"
        ],
        "examples": [
          "His job performance exceeded all established sales metrics."
        ]
      }
    ]
  },
  {
    "word": "agreement",
    "ipa": "/əˈɡriːmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hợp đồng, thỏa ước",
          "sự đồng thuận, nhất trí"
        ],
        "examples": [
          "The parties signed a mutual non-disclosure agreement."
        ]
      }
    ]
  },
  {
    "word": "negotiate",
    "ipa": "/nɪˈɡəʊʃieɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đàm phán, thương lượng các điều khoản"
        ],
        "examples": [
          "The lawyer helped negotiate favorable leasing terms for the firm."
        ]
      }
    ]
  },
  {
    "word": "negotiation",
    "ipa": "/nɪˌɡəʊʃiˈeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc đàm phán, quá trình thương thuyết"
        ],
        "examples": [
          "Contract negotiations reached a mutually agreeable conclusion."
        ]
      }
    ]
  },
  {
    "word": "clause",
    "ipa": "/klɔːz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "điều khoản trong văn bản hợp đồng"
        ],
        "examples": [
          "Clause 12 specifies the legal jurisdiction for dispute resolution."
        ]
      }
    ]
  },
  {
    "word": "provision",
    "ipa": "/prəˈvɪʒn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "điều khoản quy định hợp đồng",
          "sự cung ứng, chu cấp hàng hóa"
        ],
        "examples": [
          "Under the provisions of the lease, pets are strictly prohibited."
        ]
      }
    ]
  },
  {
    "word": "term",
    "ipa": "/tɜːm/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "điều khoản quy định (terms and conditions)",
          "thời hạn, nhiệm kỳ",
          "thuật ngữ chuyên môn"
        ],
        "examples": [
          "Please review the terms and conditions before confirming your order."
        ]
      }
    ]
  },
  {
    "word": "binding",
    "ipa": "/ˈbaɪndɪŋ/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "có tính ràng buộc pháp lý"
        ],
        "examples": [
          "Once signed, the employment contract becomes legally binding."
        ]
      }
    ]
  },
  {
    "word": "comply",
    "ipa": "/kəmˈplaɪ/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tuân thủ, phục tùng quy định/luật lệ (comply with)"
        ],
        "examples": [
          "All factories must comply strictly with national environmental guidelines."
        ]
      }
    ]
  },
  {
    "word": "compliance",
    "ipa": "/kəmˈplaɪəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự tuân thủ đúng quy chuẩn, sự chấp hành"
        ],
        "examples": [
          "Our regulatory compliance officer inspects operations weekly."
        ]
      }
    ]
  },
  {
    "word": "mandatory",
    "ipa": "/ˈmændətəri/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "bắt buộc, có tính cưỡng chế pháp lý"
        ],
        "examples": [
          "Attendance at the morning safety briefing is mandatory for all workers."
        ]
      }
    ]
  },
  {
    "word": "regulation",
    "ipa": "/ˌreɡjuˈleɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "quy định, luật lệ, quy chuẩn quản lý"
        ],
        "examples": [
          "Strict fire regulations require clear emergency exit pathways."
        ]
      }
    ]
  },
  {
    "word": "prohibit",
    "ipa": "/prəˈhɪbɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ngăn cấm, cấm đoán theo luật"
        ],
        "examples": [
          "Federal law prohibits smoking on all domestic commercial flights."
        ]
      }
    ]
  },
  {
    "word": "authorize",
    "ipa": "/ˈɔːθəraɪz/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "ủy quyền, cấp phép chính thức"
        ],
        "examples": [
          "The finance director must authorize all expenditures exceeding $5,000."
        ]
      }
    ]
  },
  {
    "word": "authorization",
    "ipa": "/ˌɔːθəraɪˈzeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giấy phép chính thức, sự ủy quyền"
        ],
        "examples": [
          "Access to sensitive databases requires written manager authorization."
        ]
      }
    ]
  },
  {
    "word": "authority",
    "ipa": "/ɔːˈθɒrəti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thẩm quyền",
          "nhà chức trách, cơ quan thẩm quyền"
        ],
        "examples": [
          "Health authorities inspected the hotel kitchen yesterday."
        ]
      }
    ]
  },
  {
    "word": "violate",
    "ipa": "/ˈvaɪəleɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "vi phạm quy định/hợp đồng/bản quyền"
        ],
        "examples": [
          "Distributing proprietary materials violates company policy."
        ]
      }
    ]
  },
  {
    "word": "violation",
    "ipa": "/ˌvaɪəˈleɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự vi phạm, lỗi phạm luật"
        ],
        "examples": [
          "Parking in the loading dock is a punishable traffic violation."
        ]
      }
    ]
  },
  {
    "word": "penalty",
    "ipa": "/ˈpenəlti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hình phạt, khoản tiền phạt vi phạm"
        ],
        "examples": [
          "There is a financial penalty for early termination of the contract."
        ]
      }
    ]
  },
  {
    "word": "fine",
    "ipa": "/faɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản tiền phạt"
        ],
        "examples": [
          "Late returns of equipment incur a ten-dollar daily fine."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "phạt tiền"
        ],
        "examples": [
          "The city fined the contractor for exceeding permitted noise limits."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "tốt đẹp",
          "mảnh mịn"
        ],
        "examples": [
          "Everything is working fine after the server restart."
        ]
      }
    ]
  },
  {
    "word": "renew",
    "ipa": "/rɪˈnjuː/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gia hạn hợp đồng, đổi mới giấy tờ"
        ],
        "examples": [
          "The tenant decided to renew the apartment lease for another year."
        ]
      }
    ]
  },
  {
    "word": "renewal",
    "ipa": "/rɪˈnjuːəl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự gia hạn, việc tái tục hợp đồng"
        ],
        "examples": [
          "Subscription renewal is automated unless canceled 48 hours prior."
        ]
      }
    ]
  },
  {
    "word": "expire",
    "ipa": "/ɪkˈspaɪə/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hết hạn, mãn hạn (hợp đồng, hộ chiếu)"
        ],
        "examples": [
          "Your gym membership will expire at the end of this month."
        ]
      }
    ]
  },
  {
    "word": "valid",
    "ipa": "/ˈvælɪd/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "có hiệu lực, hợp lệ theo pháp luật"
        ],
        "examples": [
          "A valid government photo ID is required for airport check-in."
        ]
      }
    ]
  },
  {
    "word": "settle",
    "ipa": "/ˈsetl/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giải quyết ổn thỏa tranh chấp",
          "thanh toán hết hóa đơn nợ"
        ],
        "examples": [
          "Both parties settled their legal dispute out of court.",
          "Please settle your outstanding invoice within ten days."
        ]
      }
    ]
  },
  {
    "word": "settlement",
    "ipa": "/ˈsetlmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự hòa giải tranh chấp",
          "sự quyết toán tài chính"
        ],
        "examples": [
          "The parties agreed to a confidential financial settlement."
        ]
      }
    ]
  },
  {
    "word": "lawsuit",
    "ipa": "/ˈlɔːsuːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "vụ kiện tụng tại tòa án"
        ],
        "examples": [
          "The shareholders filed a class-action lawsuit against the executives."
        ]
      }
    ]
  },
  {
    "word": "attorney",
    "ipa": "/əˈtɜːni/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "luật sư đại diện pháp lý"
        ],
        "examples": [
          "Consult with an intellectual property attorney before patenting."
        ]
      }
    ]
  },
  {
    "word": "liability",
    "ipa": "/ˌlaɪəˈbɪləti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "trách nhiệm pháp lý bồi thường",
          "khoản nợ phải trả"
        ],
        "examples": [
          "The company accepted full financial liability for the defective units."
        ]
      }
    ]
  },
  {
    "word": "liable",
    "ipa": "/ˈlaɪəbl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "chịu trách nhiệm trước pháp luật (liable for)"
        ],
        "examples": [
          "The carrier is liable for any cargo damaged during shipping."
        ]
      }
    ]
  },
  {
    "word": "warranty",
    "ipa": "/ˈwɒrənti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chế độ bảo hành, giấy bảo hành chính hãng"
        ],
        "examples": [
          "The refrigerator is backed by a five-year comprehensive warranty."
        ]
      }
    ]
  },
  {
    "word": "reimburse",
    "ipa": "/ˌriːɪmˈbɜːs/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hoàn trả tiền chi tiêu, bồi hoàn công tác phí"
        ],
        "examples": [
          "The accounts department will reimburse your meal expenses promptly."
        ]
      }
    ]
  },
  {
    "word": "reimbursement",
    "ipa": "/ˌriːɪmˈbɜːsmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản tiền hoàn trả, sự bồi hoàn"
        ],
        "examples": [
          "Submit all original receipts with your travel reimbursement request."
        ]
      }
    ]
  },
  {
    "word": "revenue",
    "ipa": "/ˈrevənjuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "doanh thu, tiền thu về của doanh nghiệp"
        ],
        "examples": [
          "Total annual revenue climbed 15% due to robust overseas exports."
        ]
      }
    ]
  },
  {
    "word": "profit",
    "ipa": "/ˈprɒfɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lợi nhuận, tiền lãi sau chi phí"
        ],
        "examples": [
          "Net profit for the third quarter exceeded consensus forecasts."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sinh lời, thu được lợi ích"
        ],
        "examples": [
          "Retailers profited significantly from holiday shopping surges."
        ]
      }
    ]
  },
  {
    "word": "profitable",
    "ipa": "/ˈprɒfɪtəbl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "sinh lời, có lãi cao"
        ],
        "examples": [
          "Expanding into e-commerce proved to be highly profitable."
        ]
      }
    ]
  },
  {
    "word": "loss",
    "ipa": "/lɒs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản thua lỗ tài chính",
          "sự mất mát, thất thoát"
        ],
        "examples": [
          "The subsidiary posted an operating loss in its inaugural year."
        ]
      }
    ]
  },
  {
    "word": "deficit",
    "ipa": "/ˈdefɪsɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thâm hụt ngân sách, số tiền thiếu hụt"
        ],
        "examples": [
          "The government implemented austerity measures to curb the fiscal deficit."
        ]
      }
    ]
  },
  {
    "word": "surplus",
    "ipa": "/ˈsɜːpləs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thặng dư tài chính, số lượng dư thừa"
        ],
        "examples": [
          "The nation registered a record trade surplus with its neighbors."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "dư thừa, vượt mức cần thiết"
        ],
        "examples": [
          "Surplus inventory will be sold off during the clearance sale."
        ]
      }
    ]
  },
  {
    "word": "budget",
    "ipa": "/ˈbʌdʒɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ngân sách dự toán chi tiêu"
        ],
        "examples": [
          "The marketing director presented the proposed budget for 2027."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lên kế hoạch chi tiêu ngân sách"
        ],
        "examples": [
          "We budgeted $50,000 for office technological upgrades."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "giá rẻ, tiết kiệm"
        ],
        "examples": [
          "A budget hotel was selected for the field technicians."
        ]
      }
    ]
  },
  {
    "word": "debt",
    "ipa": "/det/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản nợ, công nợ"
        ],
        "examples": [
          "The firm restructured its long-term corporate debt."
        ]
      }
    ]
  },
  {
    "word": "mortgage",
    "ipa": "/ˈmɔːɡɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản vay thế chấp bất động sản"
        ],
        "examples": [
          "They applied for a 30-year fixed-rate commercial mortgage."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thế chấp bất động sản vay tiền"
        ],
        "examples": [
          "The property was mortgaged to fund factory expansion."
        ]
      }
    ]
  },
  {
    "word": "bankrupt",
    "ipa": "/ˈbæŋkrʌpt/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "phá sản, khánh kiệt vỡ nợ"
        ],
        "examples": [
          "The retail chain was declared bankrupt after two years of losses."
        ]
      }
    ]
  },
  {
    "word": "bankruptcy",
    "ipa": "/ˈbæŋkrʌptsi/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự phá sản, thủ tục phá sản"
        ],
        "examples": [
          "The corporation filed for Chapter 11 bankruptcy protection."
        ]
      }
    ]
  },
  {
    "word": "transaction",
    "ipa": "/trænˈzækʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "giao dịch mua bán/chuyển khoản"
        ],
        "examples": [
          "An instant confirmation is generated for each online transaction."
        ]
      }
    ]
  },
  {
    "word": "statement",
    "ipa": "/ˈsteɪtmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản sao kê tài khoản ngân hàng",
          "lời phát biểu, thông cáo chính thức"
        ],
        "examples": [
          "Monthly bank statements are sent electronically via email.",
          "The board issued an official statement regarding the acquisition."
        ]
      }
    ]
  },
  {
    "word": "deposit",
    "ipa": "/dɪˈpɒzɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền gửi ngân hàng",
          "tiền đặt cọc giữ chỗ"
        ],
        "examples": [
          "A 10% refundable security deposit is required upon reservation."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gửi tiền vào tài khoản",
          "đặt cọc tiền"
        ],
        "examples": [
          "Salary payments are deposited directly into employee accounts."
        ]
      }
    ]
  },
  {
    "word": "withdraw",
    "ipa": "/wɪðˈdrɔː/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "rút tiền khỏi tài khoản",
          "rút lui khỏi thỏa thuận"
        ],
        "examples": [
          "You can withdraw cash from any affiliated automated teller machine."
        ]
      }
    ]
  },
  {
    "word": "invest",
    "ipa": "/ɪnˈvest/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đầu tư vốn, tiền của, thời gian"
        ],
        "examples": [
          "The venture fund invested two million dollars in the biotech startup."
        ]
      }
    ]
  },
  {
    "word": "investment",
    "ipa": "/ɪnˈvestmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản đầu tư, sự đầu tư sinh lời"
        ],
        "examples": [
          "Renewable solar energy represents a prudent long-term investment."
        ]
      }
    ]
  },
  {
    "word": "investor",
    "ipa": "/ɪnˈvestə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà đầu tư tài chính"
        ],
        "examples": [
          "Institutional investors welcomed the announcement of higher dividends."
        ]
      }
    ]
  },
  {
    "word": "capital",
    "ipa": "/ˈkæpɪtl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nguồn vốn kinh doanh",
          "thủ đô một quốc gia"
        ],
        "examples": [
          "The enterprise raised sufficient capital to initiate production."
        ]
      }
    ]
  },
  {
    "word": "asset",
    "ipa": "/ˈæset/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tài sản có giá trị của cá nhân/công ty"
        ],
        "examples": [
          "Fixed assets include factory buildings, vehicles, and heavy machinery."
        ]
      }
    ]
  },
  {
    "word": "dividend",
    "ipa": "/ˈdɪvɪdend/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền cổ tức chi trả cho cổ đông"
        ],
        "examples": [
          "The corporation declared a quarterly cash dividend of $0.45 per share."
        ]
      }
    ]
  },
  {
    "word": "portfolio",
    "ipa": "/pɔːtˈfəʊliəʊ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "danh mục đầu tư chứng khoán",
          "hồ sơ năng lực dự án"
        ],
        "examples": [
          "A well-balanced investment portfolio minimizes downside risk."
        ]
      }
    ]
  },
  {
    "word": "currency",
    "ipa": "/ˈkʌrənsi/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền tệ một quốc gia",
          "sự phổ biến rộng rãi"
        ],
        "examples": [
          "Transactions may be settled in foreign currencies such as USD or EUR."
        ]
      }
    ]
  },
  {
    "word": "inflation",
    "ipa": "/ɪnˈfleɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lạm phát giá cả thị trường"
        ],
        "examples": [
          "Central banks raised lending rates to curb rising inflation."
        ]
      }
    ]
  },
  {
    "word": "recession",
    "ipa": "/rɪˈseʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "suy thoái kinh tế"
        ],
        "examples": [
          "Many small businesses struggled during the prolonged economic recession."
        ]
      }
    ]
  },
  {
    "word": "advertise",
    "ipa": "/ˈædvətaɪz/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "quảng cáo sản phẩm/dịch vụ trên truyền thông"
        ],
        "examples": [
          "The retailer decided to advertise heavily across digital platforms."
        ]
      }
    ]
  },
  {
    "word": "advertisement",
    "ipa": "/ədˈvɜːtɪsmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mục quảng cáo, bài PR, đoạn quảng cáo"
        ],
        "examples": [
          "We placed a recruitment advertisement in the national daily."
        ]
      }
    ]
  },
  {
    "word": "commercial",
    "ipa": "/kəˈmɜːʃl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đoạn phim/phát thanh quảng cáo"
        ],
        "examples": [
          "The beverage company aired a memorable television commercial."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "mang tính thương mại, có mục đích kinh doanh"
        ],
        "examples": [
          "The property is zoned exclusively for commercial use."
        ]
      }
    ]
  },
  {
    "word": "campaign",
    "ipa": "/kæmˈpeɪn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chiến dịch tiếp thị/quảng bá lớn"
        ],
        "examples": [
          "Our digital marketing campaign drove a 30% jump in web inquiries."
        ]
      }
    ]
  },
  {
    "word": "brand",
    "ipa": "/brænd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thương hiệu, nhãn hiệu uy tín"
        ],
        "examples": [
          "Consumers associate the brand with exceptional craftsmanship."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xây dựng thương hiệu, gắn mác"
        ],
        "examples": [
          "The new apparel line is branded as sustainable luxury."
        ]
      }
    ]
  },
  {
    "word": "brochure",
    "ipa": "/ˈbrəʊʃə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuốn cẩm nang giới thiệu sản phẩm/dịch vụ"
        ],
        "examples": [
          "Pick up an informational travel brochure at the reception counter."
        ]
      }
    ]
  },
  {
    "word": "catalog",
    "ipa": "/ˈkætəlɒɡ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "danh mục sản phẩm liệt kê"
        ],
        "examples": [
          "Browse our autumn catalog for the latest furniture designs."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lập danh mục sản phẩm"
        ],
        "examples": [
          "The library cataloged thousands of historical trade journals."
        ]
      }
    ]
  },
  {
    "word": "merchandise",
    "ipa": "/ˈmɜːtʃəndaɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng hóa bày bán trong cửa hàng"
        ],
        "examples": [
          "All returned merchandise must be in original condition with tags."
        ]
      }
    ]
  },
  {
    "word": "retail",
    "ipa": "/ˈriːteɪl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ngành bán lẻ, việc bán lẻ"
        ],
        "examples": [
          "Online retail continues to outpace traditional brick-and-mortar stores."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bán lẻ với giá"
        ],
        "examples": [
          "The high-end wireless headphones retail for $249."
        ]
      }
    ]
  },
  {
    "word": "retailer",
    "ipa": "/ˈriːteɪlə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà bán lẻ, cửa hàng bán lẻ"
        ],
        "examples": [
          "Leading fashion retailers reported brisk holiday sales."
        ]
      }
    ]
  },
  {
    "word": "wholesale",
    "ipa": "/ˈhəʊlseɪl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "việc bán buôn, bán sỉ"
        ],
        "examples": [
          "Purchasing in wholesale quantities unlocks significant volume discounts."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "thuộc bán buôn, bán sỉ"
        ],
        "examples": [
          "The wholesale price is 40% below typical manufacturer retail."
        ]
      }
    ]
  },
  {
    "word": "distribute",
    "ipa": "/dɪˈstrɪbjuːt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "phân phối hàng hóa",
          "phân phát tài liệu"
        ],
        "examples": [
          "The company distributes electronic products throughout Europe."
        ]
      }
    ]
  },
  {
    "word": "distribution",
    "ipa": "/ˌdɪstrɪˈbjuːʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mạng lưới phân phối, sự phân phát hàng hóa"
        ],
        "examples": [
          "A new distribution center was established near the metropolitan airport."
        ]
      }
    ]
  },
  {
    "word": "outlet",
    "ipa": "/ˈaʊtlet/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cửa hàng tiêu thụ, đại lý phân phối",
          "ổ cắm điện"
        ],
        "examples": [
          "The designer apparel brand operates over fifty factory outlets."
        ]
      }
    ]
  },
  {
    "word": "customer",
    "ipa": "/ˈkʌstəmə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khách hàng mua sắm hàng hóa"
        ],
        "examples": [
          "Customer feedback surveys guide product enhancement efforts."
        ]
      }
    ]
  },
  {
    "word": "client",
    "ipa": "/ˈklaɪənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khách hàng sử dụng dịch vụ chuyên nghiệp"
        ],
        "examples": [
          "The law firm represents major multinational corporate clients."
        ]
      }
    ]
  },
  {
    "word": "consumer",
    "ipa": "/kənˈsjuːmə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người tiêu dùng trên thị trường"
        ],
        "examples": [
          "Consumers are increasingly prioritizing environmentally friendly brands."
        ]
      }
    ]
  },
  {
    "word": "patron",
    "ipa": "/ˈpeɪtrən/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khách hàng thân thiết, khách quen của quán",
          "người bảo trợ nghệ thuật"
        ],
        "examples": [
          "Library patrons must present their membership cards at the desk."
        ]
      }
    ]
  },
  {
    "word": "loyalty",
    "ipa": "/ˈlɔɪəlti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lòng trung thành của khách hàng/nhân viên"
        ],
        "examples": [
          "Our customer loyalty program offers points for every purchase."
        ]
      }
    ]
  },
  {
    "word": "complimentary",
    "ipa": "/ˌkɒmplɪˈmentri/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "miễn phí kèm theo dịch vụ",
          "mang tính ca ngợi, khen ngợi"
        ],
        "examples": [
          "Guests enjoy complimentary continental breakfast and high-speed Wi-Fi.",
          "The guest speaker made complimentary remarks about our hosting."
        ]
      }
    ]
  },
  {
    "word": "quote",
    "ipa": "/kwəʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bảng báo giá chi phí dự kiến",
          "lời trích dẫn"
        ],
        "examples": [
          "Request a price quote from at least three different suppliers."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "báo giá chi phí",
          "trích dẫn lời nói"
        ],
        "examples": [
          "The contractor quoted $12,000 for the bathroom remodeling."
        ]
      }
    ]
  },
  {
    "word": "quotation",
    "ipa": "/kwəʊˈteɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản báo giá chính thức",
          "đoạn trích dẫn"
        ],
        "examples": [
          "We received a competitive written quotation from the vendor."
        ]
      }
    ]
  },
  {
    "word": "rebate",
    "ipa": "/ˈriːbeɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khoản giảm giá hoàn lại tiền sau khi mua"
        ],
        "examples": [
          "Customers can mail in their receipt to receive a $50 cash rebate."
        ]
      }
    ]
  },
  {
    "word": "inventory",
    "ipa": "/ˈɪnvəntri/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng tồn kho",
          "sự kiểm kê tài sản/hàng"
        ],
        "examples": [
          "The store will close early Thursday for annual inventory counting."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "kiểm kê kho hàng"
        ],
        "examples": [
          "Warehouse staff inventory all incoming crates every morning."
        ]
      }
    ]
  },
  {
    "word": "clearance",
    "ipa": "/ˈklɪərəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đợt thanh lý xả hàng tồn kho",
          "sự thông quan hải quan"
        ],
        "examples": [
          "Take advantage of huge discounts during our annual clearance sale.",
          "Customs clearance took less than an hour for the express air parcel."
        ]
      }
    ]
  },
  {
    "word": "satisfied",
    "ipa": "/ˈsætɪsfaɪd/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "hài lòng, thỏa mãn với dịch vụ"
        ],
        "examples": [
          "Over 95% of surveyed patrons were completely satisfied with dining quality."
        ]
      }
    ]
  },
  {
    "word": "satisfaction",
    "ipa": "/ˌsætɪsˈfækʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự thỏa mãn, mức độ hài lòng"
        ],
        "examples": [
          "Client satisfaction is the primary metric by which we evaluate staff."
        ]
      }
    ]
  },
  {
    "word": "inquiry",
    "ipa": "/ɪnˈkwaɪəri/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "thắc mắc, câu hỏi tra cứu thông tin"
        ],
        "examples": [
          "Our helpdesk resolves customer inquiries within twenty-four hours."
        ]
      }
    ]
  },
  {
    "word": "complaint",
    "ipa": "/kəmˈpleɪnt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lời phàn nàn, khiếu nại của khách"
        ],
        "examples": [
          "The manager apologized and addressed the customer complaint immediately."
        ]
      }
    ]
  },
  {
    "word": "apologize",
    "ipa": "/əˈpɒlədʒaɪz/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xin lỗi chân thành"
        ],
        "examples": [
          "We sincerely apologize for the inconvenience caused by the delay."
        ]
      }
    ]
  },
  {
    "word": "courteous",
    "ipa": "/ˈkɜːtiəs/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "lịch sự, nhã nhặn, tôn trọng khách"
        ],
        "examples": [
          "The front desk personnel were consistently polite, courteous, and helpful."
        ]
      }
    ]
  },
  {
    "word": "shipment",
    "ipa": "/ˈʃɪpmənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lô hàng gửi đi, việc giao hàng"
        ],
        "examples": [
          "Your international shipment is currently in transit to Singapore."
        ]
      }
    ]
  },
  {
    "word": "freight",
    "ipa": "/freɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng hóa chuyên chở bằng tàu/xe, cước vận tải hàng hóa nặng"
        ],
        "examples": [
          "Air freight is faster but substantially more expensive than sea freight."
        ]
      }
    ]
  },
  {
    "word": "cargo",
    "ipa": "/ˈkɑːɡəʊ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng hóa chuyên chở trên tàu thủy hoặc máy bay"
        ],
        "examples": [
          "The cargo container arrived at the harbor terminal safely."
        ]
      }
    ]
  },
  {
    "word": "carrier",
    "ipa": "/ˈkæriə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hãng vận tải chuyên nghiệp, công ty chuyển phát"
        ],
        "examples": [
          "We partner with reliable postal carriers for overseas deliveries."
        ]
      }
    ]
  },
  {
    "word": "courier",
    "ipa": "/ˈkʊriə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhân viên chuyển phát nhanh, công ty phát thư"
        ],
        "examples": [
          "The urgent legal documents were delivered by motorbike courier."
        ]
      }
    ]
  },
  {
    "word": "dispatch",
    "ipa": "/dɪˈspætʃ/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "gửi hàng đi khẩn trương, phái người đi"
        ],
        "examples": [
          "Orders placed before 2:00 PM are dispatched on the same business day."
        ]
      },
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản tin khẩn, sự phái đi"
        ],
        "examples": [
          "A special dispatch was transmitted to regional branches."
        ]
      }
    ]
  },
  {
    "word": "deliver",
    "ipa": "/dɪˈlɪvə/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giao hàng đến nơi",
          "đọc bài phát biểu/bài giảng"
        ],
        "examples": [
          "The courier delivered the package to the receptionist.",
          "The keynote speaker delivered an inspiring address."
        ]
      }
    ]
  },
  {
    "word": "delivery",
    "ipa": "/dɪˈlɪvəri/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "việc giao hàng, kiện hàng được giao"
        ],
        "examples": [
          "Express delivery guarantees arrival within twenty-four hours."
        ]
      }
    ]
  },
  {
    "word": "transit",
    "ipa": "/ˈtrænzɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự chuyên chở trên đường đi, sự quá cảnh"
        ],
        "examples": [
          "The tracking system indicates that your parcel is currently in transit."
        ]
      }
    ]
  },
  {
    "word": "logistics",
    "ipa": "/ləˈdʒɪstɪks/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "ngành hậu cần, công tác vận tải và lưu trữ hàng"
        ],
        "examples": [
          "Efficient logistics management reduces overall inventory overhead."
        ]
      }
    ]
  },
  {
    "word": "customs",
    "ipa": "/ˈkʌstəmz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cơ quan hải quan, thuế quan tại cửa khẩu"
        ],
        "examples": [
          "All imported merchandise must clear airport customs before delivery."
        ]
      }
    ]
  },
  {
    "word": "import",
    "ipa": "/ˈɪmpɔːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng nhập khẩu, sự nhập khẩu"
        ],
        "examples": [
          "Tariffs on automobile imports were reduced this year."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "nhập khẩu hàng hóa từ nước ngoài"
        ],
        "examples": [
          "The distributor imports fine organic wine from France."
        ]
      }
    ]
  },
  {
    "word": "export",
    "ipa": "/ˈekspɔːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hàng xuất khẩu, việc xuất khẩu"
        ],
        "examples": [
          "Agricultural exports accounted for 20% of national trade."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xuất khẩu hàng hóa ra thị trường quốc tế"
        ],
        "examples": [
          "The manufacturer exports electronics to over thirty nations."
        ]
      }
    ]
  },
  {
    "word": "warehouse",
    "ipa": "/ˈweəhaʊs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà kho chứa hàng lớn"
        ],
        "examples": [
          "The distribution warehouse is equipped with robotic forklifts."
        ]
      }
    ]
  },
  {
    "word": "storage",
    "ipa": "/ˈstɔːrɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kho lưu trữ, sự cất giữ hàng hóa/dữ liệu"
        ],
        "examples": [
          "Keep perishable foodstuffs in cold storage to prevent spoilage."
        ]
      }
    ]
  },
  {
    "word": "package",
    "ipa": "/ˈpækɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "kiện hàng bưu phẩm",
          "gói dịch vụ/phúc lợi trọn gói"
        ],
        "examples": [
          "A signed receipt is required before receiving the package.",
          "The hotel offers a weekend wellness spa package."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đóng gói bao bì cẩn thận"
        ],
        "examples": [
          "Fragile glassware must be packaged with bubble wrap."
        ]
      }
    ]
  },
  {
    "word": "parcel",
    "ipa": "/ˈpɑːsl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bưu kiện gửi qua đường bưu điện"
        ],
        "examples": [
          "The postal service delivered the international parcel yesterday."
        ]
      }
    ]
  },
  {
    "word": "fragile",
    "ipa": "/ˈfrædʒaɪl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "dễ vỡ, mỏng manh cần nhẹ tay"
        ],
        "examples": [
          "Mark the shipping crate with a bold 'Fragile' warning sticker."
        ]
      }
    ]
  },
  {
    "word": "expedite",
    "ipa": "/ˈekspədaɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "xúc tiến nhanh, đẩy nhanh tiến độ giao hàng"
        ],
        "examples": [
          "Please pay an additional fee if you wish to expedite shipping."
        ]
      }
    ]
  },
  {
    "word": "itinerary",
    "ipa": "/aɪˈtɪnərəri/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "lịch trình chuyến đi công tác/du lịch chi tiết"
        ],
        "examples": [
          "Review your travel itinerary to confirm flight and hotel booking times."
        ]
      }
    ]
  },
  {
    "word": "accommodation",
    "ipa": "/əˌkɒməˈdeɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chỗ ở, phòng nghỉ tiện nghi cho khách"
        ],
        "examples": [
          "The conference fee covers conference registration and hotel accommodation."
        ]
      }
    ]
  },
  {
    "word": "accommodate",
    "ipa": "/əˈkɒmədeɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cung cấp chỗ ở cho",
          "đáp ứng nhu cầu đặc biệt của khách"
        ],
        "examples": [
          "The resort can accommodate up to 400 guests.",
          "The chef is delighted to accommodate special dietary requirements."
        ]
      }
    ]
  },
  {
    "word": "reservation",
    "ipa": "/ˌrezəˈveɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự đặt chỗ trước, đơn đặt phòng/bàn"
        ],
        "examples": [
          "We made a dinner reservation for four at the French bistro."
        ]
      }
    ]
  },
  {
    "word": "flight",
    "ipa": "/flaɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chuyến bay hàng không"
        ],
        "examples": [
          "Our flight to Frankfurt departs from terminal 2 at 10:45 AM."
        ]
      }
    ]
  },
  {
    "word": "terminal",
    "ipa": "/ˈtɜːmɪnl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà ga sân bay, bến cuối xe buýt"
        ],
        "examples": [
          "International flights arrive at terminal 1."
        ]
      },
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "giai đoạn cuối cùng"
        ],
        "examples": [
          "The patient is receiving terminal care."
        ]
      }
    ]
  },
  {
    "word": "departure",
    "ipa": "/dɪˈpɑːtʃə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự khởi hành, giờ cất cánh"
        ],
        "examples": [
          "Passengers should arrive at the gate 30 minutes before departure."
        ]
      }
    ]
  },
  {
    "word": "depart",
    "ipa": "/dɪˈpɑːt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "khởi hành, xuất phát"
        ],
        "examples": [
          "The express train departs on platform 3 at exactly 8:15 AM."
        ]
      }
    ]
  },
  {
    "word": "arrival",
    "ipa": "/əˈraɪvl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự đến nơi, giờ hạ cánh cập bến"
        ],
        "examples": [
          "Flight arrival times are updated continuously on the monitor."
        ]
      }
    ]
  },
  {
    "word": "arrive",
    "ipa": "/əˈraɪv/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đến nơi, cập bến"
        ],
        "examples": [
          "The foreign delegation arrived at the hotel ahead of schedule."
        ]
      }
    ]
  },
  {
    "word": "baggage",
    "ipa": "/ˈbæɡɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hành lý xách tay và ký gửi"
        ],
        "examples": [
          "Proceed directly to the baggage claim carousel to collect your luggage."
        ]
      }
    ]
  },
  {
    "word": "luggage",
    "ipa": "/ˈlʌɡɪdʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "vali, hành lý du lịch"
        ],
        "examples": [
          "Ensure your luggage tags include your current contact details."
        ]
      }
    ]
  },
  {
    "word": "shuttle",
    "ipa": "/ˈʃʌtl/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "xe buýt đưa đón chặng ngắn miễn phí"
        ],
        "examples": [
          "A complimentary hotel shuttle runs to the airport every twenty minutes."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "đưa đón con thoi"
        ],
        "examples": [
          "Vans shuttle delegates between the hotel and the convention center."
        ]
      }
    ]
  },
  {
    "word": "concierge",
    "ipa": "/kɒnˈsieəʒ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhân viên hỗ trợ khách hàng tiền sảnh tại khách sạn"
        ],
        "examples": [
          "The hotel concierge recommended an outstanding seafood restaurant."
        ]
      }
    ]
  },
  {
    "word": "amenity",
    "ipa": "/əˈmiːnəti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiện nghi sinh hoạt phòng ở/khách sạn (bể bơi, gym, wifi)"
        ],
        "examples": [
          "Hotel amenities include an indoor heated pool, fitness suite, and spa."
        ]
      }
    ]
  },
  {
    "word": "amenities",
    "ipa": "/əˈmiːnətiz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "các tiện nghi sinh hoạt, tiện ích dịch vụ"
        ],
        "examples": [
          "The apartment complex boasts modern amenities including a rooftop lounge."
        ]
      }
    ]
  },
  {
    "word": "suite",
    "ipa": "/swiːt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "dãy phòng khách sạn hạng sang",
          "bộ phần mềm ứng dụng"
        ],
        "examples": [
          "The VIP guests were upgraded to the presidential executive suite."
        ]
      }
    ]
  },
  {
    "word": "fare",
    "ipa": "/feə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tiền vé xe buýt, tàu hỏa, taxi"
        ],
        "examples": [
          "Bus fares can be paid using contactless smart transit cards."
        ]
      }
    ]
  },
  {
    "word": "banquet",
    "ipa": "/ˈbæŋkwɪt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bữa tiệc chiêu đãi lớn, dạ tiệc"
        ],
        "examples": [
          "An awards banquet was held in the grand ballroom on the final evening."
        ]
      }
    ]
  },
  {
    "word": "catering",
    "ipa": "/ˈkeɪtərɪŋ/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "dịch vụ cung cấp tiệc ăn uống sự kiện"
        ],
        "examples": [
          "We hired a professional catering firm for the corporate gala."
        ]
      }
    ]
  },
  {
    "word": "agenda",
    "ipa": "/əˈdʒendə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chương trình nghị sự, lịch trình các nội dung cuộc họp"
        ],
        "examples": [
          "The meeting agenda was distributed to all participants via email."
        ]
      }
    ]
  },
  {
    "word": "minutes",
    "ipa": "/ˈmɪnɪts/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "biên bản ghi chép cuộc họp chính thức"
        ],
        "examples": [
          "The administrative secretary took detailed minutes during the board session."
        ]
      }
    ]
  },
  {
    "word": "attend",
    "ipa": "/əˈtend/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tham dự cuộc họp/hội nghị/sự kiện"
        ],
        "examples": [
          "All division heads are required to attend the quarterly seminar."
        ]
      }
    ]
  },
  {
    "word": "attendance",
    "ipa": "/əˈtendəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự có mặt tham gia",
          "số lượng người tham dự"
        ],
        "examples": [
          "Record attendance was reported at this year's medical expo."
        ]
      }
    ]
  },
  {
    "word": "attendee",
    "ipa": "/əˌtenˈdiː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người tham dự cuộc họp/sự kiện"
        ],
        "examples": [
          "Attendees received a conference badge and an informational packet."
        ]
      }
    ]
  },
  {
    "word": "participant",
    "ipa": "/pɑːˈtɪsɪpənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người tham gia hoạt động"
        ],
        "examples": [
          "Workshop participants engaged in hands-on group exercises."
        ]
      }
    ]
  },
  {
    "word": "participate",
    "ipa": "/pɑːˈtɪsɪpeɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tham gia vào hoạt động/dự án (participate in)"
        ],
        "examples": [
          "Over fifty companies participated in the international trade fair."
        ]
      }
    ]
  },
  {
    "word": "presentation",
    "ipa": "/ˌpreznˈteɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bài thuyết trình, phần trình bày ý tưởng"
        ],
        "examples": [
          "The marketing manager delivered an insightful slide presentation."
        ]
      }
    ]
  },
  {
    "word": "presenter",
    "ipa": "/prɪˈzentə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "diễn giả thuyết trình, người dẫn chương trình"
        ],
        "examples": [
          "The presenter answered questions from the audience after the talk."
        ]
      }
    ]
  },
  {
    "word": "keynote",
    "ipa": "/ˈkiːnəʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bài phát biểu quan trọng nhất của hội nghị (keynote speech/address)"
        ],
        "examples": [
          "The keynote speech set an enthusiastic tone for the conference."
        ]
      }
    ]
  },
  {
    "word": "handout",
    "ipa": "/ˈhændaʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tài liệu in phát tay trong buổi họp/tọa đàm"
        ],
        "examples": [
          "Please follow along using the handout provided on your seats."
        ]
      }
    ]
  },
  {
    "word": "venue",
    "ipa": "/ˈvenjuː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "địa điểm tổ chức sự kiện/hội nghị"
        ],
        "examples": [
          "The convention center served as the primary venue for the summit."
        ]
      }
    ]
  },
  {
    "word": "conference",
    "ipa": "/ˈkɒnfərəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "hội nghị, hội thảo chuyên đề lớn"
        ],
        "examples": [
          "The international medical conference attracted delegates from forty nations."
        ]
      }
    ]
  },
  {
    "word": "convention",
    "ipa": "/kənˈvenʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "đại hội nghị thường niên",
          "quy ước, thông lệ chung"
        ],
        "examples": [
          "The annual electronics convention was held in Las Vegas."
        ]
      }
    ]
  },
  {
    "word": "seminar",
    "ipa": "/ˈsemɪnɑː/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "buổi hội thảo chuyên đề, tọa đàm đào tạo"
        ],
        "examples": [
          "She attended an intensive two-day seminar on corporate tax strategy."
        ]
      }
    ]
  },
  {
    "word": "workshop",
    "ipa": "/ˈwɜːkʃɒp/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "buổi tập huấn thực hành",
          "phân xưởng sửa chữa"
        ],
        "examples": [
          "The interactive workshop focused on conflict resolution techniques."
        ]
      }
    ]
  },
  {
    "word": "session",
    "ipa": "/ˈseʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "phiên họp, buổi làm việc chuyên đề"
        ],
        "examples": [
          "The afternoon session will explore artificial intelligence in supply chains."
        ]
      }
    ]
  },
  {
    "word": "adjourn",
    "ipa": "/əˈdʒɜːn/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tạm hoãn, kết thúc phiên họp"
        ],
        "examples": [
          "The committee chair adjourned the meeting until Thursday morning."
        ]
      }
    ]
  },
  {
    "word": "convene",
    "ipa": "/kənˈviːn/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "triệu tập hội nghị, nhóm họp đại biểu"
        ],
        "examples": [
          "The board will convene next Tuesday to review the annual audit."
        ]
      }
    ]
  },
  {
    "word": "unanimous",
    "ipa": "/juˈnænɪməs/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "nhất trí hoàn toàn, đồng thuận 100%"
        ],
        "examples": [
          "The proposal was approved by a unanimous vote of the directors."
        ]
      }
    ]
  },
  {
    "word": "consensus",
    "ipa": "/kənˈsensəs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự đồng thuận chung của tập thể"
        ],
        "examples": [
          "Committee members reached a broad consensus on budget priorities."
        ]
      }
    ]
  },
  {
    "word": "resolution",
    "ipa": "/ˌrezəˈluːʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nghị quyết được thông qua",
          "sự giải quyết dứt điểm vấn đề",
          "độ phân giải màn hình"
        ],
        "examples": [
          "Shareholders adopted a formal resolution supporting green initiatives."
        ]
      }
    ]
  },
  {
    "word": "resolve",
    "ipa": "/rɪˈzɒlv/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "giải quyết dứt điểm khó khăn/tranh chấp",
          "kiên quyết quyết tâm"
        ],
        "examples": [
          "Our customer service team resolved the billing dispute promptly."
        ]
      }
    ]
  },
  {
    "word": "collaborate",
    "ipa": "/kəˈlæbəreɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "hợp tác làm việc cùng nhau (collaborate with/on)"
        ],
        "examples": [
          "The two divisions collaborated on developing the cloud platform."
        ]
      }
    ]
  },
  {
    "word": "collaboration",
    "ipa": "/kəˌlæbəˈreɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự cộng tác làm việc chung"
        ],
        "examples": [
          "Cross-departmental collaboration accelerated the project schedule."
        ]
      }
    ]
  },
  {
    "word": "software",
    "ipa": "/ˈsɒftweə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "phần mềm máy tính/ứng dụng"
        ],
        "examples": [
          "We installed enterprise resource planning software across all offices."
        ]
      }
    ]
  },
  {
    "word": "hardware",
    "ipa": "/ˈhɑːdweə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "phần cứng máy tính, thiết bị cơ khí"
        ],
        "examples": [
          "The IT department upgraded our workstation hardware components."
        ]
      }
    ]
  },
  {
    "word": "database",
    "ipa": "/ˈdeɪtəbeɪs/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cơ sở dữ liệu lưu trữ thông tin"
        ],
        "examples": [
          "Customer contact details are stored in a secure relational database."
        ]
      }
    ]
  },
  {
    "word": "network",
    "ipa": "/ˈnetwɜːk/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "mạng lưới máy tính",
          "mạng lưới quan hệ đối tác"
        ],
        "examples": [
          "Our corporate local area network is protected by enterprise firewalls."
        ]
      },
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "kết nối, mở rộng mạng lưới quan hệ xã hội"
        ],
        "examples": [
          "Attendees utilized the cocktail reception to network with industry peers."
        ]
      }
    ]
  },
  {
    "word": "backup",
    "ipa": "/ˈbækʌp/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bản sao lưu dữ liệu dự phòng"
        ],
        "examples": [
          "Automated daily backups are saved securely to cloud storage."
        ]
      }
    ]
  },
  {
    "word": "compatible",
    "ipa": "/kəmˈpætəbl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "tương thích thiết bị/hệ điều hành"
        ],
        "examples": [
          "The new mobile application is compatible with both iOS and Android."
        ]
      }
    ]
  },
  {
    "word": "compatibility",
    "ipa": "/kəmˌpætəˈbɪləti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "tính tương thích hệ thống"
        ],
        "examples": [
          "Software compatibility testing was completed before rollout."
        ]
      }
    ]
  },
  {
    "word": "troubleshoot",
    "ipa": "/ˈtrʌblʃuːt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "tìm kiếm và khắc phục sự cố kỹ thuật"
        ],
        "examples": [
          "The IT technician helped troubleshoot our network connection issues."
        ]
      }
    ]
  },
  {
    "word": "manufacture",
    "ipa": "/ˌmænjuˈfæktʃə/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "sản xuất, chế tạo công nghiệp hàng loạt"
        ],
        "examples": [
          "The plant manufactures microprocessors for automotive electronics."
        ]
      },
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sự chế tạo, sản xuất hàng hóa"
        ],
        "examples": [
          "Strict quality controls govern the manufacture of medical devices."
        ]
      }
    ]
  },
  {
    "word": "manufacturer",
    "ipa": "/ˌmænjuˈfæktʃərə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà sản xuất, hãng chế tạo"
        ],
        "examples": [
          "Contact the original equipment manufacturer for warranty replacements."
        ]
      }
    ]
  },
  {
    "word": "assemble",
    "ipa": "/əˈsembl/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "lắp ráp linh kiện máy móc",
          "tập hợp người vào một chỗ"
        ],
        "examples": [
          "Technicians assemble 200 bicycles per shift on the conveyor line."
        ]
      }
    ]
  },
  {
    "word": "assembly",
    "ipa": "/əˈsembli/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "dây chuyền lắp ráp (assembly line)",
          "cuộc họp đại hội cổ đông"
        ],
        "examples": [
          "The automated assembly line significantly boosted vehicle output."
        ]
      }
    ]
  },
  {
    "word": "facility",
    "ipa": "/fəˈsɪləti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cơ sở vật chất, nhà máy xưởng, địa điểm làm việc"
        ],
        "examples": [
          "Our new research facility in Boston opened earlier this spring."
        ]
      }
    ]
  },
  {
    "word": "facilities",
    "ipa": "/fəˈsɪlətiz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "trang thiết bị tiện nghi cơ sở"
        ],
        "examples": [
          "The conference hall features state-of-the-art audiovisual facilities."
        ]
      }
    ]
  },
  {
    "word": "premises",
    "ipa": "/ˈpremɪsɪz/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khuôn viên cơ sở, trụ sở kinh doanh"
        ],
        "examples": [
          "Smoking is strictly forbidden everywhere on company premises."
        ]
      }
    ]
  },
  {
    "word": "renovate",
    "ipa": "/ˈrenəveɪt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "cải tạo, tân trang, trùng tu nâng cấp tòa nhà"
        ],
        "examples": [
          "Management allocated $200,000 to renovate the downtown branch."
        ]
      }
    ]
  },
  {
    "word": "renovation",
    "ipa": "/ˌrenəˈveɪʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "việc sửa chữa, cải tạo nâng cấp công trình"
        ],
        "examples": [
          "The flagship store will remain closed throughout extensive renovations."
        ]
      }
    ]
  },
  {
    "word": "property",
    "ipa": "/ˈprɒpəti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "bất động sản, đất đai nhà cửa",
          "tài sản sở hữu"
        ],
        "examples": [
          "Commercial property values have surged across the financial district."
        ]
      }
    ]
  },
  {
    "word": "tenant",
    "ipa": "/ˈtenənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "người thuê nhà, khách thuê văn phòng"
        ],
        "examples": [
          "Tenants are expected to keep the communal hallways clean and clear."
        ]
      }
    ]
  },
  {
    "word": "landlord",
    "ipa": "/ˈlændlɔːd/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "chủ nhà, chủ đất cho thuê"
        ],
        "examples": [
          "The landlord agreed to replace the aging air conditioning unit."
        ]
      }
    ]
  },
  {
    "word": "contractor",
    "ipa": "/kənˈtræktə/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "nhà thầu thi công xây dựng/dự án"
        ],
        "examples": [
          "The general contractor expects to finish construction by October."
        ]
      }
    ]
  },
  {
    "word": "component",
    "ipa": "/kəmˈpəʊnənt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "linh kiện cấu thành, bộ phận máy móc"
        ],
        "examples": [
          "The microchip is a vital component in modern electronic appliances."
        ]
      }
    ]
  },
  {
    "word": "defect",
    "ipa": "/ˈdiːfekt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "khuyết tật, lỗi kỹ thuật của sản phẩm"
        ],
        "examples": [
          "Quality assurance engineers identified a minor manufacturing defect."
        ]
      }
    ]
  },
  {
    "word": "defective",
    "ipa": "/dɪˈfektɪv/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "bị lỗi kỹ thuật, hỏng hóc"
        ],
        "examples": [
          "Customers may exchange defective units within thirty calendar days."
        ]
      }
    ]
  },
  {
    "word": "inspect",
    "ipa": "/ɪnˈspekt/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "thanh tra, kiểm tra kỹ lưỡng"
        ],
        "examples": [
          "Safety officers inspect all factory machinery prior to daily operations."
        ]
      }
    ]
  },
  {
    "word": "inspection",
    "ipa": "/ɪnˈspekʃn/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "cuộc kiểm tra kỹ thuật, thanh tra"
        ],
        "examples": [
          "The building passed its rigorous fire safety inspection with honors."
        ]
      }
    ]
  },
  {
    "word": "maintain",
    "ipa": "/meɪnˈteɪn/",
    "senses": [
      {
        "pos": "Động từ",
        "posCode": "v",
        "meanings": [
          "bảo trì, bảo dưỡng định kỳ",
          "duy trì hiện trạng/quan điểm"
        ],
        "examples": [
          "Technicians maintain heating systems annually.",
          "The enterprise maintained strong revenue growth despite headwinds."
        ]
      }
    ]
  },
  {
    "word": "maintenance",
    "ipa": "/ˈmeɪntənəns/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "công tác bảo trì, bảo dưỡng thiết bị"
        ],
        "examples": [
          "Routine elevator maintenance will take place between 1:00 and 3:00 PM."
        ]
      }
    ]
  },
  {
    "word": "capacity",
    "ipa": "/kəˈpæsəti/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sức chứa, dung lượng tối đa",
          "công suất sản xuất"
        ],
        "examples": [
          "The assembly plant is currently operating at 95% full capacity."
        ]
      }
    ]
  },
  {
    "word": "output",
    "ipa": "/ˈaʊtpʊt/",
    "senses": [
      {
        "pos": "Danh từ",
        "posCode": "n",
        "meanings": [
          "sản lượng đầu ra của nhà máy"
        ],
        "examples": [
          "Industrial output increased 4.2% following the installation of robotics."
        ]
      }
    ]
  },
  {
    "word": "confidential",
    "ipa": "/ˌkɒnfɪˈdenʃl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "bí mật, cơ mật, tuyệt mật"
        ],
        "examples": [
          "All client financial records are strictly confidential."
        ]
      }
    ]
  },
  {
    "word": "feasible",
    "ipa": "/ˈfiːzəbl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "khả thi, có thể thực hiện thành công"
        ],
        "examples": [
          "The engineering feasibility study proved that the tunnel is technically feasible."
        ]
      }
    ]
  },
  {
    "word": "lucrative",
    "ipa": "/ˈluːkrətɪv/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "sinh lời cao, mang lại nhiều lợi nhuận, béo bở"
        ],
        "examples": [
          "The firm signed a lucrative consulting contract with the government."
        ]
      }
    ]
  },
  {
    "word": "crucial",
    "ipa": "/ˈkruːʃl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "cốt yếu, tối quan trọng, có tính quyết định"
        ],
        "examples": [
          "Effective inter-team communication is crucial to project success."
        ]
      }
    ]
  },
  {
    "word": "vital",
    "ipa": "/ˈvaɪtl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "sống còn, thiết yếu, không thể thiếu"
        ],
        "examples": [
          "Securing venture funding is vital to our continued expansion."
        ]
      }
    ]
  },
  {
    "word": "essential",
    "ipa": "/ɪˈsenʃl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "thiết yếu, căn bản, quan trọng"
        ],
        "examples": [
          "Punctuality and teamwork are essential qualities in every recruit."
        ]
      }
    ]
  },
  {
    "word": "critical",
    "ipa": "/ˈkrɪtɪkl/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "then chốt, mang tính quyết định",
          "mang tính chỉ trích phê bình"
        ],
        "examples": [
          "Meeting delivery deadlines is critical to retaining corporate clients."
        ]
      }
    ]
  },
  {
    "word": "urgent",
    "ipa": "/ˈɜːdʒənt/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "khẩn cấp, cấp bách cần giải quyết ngay"
        ],
        "examples": [
          "Please treat this email as an urgent priority matter."
        ]
      }
    ]
  },
  {
    "word": "urgently",
    "ipa": "/ˈɜːdʒəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "một cách khẩn cấp, cấp bách"
        ],
        "examples": [
          "We urgently require two replacement certified technicians."
        ]
      }
    ]
  },
  {
    "word": "immediate",
    "ipa": "/ɪˈmiːdiət/",
    "senses": [
      {
        "pos": "Tính từ",
        "posCode": "adj",
        "meanings": [
          "ngay tức khắc, tức thì",
          "trực tiếp (immediate supervisor)"
        ],
        "examples": [
          "The proposal took immediate effect following board ratification."
        ]
      }
    ]
  },
  {
    "word": "immediately",
    "ipa": "/ɪˈmiːdiətli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "ngay lập tức, tức thì không chậm trễ"
        ],
        "examples": [
          "Report any workplace accident immediately to the shift supervisor."
        ]
      }
    ]
  },
  {
    "word": "promptly",
    "ipa": "/ˈprɒmptli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "nhanh chóng, ngay lập tức, đúng giờ"
        ],
        "examples": [
          "Our accounts department settled the supplier invoice promptly."
        ]
      }
    ]
  },
  {
    "word": "approximately",
    "ipa": "/əˈprɒksɪmətli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "xấp xỉ, khoảng chừng"
        ],
        "examples": [
          "The convention center is located approximately two miles from the station."
        ]
      }
    ]
  },
  {
    "word": "substantially",
    "ipa": "/səbˈstænʃəli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "đáng kể, về căn bản, rất nhiều"
        ],
        "examples": [
          "Operating expenses decreased substantially following automation."
        ]
      }
    ]
  },
  {
    "word": "significantly",
    "ipa": "/sɪɡˈnɪfɪkəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "đáng kể, có ý nghĩa lớn"
        ],
        "examples": [
          "Consumer demand rose significantly throughout the holiday season."
        ]
      }
    ]
  },
  {
    "word": "drastically",
    "ipa": "/ˈdræstɪkli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "mạnh mẽ, quyết liệt, trầm trọng"
        ],
        "examples": [
          "Management drastically cut non-essential international travel."
        ]
      }
    ]
  },
  {
    "word": "gradually",
    "ipa": "/ˈɡrædʒuəli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "dần dần, từ từ từng bước"
        ],
        "examples": [
          "Export volumes have gradually recovered after supply chain disruptions."
        ]
      }
    ]
  },
  {
    "word": "steadily",
    "ipa": "/ˈstedəli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "đều đặn, vững chắc ổn định"
        ],
        "examples": [
          "Subscription revenues grew steadily over the past five quarters."
        ]
      }
    ]
  },
  {
    "word": "consistently",
    "ipa": "/kənˈsɪstəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "nhất quán, liên tục không đổi, luôn luôn"
        ],
        "examples": [
          "Our client support team is consistently rated as industry-leading."
        ]
      }
    ]
  },
  {
    "word": "routinely",
    "ipa": "/ruːˈtiːnli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "theo lệ thường, thường nhật, định kỳ"
        ],
        "examples": [
          "Database integrity is routinely verified every Friday midnight."
        ]
      }
    ]
  },
  {
    "word": "frequently",
    "ipa": "/ˈfriːkwəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "thường xuyên"
        ],
        "examples": [
          "Our field sales representatives travel frequently across Southeast Asia."
        ]
      }
    ]
  },
  {
    "word": "subsequently",
    "ipa": "/ˈsʌbsɪkwəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "sau đó, tiếp theo sau"
        ],
        "examples": [
          "The prototype was tested and subsequently approved for production."
        ]
      }
    ]
  },
  {
    "word": "previously",
    "ipa": "/ˈpriːviəsli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "trước đây, trước đó"
        ],
        "examples": [
          "She was previously employed as a senior financial analyst at HSBC."
        ]
      }
    ]
  },
  {
    "word": "currently",
    "ipa": "/ˈkʌrəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "hiện tại, vào lúc này"
        ],
        "examples": [
          "The company is currently reviewing applications for the director post."
        ]
      }
    ]
  },
  {
    "word": "meanwhile",
    "ipa": "/ˈmiːnwaɪl/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "trong khi đó, cùng lúc đó"
        ],
        "examples": [
          "The legal team revised the contract; meanwhile, marketing finalized ads."
        ]
      }
    ]
  },
  {
    "word": "furthermore",
    "ipa": "/ˌfɜːðəˈmɔː/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "hơn nữa, vả lại, thêm vào đó"
        ],
        "examples": [
          "The location is ideal; furthermore, lease rates are competitive."
        ]
      }
    ]
  },
  {
    "word": "moreover",
    "ipa": "/mɔːrˈəʊvə/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "hơn thế nữa, ngoài ra"
        ],
        "examples": [
          "The software is intuitive; moreover, it offers cloud integration."
        ]
      }
    ]
  },
  {
    "word": "nevertheless",
    "ipa": "/ˌnevəðəˈles/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "tuy nhiên, tuy thế mà, dù vậy"
        ],
        "examples": [
          "The timeline was tight; nevertheless, the team delivered on schedule."
        ]
      }
    ]
  },
  {
    "word": "consequently",
    "ipa": "/ˈkɒnsɪkwəntli/",
    "senses": [
      {
        "pos": "Trạng từ",
        "posCode": "adv",
        "meanings": [
          "hệ quả là, do đó, kết quả là"
        ],
        "examples": [
          "Fuel costs skyrocketed; consequently, ticket surcharges increased."
        ]
      }
    ]
  },
  {
    "word": "despite",
    "ipa": "/dɪˈspaɪt/",
    "senses": [
      {
        "pos": "Giới từ",
        "posCode": "prep",
        "meanings": [
          "mặc dù, bất chấp điều gì"
        ],
        "examples": [
          "The event was a huge success despite unfavorable morning weather."
        ]
      }
    ]
  },
  {
    "word": "regarding",
    "ipa": "/rɪˈɡɑːdɪŋ/",
    "senses": [
      {
        "pos": "Giới từ",
        "posCode": "prep",
        "meanings": [
          "về vấn đề, liên quan tới"
        ],
        "examples": [
          "Please email human resources regarding your annual leave entitlement."
        ]
      }
    ]
  },
  {
    "word": "concerning",
    "ipa": "/kənˈsɜːnɪŋ/",
    "senses": [
      {
        "pos": "Giới từ",
        "posCode": "prep",
        "meanings": [
          "liên quan đến, về việc"
        ],
        "examples": [
          "Inquiries concerning product specifications should be sent to support."
        ]
      }
    ]
  }
];

/**
 * In-memory lookup map for O(1) instant dictionary retrieval
 */
export const CORE_DICTIONARY_MAP: Map<string, DictionaryEntry> = new Map(
  CORE_DICTIONARY_ENTRIES.map((entry) => [entry.word.toLowerCase(), entry])
);

/**
 * Normalizes input word by stripping outer punctuation and converting to lowercase
 */
function cleanLookupWord(rawWord: string): string {
  if (!rawWord || typeof rawWord !== "string") return "";
  const trimmed = rawWord.trim().toLowerCase();
  // Strip outer punctuation (quotes, periods, commas, exclamation marks, question marks)
  return trimmed.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
}

/**
 * Clones a DictionaryEntry to prevent accidental mutation of the in-memory store
 */
function cloneEntry(entry: DictionaryEntry): DictionaryEntry {
  return {
    word: entry.word,
    ipa: entry.ipa,
    senses: entry.senses.map((s) => ({
      pos: s.pos,
      posCode: s.posCode,
      meanings: [...s.meanings],
      examples: s.examples ? [...s.examples] : undefined,
    })),
    source: "local_dict",
  };
}

/**
 * Looks up a word in the Core TOEIC in-memory dictionary.
 * Supports exact match and automatic fallback to base lemma form.
 *
 * @param rawWord Raw input word (can be inflected, capitalized, or have punctuation)
 * @returns Complete cloned DictionaryEntry with source: "local_dict" or null if not found
 */
export function lookupCoreDictionary(rawWord: string): DictionaryEntry | null {
  const cleaned = cleanLookupWord(rawWord);
  if (!cleaned) return null;

  // 1. Exact match lookup in Core Dictionary
  const exactEntry = CORE_DICTIONARY_MAP.get(cleaned);
  if (exactEntry) {
    return cloneEntry(exactEntry);
  }

  // 2. Lemmatization fallback (e.g. "addressed" -> "address", "monitoring" -> "monitor")
  const lemma = lemmatizeWord(cleaned);
  if (lemma && lemma !== cleaned) {
    const lemmaEntry = CORE_DICTIONARY_MAP.get(lemma);
    if (lemmaEntry) {
      return cloneEntry(lemmaEntry);
    }
  }

  return null;
}
