package service

import "github.com/ryankavi/payclone/internal/models"

// MaxBalance is the most a USER_CASH wallet may hold, in minor units ($10B).
// Every post type has a USER_CASH on one side, so the source funds check plus
// this destination ceiling bound every balance far below int64 overflow.
const MaxBalance int64 = 1_000_000_000_000

// needsFundsCheck reports whether the source account type requires a
// balance check. Rail/platform accounts (EXTERNAL, TREASURY) are unbounded
// sources by design — checking them would block legitimate flows.
func needsFundsCheck(t models.AccountType) bool {
	return t == models.AccountUserCash
}

// availableBalance translates raw net-debit balance into spendable units
// by flipping sign for CREDIT-normal account types. USER_CASH is a
// liability from the platform's POV, so a funded wallet has a negative
// raw balance.
func availableBalance(t models.AccountType, raw int64) int64 {
	if t == models.AccountUserCash {
		return -raw
	}
	return raw
}
