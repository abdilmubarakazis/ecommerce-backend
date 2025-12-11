const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/refreshTokens.controller");

router.get("/", asyncHandler(c.list));
router.get("/:id", asyncHandler(c.get));
router.post("/", asyncHandler(c.create));
router.post("/:id/revoke", asyncHandler(c.revoke));
router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
