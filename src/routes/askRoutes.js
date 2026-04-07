const express = require("express");
const { askQuestion } = require("../controllers/askController");
const rateLimiter = require("../middlewares/rateLimiter");
const validateAskInput = require("../middlewares/validateAskInput");
const router = express.Router();

router.post("/", rateLimiter, validateAskInput, askQuestion);

module.exports = router;
