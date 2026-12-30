"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSettlementSuggestions = exports.calculateAdjustedBalances = void 0;
const calculateAdjustedBalances = (expenseBalances, settlements) => {
    const balances = expenseBalances.map((member) => (Object.assign({}, member)));
    const balanceMap = new Map(balances.map((member) => [member.memberId, member]));
    for (const settlement of settlements) {
        if (settlement.status !== "completed") {
            continue;
        }
        const payer = balanceMap.get(settlement.fromMemberId);
        const receiver = balanceMap.get(settlement.toMemberId);
        if (!payer || !receiver) {
            continue;
        }
        payer.netBalancePaise += settlement.amountPaise;
        receiver.netBalancePaise -= settlement.amountPaise;
    }
    return balances;
};
exports.calculateAdjustedBalances = calculateAdjustedBalances;
const generateSettlementSuggestions = (members) => {
    const debtors = members
        .filter((member) => member.netBalancePaise < 0)
        .map((member) => (Object.assign(Object.assign({}, member), { remainingPaise: -member.netBalancePaise })))
        .sort((a, b) => b.remainingPaise - a.remainingPaise);
    const creditors = members
        .filter((member) => member.netBalancePaise > 0)
        .map((member) => (Object.assign(Object.assign({}, member), { remainingPaise: member.netBalancePaise })))
        .sort((a, b) => b.remainingPaise - a.remainingPaise);
    const suggestions = [];
    let debtorIndex = 0;
    let creditorIndex = 0;
    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
        const debtor = debtors[debtorIndex];
        const creditor = creditors[creditorIndex];
        const amountPaise = Math.min(debtor.remainingPaise, creditor.remainingPaise);
        if (amountPaise > 0) {
            suggestions.push({
                fromMemberId: debtor.memberId,
                fromMemberName: debtor.memberName,
                toMemberId: creditor.memberId,
                toMemberName: creditor.memberName,
                amountPaise,
            });
        }
        debtor.remainingPaise -= amountPaise;
        creditor.remainingPaise -= amountPaise;
        if (debtor.remainingPaise === 0) {
            debtorIndex++;
        }
        if (creditor.remainingPaise === 0) {
            creditorIndex++;
        }
    }
    return suggestions;
};
exports.generateSettlementSuggestions = generateSettlementSuggestions;
