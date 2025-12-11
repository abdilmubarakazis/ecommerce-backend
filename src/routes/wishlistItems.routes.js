const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/wishlistItems.controller");

router.get("/", asyncHandler(c.list));
router.post("/", asyncHandler(c.create));
router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
