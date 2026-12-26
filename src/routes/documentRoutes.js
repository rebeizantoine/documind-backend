const express = require("express");
const upload = require("../middlewares/upload");

const createDocumentRoutes = ({ controller, limiters }) => {
  const router = express.Router();

  router.get("/", controller.list);
  router.post(
    "/upload",
    limiters.upload,
    upload.single("file"),
    controller.upload,
  );
  router.delete("/:id", controller.remove);

  return router;
};

module.exports = createDocumentRoutes;
