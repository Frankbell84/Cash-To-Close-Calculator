/*
 * Cash to Close Calculator Logic
 *
 * This script powers the cash‑to‑close calculator. It listens for
 * input changes, sets sensible defaults based on loan type, computes
 * individual components (down payment, closing costs, prepaids,
 * credits, emergency fund) and then aggregates them into a final
 * "cash to close" figure. The calculator also highlights the gap
 * between your current savings and the cash required so you can
 * plan accordingly.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Element references
  const purchasePriceInput = document.getElementById('purchase-price');
  const loanTypeInput = document.getElementById('loan-type');
  const downPaymentPercentInput = document.getElementById('down-payment-percent');
  const upfrontFeePercentInput = document.getElementById('upfront-fee-percent');
  const financeUpfrontFeeCheckbox = document.getElementById('finance-upfront-fee');
  const downPaymentAmountDisplay = document.getElementById('down-payment-amount');
  const upfrontFeeAmountDisplay = document.getElementById('upfront-fee-amount');

  // Closing cost inputs
  const closingCostPercentInput = document.getElementById('closing-cost-percent');
  const inspectionCostInput = document.getElementById('inspection-cost');
  const appraisalCostInput = document.getElementById('appraisal-cost');
  const otherClosingCostInput = document.getElementById('other-closing-costs');
  const totalClosingCostsDisplay = document.getElementById('total-closing-costs');

  // Prepaids/escrows inputs
  const annualInsuranceInput = document.getElementById('annual-insurance');
  const insurancePrepaidMonthsInput = document.getElementById('insurance-prepaid-months');
  const annualPropertyTaxInput = document.getElementById('annual-property-tax');
  const escrowMonthsInput = document.getElementById('escrow-months');
  const interestRateInput = document.getElementById('interest-rate');
  const prepaidInterestDaysInput = document.getElementById('prepaid-interest-days');
  const prepaidInsuranceDisplay = document.getElementById('prepaid-insurance');
  const escrowDepositDisplay = document.getElementById('escrow-deposit');
  const prepaidInterestDisplay = document.getElementById('prepaid-interest');
  const totalPrepaidsDisplay = document.getElementById('total-prepaids');

  // Credits inputs
  const earnestMoneyInput = document.getElementById('earnest-money');
  const sellerCreditsInput = document.getElementById('seller-credits');
  const otherCreditsInput = document.getElementById('other-credits');
  const totalCreditsDisplay = document.getElementById('total-credits');

  // Emergency fund inputs
  const monthlyExpensesInput = document.getElementById('monthly-expenses');
  const emergencyMonthsInput = document.getElementById('emergency-months');
  const emergencyFundDisplay = document.getElementById('emergency-fund');

  // Savings input
  const currentSavingsInput = document.getElementById('current-savings');

  // Summary outputs
  const summaryDownDisplay = document.getElementById('summary-down');
  const summaryUpfrontDisplay = document.getElementById('summary-upfront');
  const summaryClosingDisplay = document.getElementById('summary-closing');
  const summaryPrepaidsDisplay = document.getElementById('summary-prepaids');
  const summaryEmergencyDisplay = document.getElementById('summary-emergency');
  const summarySubtotalDisplay = document.getElementById('summary-subtotal');
  const summaryTotalCreditsDisplay = document.getElementById('summary-total-credits');
  const summaryCashCloseDisplay = document.getElementById('summary-cash-close');
  const summarySavingsDisplay = document.getElementById('summary-savings');
  const summaryShortfallDisplay = document.getElementById('summary-shortfall');

  const calculateBtn = document.getElementById('calculate-btn');

  /**
   * Format a number as US currency.
   * @param {number} value
   * @returns {string}
   */
  function formatCurrency(value) {
    const number = parseFloat(value) || 0;
    return number.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    });
  }

  /**
   * Set default percentages based on selected loan type.
   * Conventional: 20% down, 0% upfront fee.
   * FHA: 3.5% down, 1.75% upfront fee.
   * VA: 0% down, 2.3% upfront fee (typical first use). This is a simplification.
   * USDA: 0% down, 1% upfront fee.
   * Custom: keep user inputs.
   */
  function setLoanDefaults() {
    const type = loanTypeInput.value;
    if (type === 'custom') return;
    if (type === 'conventional') {
      downPaymentPercentInput.value = 20;
      upfrontFeePercentInput.value = 0;
      financeUpfrontFeeCheckbox.checked = true;
    } else if (type === 'fha') {
      downPaymentPercentInput.value = 3.5;
      upfrontFeePercentInput.value = 1.75;
      financeUpfrontFeeCheckbox.checked = true;
    } else if (type === 'va') {
      downPaymentPercentInput.value = 0;
      // VA funding fee varies by service and down payment. 2.3% is common for first use.
      upfrontFeePercentInput.value = 2.3;
      financeUpfrontFeeCheckbox.checked = true;
    } else if (type === 'usda') {
      downPaymentPercentInput.value = 0;
      upfrontFeePercentInput.value = 1.0;
      financeUpfrontFeeCheckbox.checked = true;
    }
    updateDownAndUpfrontDisplays();
  }

  /**
   * Compute and update the down payment and upfront fee amounts in the
   * top of the page. Uses the current purchase price, down payment
   * percentage, upfront fee percentage, and financing flag.
   */
  function updateDownAndUpfrontDisplays() {
    const price = parseFloat(purchasePriceInput.value) || 0;
    const downPct = parseFloat(downPaymentPercentInput.value) || 0;
    const baseLoan = price * (1 - downPct / 100);
    const upfrontPct = parseFloat(upfrontFeePercentInput.value) || 0;
    const upfrontAmount = baseLoan * upfrontPct / 100;
    const downAmount = price * downPct / 100;
    const finance = financeUpfrontFeeCheckbox.checked;
    const cashUpfront = finance ? 0 : upfrontAmount;
    downPaymentAmountDisplay.textContent = formatCurrency(downAmount);
    upfrontFeeAmountDisplay.textContent = formatCurrency(cashUpfront);
  }

  /**
   * Compute total closing costs based on percentage and extra fees.
   * @returns {number}
   */
  function computeClosingCosts() {
    const price = parseFloat(purchasePriceInput.value) || 0;
    const closingPct = parseFloat(closingCostPercentInput.value) || 0;
    const baseClosing = price * closingPct / 100;
    const inspection = parseFloat(inspectionCostInput.value) || 0;
    const appraisal = parseFloat(appraisalCostInput.value) || 0;
    const other = parseFloat(otherClosingCostInput.value) || 0;
    const total = baseClosing + inspection + appraisal + other;
    totalClosingCostsDisplay.textContent = formatCurrency(total);
    return total;
  }

  /**
   * Compute prepaids and escrows. Returns an object with individual
   * components and total.
   * @returns {{prepaidInsurance: number, escrowDeposit: number, prepaidInterest: number, total: number}}
   */
  function computePrepaids() {
    const price = parseFloat(purchasePriceInput.value) || 0;
    const downPct = parseFloat(downPaymentPercentInput.value) || 0;
    const baseLoan = price * (1 - downPct / 100);
    const upfrontPct = parseFloat(upfrontFeePercentInput.value) || 0;
    const upfrontAmount = baseLoan * upfrontPct / 100;
    const finance = financeUpfrontFeeCheckbox.checked;
    // Loan amount used for interest calculation includes financed upfront fee if financed
    const loanAmount = finance ? (baseLoan + upfrontAmount) : baseLoan;
    // Prepaid insurance
    const annualInsurance = parseFloat(annualInsuranceInput.value) || 0;
    const monthsPrepaid = parseFloat(insurancePrepaidMonthsInput.value) || 0;
    const prepaidInsurance = annualInsurance * monthsPrepaid / 12;
    // Escrow deposit (cushion)
    const annualPropertyTax = parseFloat(annualPropertyTaxInput.value) || 0;
    const escrowMonths = parseFloat(escrowMonthsInput.value) || 0;
    const escrowDeposit = (annualInsurance / 12 + annualPropertyTax / 12) * escrowMonths;
    // Prepaid interest
    const rate = parseFloat(interestRateInput.value) || 0;
    const days = parseFloat(prepaidInterestDaysInput.value) || 0;
    const prepaidInterest = (loanAmount * rate / 100 / 365) * days;
    const total = prepaidInsurance + escrowDeposit + prepaidInterest;
    prepaidInsuranceDisplay.textContent = formatCurrency(prepaidInsurance);
    escrowDepositDisplay.textContent = formatCurrency(escrowDeposit);
    prepaidInterestDisplay.textContent = formatCurrency(prepaidInterest);
    totalPrepaidsDisplay.textContent = formatCurrency(total);
    return {
      prepaidInsurance,
      escrowDeposit,
      prepaidInterest,
      total,
    };
  }

  /**
   * Compute total credits.
   * @returns {number}
   */
  function computeCredits() {
    const earnest = parseFloat(earnestMoneyInput.value) || 0;
    const seller = parseFloat(sellerCreditsInput.value) || 0;
    const other = parseFloat(otherCreditsInput.value) || 0;
    const total = earnest + seller + other;
    totalCreditsDisplay.textContent = formatCurrency(total);
    return total;
  }

  /**
   * Compute emergency fund.
   * @returns {number}
   */
  function computeEmergencyFund() {
    const monthlyExp = parseFloat(monthlyExpensesInput.value) || 0;
    const months = parseFloat(emergencyMonthsInput.value) || 0;
    const fund = monthlyExp * months;
    emergencyFundDisplay.textContent = formatCurrency(fund);
    return fund;
  }

  /**
   * Compute all values and update summary table.
   */
  function calculateSummary() {
    const price = parseFloat(purchasePriceInput.value) || 0;
    const downPct = parseFloat(downPaymentPercentInput.value) || 0;
    const baseLoan = price * (1 - downPct / 100);
    const upfrontPct = parseFloat(upfrontFeePercentInput.value) || 0;
    const upfrontAmount = baseLoan * upfrontPct / 100;
    const downAmount = price * downPct / 100;
    const finance = financeUpfrontFeeCheckbox.checked;
    const cashUpfront = finance ? 0 : upfrontAmount;

    // Compute closing costs and prepaids
    const totalClosing = computeClosingCosts();
    const prepaids = computePrepaids();
    const totalCredits = computeCredits();
    const emergencyFund = computeEmergencyFund();
    const currentSavings = parseFloat(currentSavingsInput.value) || 0;
    // Subtotal before credits: down payment + cash upfront fee + closing + prepaids + emergency fund
    const subtotal = downAmount + cashUpfront + totalClosing + prepaids.total + emergencyFund;
    const netCash = subtotal - totalCredits;
    const shortfall = netCash - currentSavings;
    // Update summary displays
    summaryDownDisplay.textContent = formatCurrency(downAmount);
    summaryUpfrontDisplay.textContent = formatCurrency(cashUpfront);
    summaryClosingDisplay.textContent = formatCurrency(totalClosing);
    summaryPrepaidsDisplay.textContent = formatCurrency(prepaids.total);
    summaryEmergencyDisplay.textContent = formatCurrency(emergencyFund);
    summarySubtotalDisplay.textContent = formatCurrency(subtotal);
    summaryTotalCreditsDisplay.textContent = formatCurrency(totalCredits);
    summaryCashCloseDisplay.textContent = formatCurrency(netCash);
    summarySavingsDisplay.textContent = formatCurrency(currentSavings);
    summaryShortfallDisplay.textContent = formatCurrency(shortfall);
  }

  // Event listeners
  loanTypeInput.addEventListener('change', () => {
    setLoanDefaults();
    calculateSummary();
  });
  // Update down/upfront on input changes
  purchasePriceInput.addEventListener('input', () => {
    updateDownAndUpfrontDisplays();
    calculateSummary();
  });
  downPaymentPercentInput.addEventListener('input', () => {
    updateDownAndUpfrontDisplays();
    calculateSummary();
  });
  upfrontFeePercentInput.addEventListener('input', () => {
    updateDownAndUpfrontDisplays();
    calculateSummary();
  });
  financeUpfrontFeeCheckbox.addEventListener('change', () => {
    updateDownAndUpfrontDisplays();
    calculateSummary();
  });
  // Update closing cost display and recalculate summary on change
  closingCostPercentInput.addEventListener('input', () => {
    computeClosingCosts();
    calculateSummary();
  });
  inspectionCostInput.addEventListener('input', () => {
    computeClosingCosts();
    calculateSummary();
  });
  appraisalCostInput.addEventListener('input', () => {
    computeClosingCosts();
    calculateSummary();
  });
  otherClosingCostInput.addEventListener('input', () => {
    computeClosingCosts();
    calculateSummary();
  });
  // Prepaids watchers
  annualInsuranceInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  insurancePrepaidMonthsInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  annualPropertyTaxInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  escrowMonthsInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  interestRateInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  prepaidInterestDaysInput.addEventListener('input', () => {
    computePrepaids();
    calculateSummary();
  });
  // Credits watchers
  earnestMoneyInput.addEventListener('input', () => {
    computeCredits();
    calculateSummary();
  });
  sellerCreditsInput.addEventListener('input', () => {
    computeCredits();
    calculateSummary();
  });
  otherCreditsInput.addEventListener('input', () => {
    computeCredits();
    calculateSummary();
  });
  // Emergency watchers
  monthlyExpensesInput.addEventListener('input', () => {
    computeEmergencyFund();
    calculateSummary();
  });
  emergencyMonthsInput.addEventListener('input', () => {
    computeEmergencyFund();
    calculateSummary();
  });
  // Summary watchers: update on calculation button
  calculateBtn.addEventListener('click', () => {
    calculateSummary();
  });
  // Update summary when savings changes
  currentSavingsInput.addEventListener('input', () => {
    calculateSummary();
  });
  // Initial default setup
  setLoanDefaults();
  updateDownAndUpfrontDisplays();
  computeClosingCosts();
  computePrepaids();
  computeCredits();
  computeEmergencyFund();
  calculateSummary();
});