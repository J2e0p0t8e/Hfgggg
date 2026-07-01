"use strict";
// ─── Enums ────────────────────────────────────────────────────────────────────
Object.defineProperty(exports, "__esModule", { value: true });
exports.SavingsStatus = exports.TransactionStatus = exports.TransactionType = void 0;
var TransactionType;
(function (TransactionType) {
    TransactionType["SEND"] = "SEND";
    TransactionType["RECEIVE"] = "RECEIVE";
    TransactionType["DEPOSIT_SAVING"] = "DEPOSIT_SAVING";
    TransactionType["CASHU_OUT"] = "CASHU_OUT";
    TransactionType["CASHU_IN"] = "CASHU_IN";
})(TransactionType || (exports.TransactionType = TransactionType = {}));
var TransactionStatus;
(function (TransactionStatus) {
    TransactionStatus["PENDING"] = "PENDING";
    TransactionStatus["COMPLETED"] = "COMPLETED";
    TransactionStatus["FAILED"] = "FAILED";
})(TransactionStatus || (exports.TransactionStatus = TransactionStatus = {}));
var SavingsStatus;
(function (SavingsStatus) {
    SavingsStatus["ACTIVE"] = "ACTIVE";
    SavingsStatus["UNLOCKED"] = "UNLOCKED";
    SavingsStatus["COMPLETED"] = "COMPLETED";
})(SavingsStatus || (exports.SavingsStatus = SavingsStatus = {}));
