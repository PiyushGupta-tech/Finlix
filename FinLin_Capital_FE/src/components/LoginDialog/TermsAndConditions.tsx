"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";

type TermsAndConditionsProps = {
  isOpen: boolean;
  onClose: () => void;
};

const TermsAndConditions = ({ isOpen, onClose }: TermsAndConditionsProps) => {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="mx-auto max-w-4xl w-full bg-white rounded-lg shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between p-6 border-b">
            <DialogTitle className="text-2xl font-bold text-gray-900">
              Trading Program – Terms & Conditions
            </DialogTitle>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
          <div className="overflow-y-auto p-6 space-y-6 text-gray-700">
            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                1. Acceptance of Terms
              </h3>
              <p className="mb-2">
                1.1 By purchasing a Finlix Capital trading account, the trader confirms acceptance of all terms, rules, and restrictions stated below.
              </p>
              <p>
                1.2 Non-compliance with any rule may result in account termination, profit forfeiture, or payout denial.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                2. Phase 1 – Evaluation
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>2.1 Profit Target: 10% (No time limit)</li>
                <li>2.2 Maximum Daily Drawdown: 3%</li>
                <li>2.3 Maximum Overall Drawdown: 6%</li>
                <li>2.4 Minimum 10 active trading days per month</li>
                <li>2.5 Profit on the best trading day must not exceed 30% of total profits</li>
                <li>2.6 Maximum exposure per position: 40% of account equity</li>
                <li>2.7 Permitted instruments: Equity, Futures, Options</li>
                <li>2.8 Commission: ₹15 per transaction</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                3. Phase 2 – Verification
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>3.1 Profit Target: 8% (No time limit)</li>
                <li>3.2 Maximum Daily Drawdown: 3%</li>
                <li>3.3 Maximum Overall Drawdown: 6%</li>
                <li>3.4 Minimum 15 trading days</li>
                <li>3.5 Minimum 48% winning days</li>
                <li>3.6 Maximum exposure per position: 40% of account balance</li>
                <li>3.7 Trading is prohibited during stock-specific news events, including earnings announcements, RBI policy decisions, and the Union Budget</li>
                <li>3.8 Trading in securities that hit upper or lower circuits on the same day is prohibited</li>
                <li>3.9 Commission: ₹15 per transaction</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                4. Funded Account
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>4.1 Daily Drawdown Limit: 3%</li>
                <li>4.2 Maximum Overall Drawdown: 6%</li>
                <li>4.3 Minimum 15 active trading days</li>
                <li>4.4 Minimum 48% winning days</li>
                <li>4.5 Maximum exposure per position: 40% of account balance</li>
                <li>4.6 All news and circuit-breaker restrictions applicable to Phase 2 shall continue to apply</li>
                <li>4.7 Commission: ₹15 per transaction</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                5. Payout Policy
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>5.1 Traders become eligible for their first payout after 15 calendar days in the funded stage</li>
                <li>5.2 Profit sharing ratio: 60% to the trader, 40% to Finlix Capital</li>
                <li>5.3 Payouts are processed only upon full compliance with all applicable rules</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                6. Prohibited Trading Practices
              </h3>
              <p className="mb-2">
                The following activities are strictly prohibited across all phases and funded accounts:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>6.1 Reverse trading and group hedging across multiple accounts</li>
                <li>6.2 Exploitation of platform or market inefficiencies, including latency arbitrage, tick scalping, and similar practices</li>
                <li>6.3 Use of public or unauthorized third-party Expert Advisors (EAs)</li>
                <li>6.4 Grid trading, one-sided directional betting, or gambling-style strategies</li>
                <li>6.5 High-frequency trading, including trades held for 60 seconds or less, or an unusually high number of trades per hour</li>
                <li>6.6 Aggressive Martingale strategies involving continuous doubling of position sizes after losses</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                7. Monitoring and Enforcement
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>7.1 All trading activity is subject to automated and manual monitoring</li>
                <li>7.2 Finlix Capital reserves the right to suspend, fail, or terminate any account and to cancel payouts in case of rule violations</li>
                <li>7.3 All decisions taken by Finlix Capital shall be final and binding</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                8. Trader Consent
              </h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>8.1 By proceeding, the trader confirms that they have read, understood, and agreed to these Terms & Conditions</li>
                <li>8.2 Acceptance of these terms is mandatory prior to granting trading access</li>
              </ul>
            </section>
          </div>
          <div className="p-6 border-t bg-gray-50">
            <button
              onClick={onClose}
              className="w-full bg-brand-100 text-white px-4 py-2 rounded-lg hover:bg-brand-200 transition-colors"
            >
              I Understand
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default TermsAndConditions;

