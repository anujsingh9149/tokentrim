# Metrics

## North Star: qualified reports per week
A **qualified report** is a completed report with estimated savings above $1,000 per month where the visitor left an email. This is the product's real output: leads Meterline can actually sell to. It is not daily active users, because people use a cost tool a few times a year. It also rewards honest output, because we only count savings the engine genuinely found.

## Three input metrics
1. **Calculator completion rate:** visitors who start the form and reach results. Shows whether the form, and the AI intake that helps fill it, is easy enough.
2. **Results-to-email rate:** results views that leave an email. Shows whether the numbers earn enough trust to ask for a contact.
3. **Share loop rate:** public report page views per saved report, and the share of those visitors who start their own calculation. Shows whether the link preview actually brings new users.

## What to instrument first
Five events, each tagged with a savings band (under $50, $50 to $1,000, over $1,000), so we can see the funnel by value:
- calculator_started
- results_viewed
- email_submitted
- public_report_viewed (and whether it led to calculator_started)
- call_booked

Also log AI intake outcomes (success, fallback, cap reached) to see how often the manual fallback is used and what the AI costs per report.

## What would make us change direction
- **Under 5% of results show over $1,000 in savings** after about 300 results. Our audience is too small, so we would target bigger teams or move to the gateway shadow-mode offer.
- **Under 1% results-to-email**, even with good completion. People do not trust or value the output enough.
- **Under 10% of qualified leads book a call.** The Meterline offer is the weak part, not the calculator, and we would rework the offer and follow-up before getting more traffic.
