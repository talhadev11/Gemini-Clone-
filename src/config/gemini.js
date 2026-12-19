


import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});
// Agar kisi model se tay waqt mein jawab na aaye to wo koshish chhor do
const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout: jawab nahi aaya")), ms)
    ),
  ]);

// history = [{ role: "user" | "model", text: "..." }, ...]
const buildTranscript = (prompt, history) => {
  if (!history.length) return prompt;
  const lines = history.map(
    (m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`
  );
  return (
    "Ye pichli baat-cheet hai:\n\n" +
    lines.join("\n\n") +
    `\n\nUser: ${prompt}\n\nAssistant ka jawab do (sirf naya jawab, pichli baat dobara mat likho):`
  );
};

// Pehla model: gemini-3.5-flash (tasveer bhi yahi leta hai)
// image = { mimeType: "image/png", data: "<base64>" } ya null
async function askFlash(prompt, history, image) {
  const userParts = [];
  if (image) {
    userParts.push({
      inlineData: { mimeType: image.mimeType, data: image.data },
    });
  }
  userParts.push({ text: prompt });

  const contents = [
    ...history.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: userParts },
  ];

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents,
  });
  return response.text;
}

// Doosra model: gemini-4-hydrogen (sirf text wale sawal, aur sirf tab jab din ki limit baqi ho)
async function askHydrogen(prompt, history) {
  const interaction = await ai.interactions.create({
    model: "models/gemini-4-hydrogen",
    input: buildTranscript(prompt, history),
    generation_config: {
      max_output_tokens: 8192,
      thinking_level: "low",
    },
  });
  return interaction.output_text;
}

// Jab hydrogen ki din ki limit khatam ho jaye to usay kuch ghanton ke liye chhor do
let hydrogenBlockedUntil = 0;

async function runChat(prompt, history = [], image = null) {
  let lastError = null;

  // 1) Pehle gemini-3.5-flash, 25 second
  try {
    const text = await withTimeout(askFlash(prompt, history, image), 25000);
    if (text) return text;
  } catch (error) {
    lastError = error;
    console.warn("gemini-3.5-flash fail:", error.message);
  }

  // 2) Phir gemini-4-hydrogen (tasveer wale sawal par nahi), agar band na ho
  if (!image && Date.now() > hydrogenBlockedUntil) {
    try {
      const text = await withTimeout(askHydrogen(prompt, history), 25000);
      if (text) return text;
    } catch (error) {
      lastError = error;
      console.warn("gemini-4-hydrogen fail:", error.message);
      if (/per day/i.test(error.message || "")) {
        hydrogenBlockedUntil = Date.now() + 60 * 60 * 1000; // 1 ghanta chhor do
      }
    }
  }

  throw lastError || new Error("Jawab nahi mila");
}

export default runChat;