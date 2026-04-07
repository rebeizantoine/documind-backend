const express = require("express");
const upload = require("../middlewares/upload");
const {
  uploadDocument,
  listDocuments,
  deleteDocument,
} = require("../controllers/documentController");

const router = express.Router();

router.post("/upload", upload.single("file"), uploadDocument);
router.get("/", listDocuments);
router.delete("/:id", deleteDocument);

module.exports = router;
