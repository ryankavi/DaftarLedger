import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import ClearableTextField from './ClearableTextField'
import Typography from '@mui/material/Typography'
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import { ApiError, withdraw } from '../api'
import { parseDollarsToCents } from '../money'
import { useAuth } from '../auth/context'
import type { TransactionResponse } from '../types'
import { PLATFORM_ACCOUNTS } from '../platformAccounts'
import LockedFilm from './LockedFilm'
import PanelTitle from './PanelTitle'
import HelpPopover from './HelpPopover'

// Calls POST /api/transactions/withdraw (USER_CASH -> EXTERNAL). User-gated:
// the backend requires the caller to own the `from` account.
export default function WithdrawPanel() {
  const { isAuthenticated } = useAuth()
  const expanded = isAuthenticated

  const [fromAccountId, setFromAccountId] = useState('')
  // Prefilled with the seeded platform EXTERNAL account (migration 000007).
  const [toAccountId, setToAccountId] = useState(PLATFORM_ACCOUNTS.EXTERNAL)
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    crypto.randomUUID(),
  )
  const [result, setResult] = useState<TransactionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Reset on login (not logout): the last response stays on screen through
  // logout so the panel can animate closed with content to squish, then clears
  // when a fresh token arrives.
  useEffect(() => {
    if (!isAuthenticated) return
    setFromAccountId('')
    setToAccountId(PLATFORM_ACCOUNTS.EXTERNAL)
    setAmount('')
    setCurrency('USD')
    setIdempotencyKey(crypto.randomUUID())
    setResult(null)
    setError(null)
  }, [isAuthenticated])

  async function handleSubmit() {
    setError(null)
    setResult(null)
    const cents = parseDollarsToCents(amount)
    if (cents === null) {
      setError('Enter a dollar amount like 12.34')
      return
    }
    setBusy(true)
    try {
      const res = await withdraw({
        from_account_id: fromAccountId,
        to_account_id: toAccountId,
        amount: cents,
        currency,
        idempotency_key: idempotencyKey,
      })
      setResult(res)
      // Roll a fresh key so the next withdraw isn't deduped against this one.
      setIdempotencyKey(crypto.randomUUID())
    } catch (err) {
      setError(
        err instanceof ApiError ? `${err.status}: ${err.message}` : 'Request failed',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Paper sx={{ p: 3, width: '100%', position: 'relative' }}>
      <HelpPopover>
        <p>
          Withdraw cash from your wallet to an EXTERNAL account (USER_CASH →
          EXTERNAL). You must own the source account.
        </p>
        <p>The "To" field is prefilled with the seeded platform EXTERNAL account.</p>
      </HelpPopover>

      {/* Title — always visible, even when the body is squished shut */}
      <Box>
        <PanelTitle>Withdraw Cash</PanelTitle>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Chip label="POST" size="small" color="primary" />
          <Typography variant="subtitle1" sx={{ fontFamily: 'monospace' }}>
            /api/transactions/withdraw
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Withdraw cash: USER_CASH → EXTERNAL (you must own the source)
        </Typography>
      </Box>

      {/* Body — collapses with a vertical squish when there's no token. */}
      <Box
        aria-hidden={!expanded}
        sx={{
          overflow: 'hidden',
          transformOrigin: 'center',
          transition: (theme) =>
            theme.transitions.create(['max-height', 'transform', 'opacity'], {
              duration: theme.transitions.duration.standard,
            }),
          maxHeight: expanded ? '50rem' : 0,
          transform: expanded ? 'scaleY(1)' : 'scaleY(0)',
          opacity: expanded ? 1 : 0,
          pointerEvents: expanded ? 'auto' : 'none',
        }}
      >
        <Stack spacing={2} sx={{ mt: 2 }}>
          {/* Inputs */}
          <ClearableTextField
            variant="standard"
            label="From account (USER_CASH)"
            value={fromAccountId}
            onChange={(e) => setFromAccountId(e.target.value)}
            fullWidth
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AccountBalanceWalletOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <ClearableTextField
            variant="standard"
            label="To account (EXTERNAL)"
            value={toAccountId}
            onChange={(e) => setToAccountId(e.target.value)}
            fullWidth
            helperText="Prefilled: seeded platform EXTERNAL account"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AccountBalanceOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          {/* Currency (short, $ icon) + Amount side by side */}
          <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-end' }}>
            <ClearableTextField
              variant="standard"
              label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              sx={{ width: 110, flexShrink: 0 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <AttachMoneyIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
                htmlInput: { maxLength: 3 },
              }}
            />
            <ClearableTextField
              variant="standard"
              label="Amount (dollars)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              sx={{ flex: 1 }}
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            />
          </Stack>
          <ClearableTextField
            variant="standard"
            label="Idempotency key"
            value={idempotencyKey}
            onChange={(e) => setIdempotencyKey(e.target.value)}
            fullWidth
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <KeyOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setIdempotencyKey(crypto.randomUUID())}
                      edge="end"
                      size="small"
                      aria-label="Randomize idempotency key"
                    >
                      <AutorenewIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* Response — between the inputs and the button */}
          {busy && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
              <CircularProgress size={24} />
            </Box>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {result && !busy && (
            <Alert severity="success">
              {result.transaction_type} · {result.transaction_status}
              <br />
              {result.transaction_id}
            </Alert>
          )}

          {/* Execute */}
          <Button variant="contained" onClick={handleSubmit} disabled={busy}>
            {busy ? 'Loading…' : 'Send request'}
          </Button>
        </Stack>
      </Box>

      {/* Gray film + lock badge while collapsed (user-gated endpoint). */}
      <LockedFilm show={!expanded} symbol="lock" />
    </Paper>
  )
}
