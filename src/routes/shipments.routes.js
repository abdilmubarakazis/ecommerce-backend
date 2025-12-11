const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/shipments.controller");

// list: /shipments?status=SHIPPED&orderId=1
router.get("/", asyncHandler(c.list));

router.get("/:id", asyncHandler(c.get));
router.get("/by-order/:orderId", asyncHandler(c.getByOrder));

router.post("/", asyncHandler(c.create));
router.patch("/:id", asyncHandler(c.update));
router.delete("/:id", asyncHandler(c.remove));

module.exports = router;
