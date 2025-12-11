const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/addresses.controller");

router.get("/", asyncHandler(c.list)); // ?userId=1 (optional)
router.get("/:id", asyncHandler(c.get));
router.post("/", asyncHandler(c.create));
router.patch("/:id", asyncHandler(c.update));
router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
