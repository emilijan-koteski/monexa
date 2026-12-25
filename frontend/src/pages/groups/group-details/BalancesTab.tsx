import { useState } from 'react';
import { Box, Button, ButtonBase, Collapse, FormControlLabel, LinearProgress, Paper, Stack, Switch, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faBoxArchive, faChevronDown, faChevronRight, faChevronUp, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { Group, GroupBalances, GroupMember, GroupTransfer } from '../../../types/groups';
import { formatCurrencyAmount } from '../../../utils/currency';
import { explainSimplified, simplifyChangesPayments } from '../../../utils/groups';
import HelpHint from '../../../components/help-hint/HelpHint';
import MemberAvatar from '../../../components/member-avatar/MemberAvatar';
import type { SettlementPreset } from '../../../components/settlement-dialog/SettlementDialog';

interface BalancesTabProps {
  group: Group;
  balances: GroupBalances;
  members: Map<number, GroupMember>;
  onMarkPaid: (preset: SettlementPreset) => void;
  onOpenLedger: (memberId: number) => void;
  onRecordPayment: () => void;
  onToggleArchive: () => void;
  onToggleSimplify: (value: boolean) => void;
}

function BalancesTab({ group, balances, members, onMarkPaid, onOpenLedger, onRecordPayment, onToggleArchive, onToggleSimplify }: BalancesTabProps) {
  const { t } = useTranslation();
  const currency = balances.currency;
  const archived = !!group.archivedAt;
  const label = (id: number, lower = false) => {
    const member = members.get(id);
    if (!member) {
      return '?';
    }
    if (member.isMe) {
      return lower ? t('GROUP_YOU_LOWER') : t('GROUP_YOU');
    }
    return member.displayName;
  };
  const maxNet = Math.max(1, ...balances.members.map((member) => Math.abs(member.net)));
  const tone = (value: number) => (value > 0 ? 'owed' : value < 0 ? 'owe' : 'settled');
  const [showDirect, setShowDirect] = useState(false);
  const money = (amount: number) => formatCurrencyAmount(amount, currency);
  const transferSentence = (transfer: GroupTransfer) =>
    members.get(transfer.fromMemberId)?.isMe
      ? t('GROUP_YOU_PAY', { to: label(transfer.toMemberId) })
      : members.get(transfer.toMemberId)?.isMe
        ? t('GROUP_PAYS_YOU', { from: label(transfer.fromMemberId) })
        : t('GROUP_PAYS', { from: label(transfer.fromMemberId), to: label(transfer.toMemberId) });
  const simplifiedDiffers = simplifyChangesPayments(balances);
  const explanation = simplifiedDiffers ? explainSimplified(balances) : null;
  const myLine = explanation
    ? t(explanation.net > 0 ? 'GROUP_SIMPLIFY_ME_GET' : explanation.net < 0 ? 'GROUP_SIMPLIFY_ME_PAY' : 'GROUP_SIMPLIFY_ME_EVEN', {
      owed: money(explanation.owedToMe),
      owe: money(explanation.iOwe),
      net: money(Math.abs(explanation.net)),
    })
    : null;

  return (
    <Stack gap={{ xs: 2, sm: 3 }} className="balances-tab">
      <Stack gap={1}>
        <Box className="section-header">
          <Box className="with-help">
            <Typography variant="overline" component="h2" className="muted">{t('GROUP_SUGGESTED_PAYMENTS')}</Typography>
            <HelpHint about={t('GROUP_SUGGESTED_PAYMENTS')}>
              {group.simplifyDebts ? t('GROUP_SIMPLIFY_ON_HINT') : t('GROUP_SIMPLIFY_OFF_HINT')}
            </HelpHint>
          </Box>
          <FormControlLabel
            control={<Switch checked={group.simplifyDebts} onChange={(event) => onToggleSimplify(event.target.checked)} color="secondary" />}
            label={t('GROUP_SIMPLIFY')}
            labelPlacement="start"
          />
        </Box>
        {balances.suggested.length === 0 ? (
          <Paper className="settled-card"><Typography>{t('GROUP_EVERYONE_SETTLED')}</Typography></Paper>
        ) : (
          balances.suggested.map((transfer) => {
            const from = members.get(transfer.fromMemberId);
            const to = members.get(transfer.toMemberId);
            return (
              <Paper key={`${transfer.fromMemberId}-${transfer.toMemberId}`} className="transfer-row">
                {from && <MemberAvatar member={from} size={32} />}
                <FontAwesomeIcon icon={faArrowRight} className="muted" />
                {to && <MemberAvatar member={to} size={32} />}
                <Box className="transfer-text">
                  <Typography variant="body2" className="soft">{transferSentence(transfer)}</Typography>
                  <Typography fontWeight={600}>{formatCurrencyAmount(transfer.amount, currency)}</Typography>
                </Box>
                {!archived && (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => onMarkPaid({ fromMemberId: transfer.fromMemberId, toMemberId: transfer.toMemberId, amount: transfer.amount })}
                  >
                    {t('GROUP_MARK_PAID')}
                  </Button>
                )}
              </Paper>
            );
          })
        )}
        {simplifiedDiffers && (
          <Paper className="simplify-explainer">
            {myLine && <Typography variant="body2">{myLine}</Typography>}
            {explanation?.covers.map((cover) => (
              <Typography key={`${cover.payerId}-${cover.creditorId}`} variant="body2">
                {t('GROUP_SIMPLIFY_COVERS', { payer: label(cover.payerId), amount: money(cover.amount), creditor: label(cover.creditorId) })}
              </Typography>
            ))}
            <Button
              size="small"
              onClick={() => setShowDirect((value) => !value)}
              endIcon={<FontAwesomeIcon icon={showDirect ? faChevronUp : faChevronDown} />}
              className="direct-toggle"
            >
              {showDirect ? t('GROUP_HIDE_DIRECT_PAYMENTS') : t('GROUP_SHOW_DIRECT_PAYMENTS', { count: balances.direct.length })}
            </Button>
            <Collapse in={showDirect}>
              <Stack gap={1} className="direct-list">
                {balances.direct.map((transfer) => {
                  const from = members.get(transfer.fromMemberId);
                  const to = members.get(transfer.toMemberId);
                  return (
                    <Box key={`${transfer.fromMemberId}-${transfer.toMemberId}`} className="direct-row">
                      {from && <MemberAvatar member={from} size={24} />}
                      <FontAwesomeIcon icon={faArrowRight} className="muted" />
                      {to && <MemberAvatar member={to} size={24} />}
                      <Typography variant="body2" className="direct-text">{transferSentence(transfer)}</Typography>
                      <Typography variant="body2" fontWeight={600}>{money(transfer.amount)}</Typography>
                    </Box>
                  );
                })}
              </Stack>
            </Collapse>
          </Paper>
        )}
        {balances.pendingCount > 0 && (
          <Typography variant="caption" className="pending-note">
            <FontAwesomeIcon icon={faTriangleExclamation} /> {t('GROUP_PENDING_NOT_COUNTED', { count: balances.pendingCount })}
          </Typography>
        )}
      </Stack>

      <Stack gap={1}>
        <Typography variant="overline" component="h2" className="muted">{t('GROUP_EVERYONE')}</Typography>
        <Paper className="everyone-card">
          {balances.members.map((entry) => {
            const member = members.get(entry.memberId);
            return (
              <Box key={entry.memberId} className="everyone-row">
                <Box className="everyone-line">
                  {member && <MemberAvatar member={member} size={28} />}
                  <Typography className="everyone-name">{label(entry.memberId)}</Typography>
                  <Typography className={`everyone-amount ${tone(entry.net)}`}>
                    {entry.net > 0 ? '+' : entry.net < 0 ? '-' : ''}{formatCurrencyAmount(Math.abs(entry.net), currency)}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={(Math.abs(entry.net) / maxNet) * 100}
                  className={`everyone-bar ${tone(entry.net)}`}
                  aria-label={label(entry.memberId)}
                />
              </Box>
            );
          })}
        </Paper>
      </Stack>

      <Stack gap={1}>
        <Typography variant="overline" component="h2" className="muted">{t('GROUP_BETWEEN_YOU_AND')}</Typography>
        {balances.withMe.map((pair) => {
          const member = members.get(pair.memberId);
          return (
            <ButtonBase key={pair.memberId} className="between-row" onClick={() => onOpenLedger(pair.memberId)}>
              {member && <MemberAvatar member={member} size={34} />}
              <Box className="between-text">
                <Typography fontWeight={600}>{label(pair.memberId)}</Typography>
                <Typography variant="body2" className={tone(pair.amount)}>
                  {pair.amount > 0
                    ? t('GROUP_OWES_YOU', { amount: formatCurrencyAmount(pair.amount, currency) })
                    : pair.amount < 0
                      ? t('GROUP_YOU_OWE_THEM', { amount: formatCurrencyAmount(-pair.amount, currency) })
                      : pair.evenedOut !== 0
                        ? t('GROUP_ALL_SQUARE_VIA', { names: pair.via.map((id) => label(id)).join(', ') })
                        : t('GROUP_ALL_SQUARE')}
                </Typography>
              </Box>
              <FontAwesomeIcon icon={faChevronRight} className="muted" />
            </ButtonBase>
          );
        })}
      </Stack>

      <Stack gap={1}>
        {!archived && <Button variant="outlined" onClick={onRecordPayment} className="tall-button">{t('GROUP_RECORD_PAYMENT')}</Button>}
        <Button variant="outlined" color="info" onClick={onToggleArchive} startIcon={<FontAwesomeIcon icon={faBoxArchive} />} className="tall-button">
          {archived ? t('GROUP_UNARCHIVE') : t('GROUP_ARCHIVE_KEEP')}
        </Button>
      </Stack>
    </Stack>
  );
}

export default BalancesTab;
