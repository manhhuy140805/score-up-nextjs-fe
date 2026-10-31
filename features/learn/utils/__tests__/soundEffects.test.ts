import assert from "node:assert";
import {
  playCorrectSound,
  playIncorrectSound,
  playRoundCompleteSound,
} from "../soundEffects";

async function runTests() {
  console.log("Starting soundEffects tests...");

  // Verify functions exist and can be called safely in non-browser/SSR environment without throwing
  assert.strictEqual(typeof playCorrectSound, "function");
  assert.strictEqual(typeof playIncorrectSound, "function");
  assert.strictEqual(typeof playRoundCompleteSound, "function");

  // Call safely in Node environment
  assert.doesNotThrow(() => {
    playCorrectSound();
    playCorrectSound(0.5);
    playIncorrectSound();
    playIncorrectSound(0.5);
    playRoundCompleteSound();
    playRoundCompleteSound(0.5);
  });

  console.log("All soundEffects tests passed successfully!");
}

runTests();
