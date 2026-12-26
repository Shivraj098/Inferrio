# Unit Economics

## Model and assumptions

The assignment describes Meterline as a seller of discounted committed-use API capacity and a routing gateway. It does not specify a take rate, customer contract size, gross margin, sales cycle, or actual conversion rate. The figures below are therefore an illustrative scenario to make the economics testable, not claims about Meterline's current business.

Assume a target customer routes **$25,000 per month** of eligible list-price API usage through Meterline. For this scenario, assume Meterline retains revenue equal to **5% of eligible routed spend** as its platform/service revenue. Annual revenue per converted customer would be:

`$25,000 × 12 × 5% = $15,000 ARR`

Assume a 60% gross margin after provider, routing and support costs. Annual gross profit contribution per customer would then be `$15,000 × 60% = $9,000`. The 20% committed-capacity discount in the assignment is a customer-price assumption; it is not automatically Meterline's margin. The 5% revenue assumption must be validated with the company before being treated as a real commercial model.

## Acquisition cost by channel

For a small founder-led launch, value time at an assumed $25 per hour and exclude paid advertising. Customers per channel follow the funnel in the next section: 5% of completed reports book a call and 20% of calls become paying customers, so 1% of reports become customers. Over a first quarter I assume the following.

- **Technical content and community posts** (24 hours, `$600`): about 400 completed reports, so `400 × 1% = 4` customers and a CAC of `$600 ÷ 4 = $150`.
- **Founder-led outreach to engineering leads** (16 hours, `$400`): about 200 completed reports, so 2 customers and a CAC of `$400 ÷ 2 = $200`.
- **Meterline-only hand-off** (8 hours, `$200`): reports run inside conversations that are already qualified, so I assume a higher 10% report-to-customer rate on about 20 reports, giving 2 customers and a CAC of `$200 ÷ 2 = $100`.

Together that is `$1,200` for eight customers, a blended CAC of `$150`. These are planning assumptions, not measured campaign results.

## Funnel required for $1M ARR

At `$15,000 ARR` per customer, the number of paying customers required is `$1,000,000 ÷ $15,000 = 66.7`, rounded up to **67 customers**. Assume 5% of completed reports lead to a booked call and 20% of booked calls become paying customers. The report-to-customer conversion is therefore `5% × 20% = 1%`. Inferrio would need approximately **6,700 completed reports** to produce 67 customers, or about `6,700 ÷ 18 = 372` completed reports per month over 18 months. This is a demanding but measurable distribution target. It requires the product to attract companies with sufficient spend, not simply maximize free calculator visits.

At the assumed gross contribution of `$9,000` per customer per year, a `$150` blended CAC would be recovered quickly in the model. That result is only as credible as the assumed 5% revenue rate, 60% margin, retention and conversion rates. Before scaling, Meterline would need to validate willingness to route usage through its gateway, gross margin after provider commitments, sales-cycle length, churn, support costs, and whether the 5% revenue assumption is commercially realistic. The $1M ARR scenario is a target model, not a forecast.
