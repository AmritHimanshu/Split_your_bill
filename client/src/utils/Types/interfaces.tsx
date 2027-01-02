export type userSchema = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  uniqueID: string;
};

export type IUserState = {
  userState: userSchema | null;
};

export type AdjustedBalanceMember = {
  memberId: string;
  name: string;
  totalPaidPaise: number;
  totalSharePaise: number;
  expenseNetBalancePaise: number;
  paymentsSentPaise: number;
  paymentsReceivedPaise: number;
  adjustedBalancePaise: number;
};

export type AdjustedBalanceResponse = {
  message: string;
  billId: string;
  billTitle: string;
  expenseCount: number;
  settlementCount: number;
  completedSettlementCount: number;
  pendingSettlementCount: number;
  totalAdjustedBalancePaise: number;
  members: AdjustedBalanceMember[];
};

export type SettlementSuggestion = {
  fromMemberId: string;
  fromMemberName: string;
  toMemberId: string;
  toMemberName: string;
  amountPaise: number;
};

export type SettlementSuggestionMember = {
  memberId: string;
  memberName: string;
  netBalancePaise: number;
};

export type SettlementSuggestionsResponse = {
  message: string;
  billId: string;
  billTitle: string;
  expenseCount: number;
  settlementCount: number;
  completedSettlementCount: number;
  pendingSettlementCount: number;
  totalSuggestedPaise: number;
  suggestionCount: number;
  suggestions: SettlementSuggestion[];
  members: SettlementSuggestionMember[];
};


export type SettlementRecord = {
  _id: string;
  billId: string;
  fromMemberId: string;
  fromMemberName: string;
  toMemberId: string;
  toMemberName: string;
  amountPaise: number;
  status: "pending" | "completed" | "cancelled";
  note: string;
  settlementDate: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SettlementsResponse = {
  message: string;
  count: number;
  settlements: SettlementRecord[];
};