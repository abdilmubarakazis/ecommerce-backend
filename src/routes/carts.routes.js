const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/carts.controller");

// /carts?userId=1
router.get("/", asyncHandler(c.list));

router.get("/:id", asyncHandler(c.get));
router.get("/by-user/:userId", asyncHandler(c.getByUser));

// create cart if not exists
router.post("/by-user/:userId", asyncHandler(c.upsertForUser));

// clear items
router.post("/:id/clear", asyncHandler(c.clear));

router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
