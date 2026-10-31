import assert from "node:assert";
import { generateHybridDistractors } from "../hybridDistractorService";

async function runTests() {
  console.log("Starting hybridDistractorService tests...");

  // Test 1: Từ có trong TOEIC Look-alike dictionary -> sinh từ local (tier: local, 0 token)
  {
    const result = await generateHybridDistractors({
      word: "access",
      pos: "n",
      meaning: "truy cập, lối vào",
      allowAiFallback: false,
    });

    console.log("Test 1 result for 'access':", result);
    assert.strictEqual(result.tier, "local", "Tier must be local");
    assert.ok(result.distractors.length >= 2, "Must return at least 2 look-alikes");
    assert.ok(result.distractors.some((d) => d.toLowerCase() === "assess" || d.toLowerCase() === "excess"));
    assert.ok(!result.distractors.some((d) => d.toLowerCase() === "access"), "Should not include target word itself");
    console.log("✓ Test 1 passed: Local look-alikes resolved successfully without AI");
  }

  // Test 2: Sibling pool resolution khi có các từ cùng loại từ trong học phần
  {
    const siblingWords = ["policy", "contract", "agenda", "revenue", "invoice"];
    const result = await generateHybridDistractors({
      word: "budget",
      pos: "n",
      meaning: "ngân sách",
      siblingWords,
      allowAiFallback: false,
    });

    console.log("Test 2 result for 'budget' with siblings:", result);
    assert.strictEqual(result.tier, "local");
    assert.ok(result.distractors.length > 0, "Should pick distractors from pool/dictionary");
    console.log("✓ Test 2 passed: Sibling pool resolution verified");
  }

  // Test 3: AI Fallback Mock khi local không đủ 3 từ
  {
    const mockFetch = async () => {
      return {
        ok: true,
        json: async () => ({
          success: true,
          distractors: ["mockWord1", "mockWord2", "mockWord3"],
        }),
      } as any;
    };

    const result = await generateHybridDistractors({
      word: "extremelyRareWordXYZ123",
      pos: "v",
      meaning: "từ hiếm",
      allowAiFallback: true,
      fetchFn: mockFetch,
    });

    console.log("Test 3 result with AI fallback:", result);
    assert.ok(result.tier === "ai" || result.tier === "hybrid", "Tier must be ai or hybrid");
    assert.ok(result.distractors.length >= 3, "Must have 3 distractors");
    console.log("✓ Test 3 passed: AI fallback seamlessly complements local engine");
  }

  // Test 4: Pure AI Fallback khi local không có từ bẫy nào
  {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        success: true,
        distractors: ["trapWord1", "trapWord2", "trapWord3"],
      }),
    });

    const result = await generateHybridDistractors({
      word: "qqqqqqqq",
      allowAiFallback: true,
      fetchFn: mockFetch as any,
    });

    console.log("Test 4 result for pure AI fallback:", result);
    assert.strictEqual(result.tier, "ai");
    assert.deepStrictEqual(result.distractors, ["trapWord1", "trapWord2", "trapWord3"]);
    console.log("✓ Test 4 passed: Pure AI tier correctly returned when 0 local words found");
  }

  // Test 5: Graceful error fallback khi fetch ném lỗi hoặc mất mạng
  {
    const failingFetch = async () => {
      throw new Error("Network error / offline");
    };

    const result = await generateHybridDistractors({
      word: "budget",
      allowAiFallback: true,
      fetchFn: failingFetch as any,
    });

    console.log("Test 5 result with network error:", result);
    assert.strictEqual(result.tier, "local");
    assert.ok(result.distractors.length > 0, "Must gracefully fallback to local pool");
    console.log("✓ Test 5 passed: Graceful fallback on network failure");
  }

  // Test 6: Incomplete AI result backfill (đảm bảo luôn đủ 3 từ nếu AI trả thiếu)
  {
    const incompleteFetch = async () => ({
      ok: true,
      json: async () => ({
        success: true,
        distractors: ["onlyOneWordFromAi"],
      }),
    });

    const result = await generateHybridDistractors({
      word: "qqqqqqqq",
      allowAiFallback: true,
      fetchFn: incompleteFetch as any,
    });

    console.log("Test 6 result with incomplete AI response:", result);
    assert.strictEqual(result.distractors.length, 3, "Must backfill to guarantee 3 distractors");
    assert.ok(result.distractors.includes("onlyOneWordFromAi"), "Must include AI word");
    console.log("✓ Test 6 passed: Incomplete AI response successfully backfilled to 3 words");
  }

  // Test 7: Mutual distractor word-family collision filtering (không cho phép 2 từ bẫy cùng họ từ với nhau)
  {
    const collisionFetch = async () => ({
      ok: true,
      json: async () => ({
        success: true,
        distractors: ["decisive", "decisively", "clarify"],
      }),
    });

    const result = await generateHybridDistractors({
      word: "qqqqqqqq",
      allowAiFallback: true,
      fetchFn: collisionFetch as any,
    });

    console.log("Test 7 result with colliding AI words:", result);
    // "decisive" and "decisively" are in the same word family. Only one should be kept!
    const hasDecisive = result.distractors.some((d) => d.toLowerCase() === "decisive");
    const hasDecisively = result.distractors.some((d) => d.toLowerCase() === "decisively");
    assert.ok(!(hasDecisive && hasDecisively), "Distractors must not contain mutual word family collisions");
    console.log("✓ Test 7 passed: Mutual distractor collisions prevented");
  }

  console.log("All hybridDistractorService tests completed successfully!");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
