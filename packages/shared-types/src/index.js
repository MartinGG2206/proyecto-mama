"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerSegment = exports.LotStatus = exports.FollowUpStatus = exports.ContactChannel = exports.AlertSeverity = exports.PaymentStatus = exports.CaptureMethod = exports.OrderOrigin = exports.OrderStatus = exports.RoleCode = void 0;
var RoleCode;
(function (RoleCode) {
    RoleCode["ADMIN"] = "ADMIN";
    RoleCode["OPERATOR"] = "OPERATOR";
    RoleCode["CUSTOMER"] = "CUSTOMER";
})(RoleCode || (exports.RoleCode = RoleCode = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["DRAFT"] = "DRAFT";
    OrderStatus["PENDING_CONFIRMATION"] = "PENDING_CONFIRMATION";
    OrderStatus["CONFIRMED"] = "CONFIRMED";
    OrderStatus["SCHEDULED"] = "SCHEDULED";
    OrderStatus["IN_PRODUCTION"] = "IN_PRODUCTION";
    OrderStatus["READY_FOR_DISPATCH"] = "READY_FOR_DISPATCH";
    OrderStatus["IN_TRANSIT"] = "IN_TRANSIT";
    OrderStatus["DELIVERED"] = "DELIVERED";
    OrderStatus["CANCELLED"] = "CANCELLED";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
var OrderOrigin;
(function (OrderOrigin) {
    OrderOrigin["WEBAPP"] = "WEBAPP";
    OrderOrigin["WHATSAPP"] = "WHATSAPP";
    OrderOrigin["MANUAL"] = "MANUAL";
    OrderOrigin["PRESENTIAL"] = "PRESENTIAL";
    OrderOrigin["REFERRED"] = "REFERRED";
    OrderOrigin["OTHER"] = "OTHER";
})(OrderOrigin || (exports.OrderOrigin = OrderOrigin = {}));
var CaptureMethod;
(function (CaptureMethod) {
    CaptureMethod["SELF_SERVICE"] = "SELF_SERVICE";
    CaptureMethod["ASSISTED_BY_ADMIN"] = "ASSISTED_BY_ADMIN";
    CaptureMethod["ASSISTED_BY_OPERATOR"] = "ASSISTED_BY_OPERATOR";
})(CaptureMethod || (exports.CaptureMethod = CaptureMethod = {}));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["PENDING"] = "PENDING";
    PaymentStatus["PARTIAL"] = "PARTIAL";
    PaymentStatus["PAID"] = "PAID";
    PaymentStatus["REFUNDED"] = "REFUNDED";
    PaymentStatus["FAILED"] = "FAILED";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
var AlertSeverity;
(function (AlertSeverity) {
    AlertSeverity["LOW"] = "LOW";
    AlertSeverity["MEDIUM"] = "MEDIUM";
    AlertSeverity["HIGH"] = "HIGH";
    AlertSeverity["CRITICAL"] = "CRITICAL";
})(AlertSeverity || (exports.AlertSeverity = AlertSeverity = {}));
var ContactChannel;
(function (ContactChannel) {
    ContactChannel["WHATSAPP"] = "WHATSAPP";
    ContactChannel["PHONE"] = "PHONE";
    ContactChannel["EMAIL"] = "EMAIL";
    ContactChannel["INSTAGRAM"] = "INSTAGRAM";
    ContactChannel["WEB"] = "WEB";
    ContactChannel["IN_PERSON"] = "IN_PERSON";
    ContactChannel["OTHER"] = "OTHER";
})(ContactChannel || (exports.ContactChannel = ContactChannel = {}));
var FollowUpStatus;
(function (FollowUpStatus) {
    FollowUpStatus["OPEN"] = "OPEN";
    FollowUpStatus["IN_PROGRESS"] = "IN_PROGRESS";
    FollowUpStatus["COMPLETED"] = "COMPLETED";
    FollowUpStatus["CANCELLED"] = "CANCELLED";
})(FollowUpStatus || (exports.FollowUpStatus = FollowUpStatus = {}));
var LotStatus;
(function (LotStatus) {
    LotStatus["PLANNED"] = "PLANNED";
    LotStatus["IN_PRODUCTION"] = "IN_PRODUCTION";
    LotStatus["COMPLETED"] = "COMPLETED";
    LotStatus["QUARANTINED"] = "QUARANTINED";
    LotStatus["EXHAUSTED"] = "EXHAUSTED";
    LotStatus["EXPIRED"] = "EXPIRED";
})(LotStatus || (exports.LotStatus = LotStatus = {}));
var CustomerSegment;
(function (CustomerSegment) {
    CustomerSegment["NEW"] = "NEW";
    CustomerSegment["ACTIVE"] = "ACTIVE";
    CustomerSegment["TO_CONTACT"] = "TO_CONTACT";
    CustomerSegment["AT_RISK"] = "AT_RISK";
    CustomerSegment["INACTIVE"] = "INACTIVE";
})(CustomerSegment || (exports.CustomerSegment = CustomerSegment = {}));
//# sourceMappingURL=index.js.map