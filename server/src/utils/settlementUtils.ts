interface MemberBalance {
  memberId: string;
  memberName: string;
  netBalancePaise: number;
}

interface SettlementRecord {
  fromMemberId: string;
  toMemberId: string;
  amountPaise: number;
  status: "pending" | "completed";
}

interface SettlementSuggestion {
  fromMemberId: string;
  fromMemberName: string;
  toMemberId: string;
  toMemberName: string;
  amountPaise: number;
}

export const calculateAdjustedBalances = (
  expenseBalances: MemberBalance[],
  settlements: SettlementRecord[],
): MemberBalance[] => {
  const balances = expenseBalances.map((member) => ({
    ...member,
  }));

  const balanceMap = new Map(
    balances.map((member) => [member.memberId, member]),
  );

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

export const generateSettlementSuggestions = (
  members: MemberBalance[],
): SettlementSuggestion[] => {
  const debtors = members
    .filter((member) => member.netBalancePaise < 0)
    .map((member) => ({
      ...member,
      remainingPaise: -member.netBalancePaise,
    }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const creditors = members
    .filter((member) => member.netBalancePaise > 0)
    .map((member) => ({
      ...member,
      remainingPaise: member.netBalancePaise,
    }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const suggestions: SettlementSuggestion[] = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amountPaise = Math.min(
      debtor.remainingPaise,
      creditor.remainingPaise,
    );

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
