const router = require("express").Router();
const { asyncHandler } = require("../lib/asyncHandler");
const c = require("../controllers/payments.controller");

// list: /payments?status=PENDING&provider=MIDTRANS&orderId=1
router.get("/", asyncHandler(c.list));

router.get("/:id", asyncHandler(c.get));
router.get("/by-order/:orderId", asyncHandler(c.getByOrder));

router.post("/", asyncHandler(c.create));
router.patch("/:id", asyncHandler(c.update));
router.delete("/:id", asyncHandler(c.remove));

// logs
router.get("/:id/logs", asyncHandler(c.listLogs));
router.post("/:id/logs", asyncHandler(c.createLog));

module.exports = router;
