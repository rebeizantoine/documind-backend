const path = require("node:path");
const pdfParse = require("pdf-parse");
const AppError = require("../errors/AppError");

const unreadable = () =>
  new AppError(422, "UNREADABLE_FILE", "Could not read text from this file.");

const extractText = async ({ originalname, buffer }) => {
  if (path.extname(originalname).toLowerCase() === ".txt") {
    // A NUL byte means this is a binary file with a .txt name.
    if (buffer.includes(0)) throw unreadable();
    return buffer.toString("utf-8");
  }

  // The extension is chosen by the client, so check the content as well.
  if (!buffer.subarray(0, 1024).includes("%PDF-")) throw unreadable();

  try {
    // Small Buffers share memory with others, and pdf-parse can read outside
    // its slice. Give it a copy that has its own memory.
    const { text } = await pdfParse(new Uint8Array(buffer));
    return text;
  } catch {
    throw unreadable();
  }
};

module.exports = extractText;
