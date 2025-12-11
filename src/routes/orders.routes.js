const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/orders.controller");

router.get("/", asyncHandler(c.list));
router.get("/:id", asyncHandler(c.get));
router.post("/", asyncHandler(c.create));
router.patch("/:id", asyncHandler(c.update));
router.patch("/:id/status", asyncHandler(c.updateStatus));
router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
