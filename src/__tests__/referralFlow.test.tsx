import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, lightTheme } from '..';
import { ReferralApp } from '../screens/referral/ReferralApp';
import { ReferralStoreProvider } from '../screens/referral/ReferralStore';

const initialMetrics = {
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
  frame: { x: 0, y: 0, width: 390, height: 844 },
};

async function renderReferral(preset: 'sample' | 'pending-ready' | 'first-below' | 'first-ready' | 'rejected' | 'withdraw-choice' | 'empty' | 'limit' | 'eligible' | 'processing' | 'paid' = 'sample') {
  const onExit = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={lightTheme}>
        <ReferralStoreProvider initialPreset={preset}>
          <ReferralApp onExit={onExit} onOpenAdmin={jest.fn()} />
        </ReferralStoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return onExit;
}

describe('Refer & Earn flow', () => {
  it('renders Refer & Earn Home with the five sections in order', async () => {
    await renderReferral();
    expect(screen.getByLabelText('Earn NPR 200 for every seller you bring to Briz.')).toBeTruthy();
    expect(screen.getByText('briz.app/join/RAMT24')).toBeTruthy();

    // Earnings, frosted on the hero: waiting balance and progress to the payout minimum.
    const earnings = within(screen.getByTestId('dashboard-earnings'));
    expect(earnings.getByText('Waiting for payout')).toBeTruthy();
    expect(earnings.getByText('NPR 400')).toBeTruthy();
    expect(earnings.getByText('NPR 100 more to unlock payout')).toBeTruthy();
    expect(earnings.getByText('NPR 200 paid')).toBeTruthy();

    // How it works (3 steps)
    expect(screen.getByText('How it works')).toBeTruthy();
    expect(screen.getByText('Invite a seller')).toBeTruthy();
    expect(screen.getByText('Seller gets approved')).toBeTruthy();
    expect(screen.getByText('Earn NPR 200')).toBeTruthy();

    // Terms & Conditions + Main Actions
    expect(screen.getByText('Terms & Conditions')).toBeTruthy();
    expect(screen.getByText('Read terms & conditions')).toBeTruthy();
    expect(screen.getByTestId('dashboard-invite')).toHaveTextContent('Invite seller');
    expect(screen.getByTestId('link-referrals')).toBeTruthy();
  });

  it('answers common questions in a collapsed FAQ under How it works', async () => {
    await renderReferral();
    const faq = within(screen.getByTestId('dashboard-faq'));
    expect(faq.getByText('When can I withdraw my earnings?')).toBeTruthy();
    // Answers stay hidden until a question is opened.
    expect(faq.queryByText(/Once you've earned NPR 500 or more/)).toBeNull();
    await fireEvent.press(screen.getByTestId('dashboard-faq-2-toggle'));
    expect(faq.getByText(/Once you've earned NPR 500 or more/)).toBeTruthy();
  });

  it('copies the invite link and confirms it', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('copy-link'));
    expect(await screen.findByText('Copied')).toBeTruthy();
  });

  it('puts money and people on one screen: earnings on top, then one list of referral cards', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('link-referrals'));

    // Earnings first: what you can withdraw and why you can't yet.
    expect(screen.getByTestId('summary-available')).toHaveTextContent('NPR 400');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('NPR 600');
    expect(screen.getByTestId('summary-withdrawn')).toHaveTextContent('NPR 200');
    expect(screen.getByTestId('withdraw-caption')).toHaveTextContent('NPR 100 more to withdraw · minimum NPR 500');
    // Has been paid before, so the card's action is Withdrawal history, not Withdraw.
    expect(screen.queryByTestId('withdraw')).toBeNull();

    // One list: every referral is its own card with one referral status and one short line.
    expect(within(screen.getByTestId('referrals-list')).getAllByTestId(/^referral-card-/)).toHaveLength(7);
    expect(screen.getAllByLabelText('Referral: Joined')).toHaveLength(1);
    expect(screen.getAllByLabelText('Referral: Under review')).toHaveLength(1);
    expect(screen.getByText('Briz is reviewing their store')).toBeTruthy();
    expect(screen.getByText('Didn’t join within 7 days')).toBeTruthy();
    // Reward outcome is separate: earned shows +NPR 200; a paid one says it was paid.
    expect(screen.getAllByText('+NPR 200')).toHaveLength(2);
    expect(screen.getByTestId('referral-reward-ref-gita')).toHaveTextContent('NPR 200 · Paid');
    expect(screen.queryByTestId('referrals-filter-all')).toBeNull();

    // History holds the past payouts and the Withdraw action, inert below the minimum.
    await fireEvent.press(screen.getByTestId('open-withdrawals'));
    expect(screen.getByTestId('payout-details')).toBeTruthy();
    expect(screen.getByTestId('history-withdraw')).toBeDisabled();
    expect(screen.getByTestId('history-caption')).toHaveTextContent(/NPR 100 more to withdraw/);
    expect(within(screen.getByTestId('payout-history')).getAllByTestId(/^payout-row-/)).toHaveLength(1);
  });

  it('keeps Withdraw disabled until the first NPR 500, with no history link yet', async () => {
    await renderReferral('first-below');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(screen.getByTestId('summary-available')).toHaveTextContent('NPR 400');
    expect(screen.getByTestId('withdraw')).toBeDisabled();
    expect(screen.queryByTestId('open-withdrawals')).toBeNull();
  });

  it('runs the first withdrawal from My referrals on one form, then moves withdrawals to the history page', async () => {
    await renderReferral('first-ready');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(screen.getByTestId('withdraw-caption')).toHaveTextContent('Ready to withdraw');

    // One form: amount, your information, payout details, save, summary.
    await fireEvent.press(screen.getByTestId('withdraw'));
    expect(screen.getByTestId('withdraw-amount')).toHaveTextContent('NPR 600');

    // Submitting empty shows what's missing, field by field.
    await fireEvent.press(screen.getByTestId('confirm-withdraw'));
    expect(screen.getByText('Enter your PAN number.')).toBeTruthy();
    expect(screen.getByTestId('withdraw-review')).toBeTruthy();

    // The fields follow the account type.
    await fireEvent.press(screen.getByTestId('withdraw-type-bank'));
    expect(screen.getByTestId('withdraw-bank')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('withdraw-type-esewa'));
    expect(screen.queryByTestId('withdraw-bank')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('withdraw-name'), 'Ram Thapa');
    await fireEvent.changeText(screen.getByTestId('withdraw-pan'), '301234567');
    await fireEvent.changeText(screen.getByTestId('withdraw-number'), '9841000001');
    await fireEvent.press(screen.getByTestId('withdraw-remember'));
    // Summary: the amount, 10% TDS, and what lands in the account.
    expect(screen.getByTestId('summary-amount')).toHaveTextContent('NPR 600');
    expect(screen.getByTestId('summary-tds')).toHaveTextContent('−NPR 60');
    expect(screen.getByTestId('summary-net')).toHaveTextContent('NPR 540');
    await fireEvent.press(screen.getByTestId('confirm-withdraw'));

    // Submitting lands on Withdrawal history with the request pending.
    expect(screen.getByTestId('payout-details')).toBeTruthy();
    expect(screen.getByTestId('withdraw-requested')).toHaveTextContent(/NPR 600 is pending/);
    expect(screen.getByTestId('payout-status-processing')).toBeTruthy();
    expect(screen.queryByTestId('details-method')).toBeNull();

    // Back on My referrals the action is now Withdrawal history.
    await fireEvent.press(screen.getAllByTestId('referral-back').pop() as never);
    expect(screen.queryByTestId('withdraw')).toBeNull();
    expect(screen.getByTestId('open-withdrawals')).toBeTruthy();
    expect(screen.getByTestId('withdraw-status')).toHaveTextContent(/on its way to eSewa/);
  });

  it('shows the empty state on My referrals for a new user', async () => {
    await renderReferral('empty');
    expect(screen.getByTestId('invite-first')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(screen.getByTestId('referrals-empty')).toBeTruthy();
    expect(screen.getByText('No referrals yet')).toBeTruthy();
    expect(screen.getByText('Invite your first seller and earn NPR 200 when they get approved.')).toBeTruthy();
  });

  it('checks the number as it is typed: format on blur, already-invited right away', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('dashboard-invite'));
    expect(screen.getByText('Who are you inviting?')).toBeTruthy();
    // Nothing to send yet.
    expect(screen.getByTestId('send-invitation')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('invite-phone'), '98123');
    expect(screen.queryByText('Enter a 10-digit mobile number, like 98XXXXXXXX')).toBeNull();
    await fireEvent(screen.getByTestId('invite-phone'), 'blur');
    expect(screen.getByText('Enter a 10-digit mobile number, like 98XXXXXXXX')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('invite-phone'), '9841234567');
    expect(screen.getByText("You've already invited Ram's Store")).toBeTruthy();
    expect(screen.getByTestId('send-invitation')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('view-existing-referral'));

    const detail = within(screen.getByTestId('detail-ref-ram'));
    expect(screen.getByTestId('detail-status')).toHaveTextContent('Under review');
    expect(screen.getByTestId('detail-number')).toHaveTextContent('+977 98412 34567 · Invited Oct 24, 2026');
    // Five stages from real dates only: verification is current, approval still to come.
    expect(screen.getByTestId('timeline-invited-done')).toBeTruthy();
    expect(screen.getByTestId('timeline-app_installed-done')).toBeTruthy();
    expect(screen.getByTestId('timeline-registered-done')).toBeTruthy();
    expect(screen.getByTestId('timeline-verification-current')).toBeTruthy();
    expect(screen.getByTestId('timeline-approved-upcoming')).toBeTruthy();
    expect(screen.getByTestId('timeline-verification-current')).toHaveTextContent(/Briz is reviewing their store/);
    expect(screen.getByTestId('detail-info')).toHaveTextContent(/NPR 200 pending/);
    expect(detail.getByText(/\+977/)).toBeTruthy();
  });

  it('picks a contact, prefills the shop name and skips people already invited', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('dashboard-invite'));
    await fireEvent.press(screen.getByTestId('choose-contacts'));
    expect(screen.getByTestId('contact-9841234567')).toBeDisabled();
    expect(screen.getByText('Already invited')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('contact-9812345670'));
    expect(screen.getByTestId('invite-picked')).toHaveTextContent(/Binod Kirana Pasal/);
    expect(screen.getByTestId('invite-shop-name').props.value).toBe('Binod Kirana Pasal');
    expect(screen.getByText('What Binod will receive')).toBeTruthy();
    expect(screen.getByTestId('send-invitation')).not.toBeDisabled();
  });

  it('only adds the referral once the user confirms the invite was sent', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('dashboard-invite'));
    await fireEvent.changeText(screen.getByTestId('invite-phone'), '9812345670');
    expect(screen.getByTestId('message-preview')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('send-invitation'));
    expect(screen.getByText('Did you send the invite?')).toBeTruthy();
    // "Not now" leaves everything as it was: nothing counted yet.
    await fireEvent.press(screen.getByTestId('not-sent'));
    expect(screen.getByTestId('invite-form')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('send-invitation'));
    await fireEvent.press(screen.getByTestId('confirm-sent'));
    expect(screen.getByText('Invite sent')).toBeTruthy();
    expect(screen.getByTestId('invite-sent-note')).toHaveTextContent(/They have until Nov 4 to join/);
    await fireEvent.press(screen.getByTestId('invite-done'));
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(within(screen.getByTestId('referrals')).getAllByTestId(/^referral-card-/)).toHaveLength(8);
  });

  it('blocks inviting at the daily limit', async () => {
    await renderReferral('limit');
    await fireEvent.press(screen.getByTestId('dashboard-invite'));
    expect(screen.getByText("You've sent 5 invites today")).toBeTruthy();
    expect(screen.getByText('You can invite more sellers tomorrow. Invites reset at midnight.')).toBeTruthy();
  });

  it('supports sending a reminder from an active referral detail via the Remind seller sheet', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('link-referrals'));
    await fireEvent.press(screen.getByTestId('referral-card-ref-sita'));

    await fireEvent.press(screen.getByTestId('send-reminder'));
    expect(screen.getByText('Remind seller')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('sheet-send'));
    expect(screen.getByTestId('detail-sent-note')).toBeTruthy();
    expect(screen.getByText('Reminder sent')).toBeTruthy();
  });

  it('opens referral detail as a sheet: earned and cancelled keep the referral Verified', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('link-referrals'));
    await fireEvent.press(screen.getByTestId('referral-card-ref-hari'));
    expect(screen.getByTestId('referral-sheet')).toBeTruthy();
    expect(screen.queryByTestId('prototype-controls')).toBeNull();
    expect(screen.getByTestId('detail-status')).toHaveTextContent('Verified');
    expect(screen.getByTestId('timeline-approved-done')).toHaveTextContent(/you earned NPR 200/);
    expect(screen.getByTestId('detail-info')).toHaveTextContent(/NPR 200 earned.*Not paid yet/);

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-referral-detail-verified-reward-cancelled'));
    expect(screen.getByTestId('detail-status')).toHaveTextContent('Verified');
    expect(screen.getByTestId('detail-info')).toHaveTextContent(/Reward cancelled/);
    expect(screen.getByTestId('detail-reason')).toHaveTextContent(/duplicate/);
  });

  it('offers Invite again on an expired referral, prefilled and ready to send', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('link-referrals'));
    await fireEvent.press(screen.getByTestId('referral-card-ref-krishna'));
    expect(screen.getByTestId('detail-status')).toHaveTextContent('Expired');
    expect(screen.queryByTestId('send-reminder')).toBeNull();
    await fireEvent.press(screen.getByTestId('invite-again'));
    expect(screen.getByTestId('invite-picked')).toHaveTextContent(/Krishna Bhandari/);
    expect(screen.getByTestId('send-invitation')).not.toBeDisabled();
  });

  it('opens Terms & Conditions with all 11 program rules', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('link-terms'));
    expect(screen.getByTestId('terms')).toBeTruthy();
    expect(screen.getByText('Reward amount')).toBeTruthy();
    expect(screen.getByText('Payout requirements')).toBeTruthy();
  });

  it('lists every withdrawal with its status, and shows why one was rejected', async () => {
    await renderReferral('paid');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    await fireEvent.press(screen.getByTestId('open-withdrawals'));

    const history = within(screen.getByTestId('payout-history'));
    expect(history.getAllByTestId(/^payout-row-/)).toHaveLength(3);
    expect(history.getAllByTestId('payout-status-paid')).toHaveLength(2);
    expect(history.getAllByTestId('payout-status-rejected')).toHaveLength(1);
    expect(screen.queryByTestId('prototype-controls')).toBeNull();

    await fireEvent.press(screen.getByTestId('payout-row-po-me-3'));
    expect(screen.getByTestId('payout-remarks')).toHaveTextContent(/eSewa couldn't credit this wallet/);
  });

  it('shows a pending withdrawal next to the rejected one it replaced', async () => {
    await renderReferral('processing');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    await fireEvent.press(screen.getByTestId('open-withdrawals'));
    expect(screen.getByTestId('payout-status-processing')).toHaveTextContent('Pending');
    expect(screen.getByTestId('payout-status-rejected')).toHaveTextContent('Rejected');
  });

  it('requests later payouts from the history page, choosing the amount', async () => {
    await renderReferral('withdraw-choice');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(screen.getByTestId('summary-available')).toHaveTextContent('NPR 1,000');
    await fireEvent.press(screen.getByTestId('open-withdrawals'));
    await fireEvent.press(screen.getByTestId('history-withdraw'));

    // Saved last time, so the form is already filled in.
    expect(screen.getByDisplayValue('Ram Thapa')).toBeTruthy();
    expect(screen.getByDisplayValue('301234567')).toBeTruthy();
    expect(screen.getByTestId('withdraw-amount')).toHaveTextContent('NPR 1,000');
    expect(screen.getByTestId('withdraw-option-600')).toBeTruthy();
    expect(screen.getByTestId('withdraw-option-800')).toBeTruthy();
    expect(screen.getByLabelText('All, NPR 1,000')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('withdraw-option-600'));
    expect(screen.getByTestId('withdraw-amount')).toHaveTextContent('NPR 600');
    expect(screen.getByTestId('withdraw-remaining')).toHaveTextContent('NPR 400 stays in your balance');
    await fireEvent.press(screen.getByTestId('confirm-withdraw'));

    // Back on the same history page: confirmed, pending, the rest still available.
    expect(screen.getByTestId('withdraw-requested')).toHaveTextContent(/NPR 600 is pending/);
    expect(screen.getByTestId('history-available')).toHaveTextContent('NPR 400');
    expect(screen.getByTestId('payout-status-processing')).toBeTruthy();
  });

  it('opens any money-screen state straight from the prototype sheet', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-withdrawal-history-rejected'));
    expect(screen.getByTestId('payout-status-rejected')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-withdraw-payout-request-choose-amount'));
    expect(screen.getByTestId('withdraw-option-800')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-my-referrals-last-one-rejected'));
    expect(screen.getByTestId('withdraw-rejected')).toHaveTextContent(/Withdrawal of NPR 600 rejected/);
    expect(screen.queryByTestId('withdraw-caption')).toBeNull();
  });

  it('shows all seven outcomes in the list and the matching detail states', async () => {
    await renderReferral();
    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-my-referrals-all-seven-outcomes'));
    expect(within(screen.getByTestId('referral-card-ref-bikash')).getByText('Store verification was unsuccessful')).toBeTruthy();
    expect(screen.getByLabelText('Referral: Not approved')).toBeTruthy();
    expect(screen.getByLabelText('Referral: Not eligible')).toBeTruthy();
    // Cancelled reward: still Verified, with the reward outcome shown separately.
    expect(within(screen.getByTestId('referral-card-ref-suman')).getByLabelText('Referral: Verified')).toBeTruthy();
    expect(screen.getByTestId('referral-reward-ref-suman')).toHaveTextContent('Reward cancelled');

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-referral-detail-not-approved'));
    expect(screen.getByTestId('detail-reason')).toHaveTextContent(/Business documents could not be verified/);
    expect(screen.getByTestId('timeline-verification-failed')).toBeTruthy();
    expect(screen.getByTestId('detail-info')).toHaveTextContent(/Store not approved/);
    expect(screen.queryByTestId('send-reminder')).toBeNull();

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-referral-detail-not-eligible'));
    // Only stages that actually happened, then the outcome.
    expect(screen.queryByTestId('timeline-verification-upcoming')).toBeNull();
    expect(screen.getByTestId('timeline-end-ended')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('demo-switcher'));
    await fireEvent.press(screen.getByTestId('state-referral-detail-invited'));
    expect(screen.getByTestId('detail-info')).toHaveTextContent(/left to join/);
    expect(screen.getByTestId('send-reminder')).toBeTruthy();
  });

  it('keeps one payout at a time: a ready balance waits for the pending one', async () => {
    await renderReferral('pending-ready');
    await fireEvent.press(screen.getByTestId('link-referrals'));
    expect(screen.getByTestId('summary-available')).toHaveTextContent('NPR 600');
    expect(screen.getByTestId('withdraw-caption')).toHaveTextContent('Ready · withdraw once your NPR 800 payout is paid');
    expect(screen.getByTestId('withdraw-status')).toHaveTextContent(/NPR 800 on its way/);

    await fireEvent.press(screen.getByTestId('open-withdrawals'));
    expect(screen.getByTestId('history-withdraw')).toBeDisabled();
    expect(screen.getByTestId('history-caption')).toHaveTextContent('Ready · withdraw once your NPR 800 payout is paid');
  });
});
