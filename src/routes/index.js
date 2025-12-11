const router = require("express").Router();

router.use("/users", require("./users.routes"));
router.use("/categories", require("./categories.routes"));
router.use("/products", require("./products.routes"));
router.use("/product-variants", require("./productVariants.routes"));
router.use("/product-images", require("./productImages.routes"));

router.use("/orders", require("./orders.routes"));
router.use("/order-items", require("./orderItems.routes"));

router.use("/addresses", require("./addresses.routes"));
router.use("/shipments", require("./shipments.routes"));

router.use("/payments", require("./payments.routes"));
router.use("/payment-logs", require("./paymentLogs.routes"));

router.use("/inventory-movements", require("./inventoryMovements.routes"));

router.use("/carts", require("./carts.routes"));
router.use("/cart-items", require("./cartItems.routes"));

router.use("/wishlists", require("./wishlists.routes"));
router.use("/wishlist-items", require("./wishlistItems.routes"));

router.use("/reviews", require("./reviews.routes"));

router.use("/coupons", require("./coupons.routes"));
router.use("/coupon-redemptions", require("./couponRedemptions.routes"));

router.use("/banners", require("./banners.routes"));

router.use("/notifications", require("./notifications.routes"));

router.use("/refresh-tokens", require("./refreshTokens.routes"));
router.use("/audit-logs", require("./auditLogs.routes"));

module.exports = router;
