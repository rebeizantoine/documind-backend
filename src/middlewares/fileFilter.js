// Only allow PDFs and images
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "text/plain",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true); // accept file
  } else {
    cb(
      new Error("Invalid file type. Only PDF is allowed."),
      false,
    );
  }
};

module.exports = fileFilter;
