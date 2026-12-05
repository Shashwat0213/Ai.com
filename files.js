import { Router } from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import { complete } from "../services/ai.js";
 
const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 5 } });
 
async function extractText(file) {
  if (file.mimetype === "application/pdf") {
    const parser = new PDFParse({ data: file.buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }
  if (file.mimetype.startsWith("text/") || /\.(md|csv|json|txt)$/i.test(file.originalname)) {
    return file.buffer.toString("utf8");
  }
  if (file.mimetype.startsWith("image/")) {
    return `[Image file: ${file.originalname}. Image OCR not enabled on this server.]`;
  }
  return `[Unsupported file type: ${file.originalname}]`;
}
 
router.post("/analyse", upload.array("files"), async (req, res, next) => {
  try {
    const prompt = req.body.prompt || "Summarise these files.";
    const parts = await Promise.all((req.files || []).map(async (f) => `### ${f.originalname}\n${(await extractText(f)).slice(0, 12_000)}`));
    const reply = await complete([{ role: "user", content: `${prompt}\n\n${parts.join("\n\n")}` }], { maxTokens: 900 });
    res.json({ reply });
  } catch (err) { next(err); }
});
 
export default router;
