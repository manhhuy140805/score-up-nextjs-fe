import fs from "fs";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";
import { DEFAULT_TOEIC_TESTS } from "../data/index";

if (fs.existsSync(".env")) {
  const envContent = fs.readFileSync(".env", "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || process.env.FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || process.env.FIREBASE_MEASUREMENT_ID
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error("❌ Lỗi: Thiếu biến môi trường Firebase.");
  console.error("Vui lòng cấu hình FIREBASE_API_KEY và FIREBASE_PROJECT_ID trước khi chạy script.");
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seedTestsToFirestore() {
  console.log(`🚀 Bắt đầu tải lên ${DEFAULT_TOEIC_TESTS.length} bộ đề thi lên Firebase Firestore (collection 'tests')...`);

  for (const test of DEFAULT_TOEIC_TESTS) {
    try {
      console.log(`⏳ Đang tải đề: "${test.title}" (${test.id}) - ${test.questions.length} câu...`);
      const testDocRef = doc(db, "tests", test.id);
      await setDoc(testDocRef, {
        ...test,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      console.log(`✅ Đã tải thành công đề: "${test.title}"!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`❌ Lỗi khi tải đề ${test.id}:`, message);
    }
  }

  console.log("\n🎉 Hoàn thành quá trình seed dữ liệu lên Firestore!");
  process.exit(0);
}

seedTestsToFirestore();
