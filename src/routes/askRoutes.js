const express = require("express");
const { z } = require("zod");
const validateBody = require("../middlewares/validateBody");

const askSchema = z.object({
  documentId: z.string().min(1, "is required"),
  question: z.string().trim().min(1, "is required").max(1000, "is too long"),
});

const createAskRoutes = ({ controller, limiters }) => {
  const router = express.Router();

  router.post("/", limiters.ask, validateBody(askSchema), controller.ask);

  return router;
};

module.exports = createAskRoutes;
