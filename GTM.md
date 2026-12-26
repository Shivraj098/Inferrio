# Go-to-Market Strategy

## Target user

The initial target is a **Head of Engineering or CTO at a seed-to-Series-A B2B SaaS company** that has put at least one AI-powered feature into production and is paying for model APIs across more than one workload. The person is accountable for cloud and API spend but may not have a dedicated FinOps or ML-platform team. Inferrio is most useful when the first few production bills arrive, when request volume grows, or when a team is considering moving from a prototype model to a higher-capability model and wants to understand the cost impact first.

The trigger is specific: a monthly invoice rises, a support chatbot or RAG feature moves from pilot to production, a coding workflow begins using API credits heavily, or a team discovers that classification and summarization are being sent to the same expensive model as complex reasoning. The likely search is practical rather than academic: “LLM API cost calculator”, “reduce OpenAI API cost”, “Claude API monthly spend”, or “prompt caching savings calculator”.

## First 100 users without paid advertising

The first 30 days would use three focused activities. First, publish a short technical walkthrough showing one realistic multi-workload calculation, with the input assumptions and source prices visible. Share it where engineering practitioners already discuss deployment costs: r/LangChain, r/LocalLLaMA, r/LLMDevs, r/developersIndia, Indie Hackers, the Hacker News Show HN thread, and relevant MLOps and AI engineering communities. Each post should answer a real question and disclose that Inferrio is an early tool, not present promotional claims as community endorsement. Second, use founder-led outreach to engineering leads who publicly discuss production LLM features. Offer to run their workload through the calculator with them; do not ask for credentials, prompts, or confidential billing exports. Third, publish a small set of examples covering classification, coding and RAG workloads so visitors can see how task type, cache eligibility and output-token volume change the economics.

A practical first-month target is 100 unique visitors who start a workload, 60 completed reports, 15 saved or shared reports, and 3 qualified follow-up requests (5% of completed reports, as assumed in UNIT_ECONOMICS.md). These are operating targets, not existing results. Track the funnel and revise the landing message if users start but do not complete an analysis.

## Meterline-only distribution

The channel that a generic calculator cannot reproduce is a contextual hand-off from Meterline's own committed-capacity and marketplace relationships. When a team evaluates or purchases discounted AI/API capacity through Meterline, Meterline can offer an Inferrio analysis of that team's model mix as a useful pre-sales or renewal tool. This makes the report a qualified conversation starter rather than a broad, untargeted lead magnet.

## Research signals and limits

Public discussions reviewed for this assignment point to workload-specific costs, developer coding spend, unbudgeted recurring RAG costs, and the interaction between caching and routing. One independent researcher reported spending $150–$200 in total to label about 75,000 YouTube comments with the OpenAI API; this is a project total, not monthly spend ([source](https://www.reddit.com/r/LocalLLaMA/comments/191hrjq/api_vs_local_setup_for_research/)). A developer said they purchased roughly $1,000 per month in direct Anthropic API credits for coding work ([source](https://www.reddit.com/r/ClaudeAI/comments/1uj22cw/have_i_been_lighting_1kmonth_on_fire_buying/)). A B2B SaaS operator described about $1,800 per month in ongoing costs for a production RAG chatbot, but did not clearly confirm the direct API billing mechanism ([source](https://www.reddit.com/user/Nice-Amphibian2140/comments/1u87wqy/tried-building-ai-three-different-ways-at-our/)). Other public threads discuss caching, routing and batch trade-offs, but their savings figures are self-reported anecdotes. These are public accounts, not direct interviews or independently verified market statistics. They inform the problems worth testing; they do not establish demand or conversion rates.

For week one, I would look for 20 workload starts, 10 completed reports, 3 saved/shared reports and at least 2 conversations with qualified engineering leads. The first goal is not traffic volume: it is evidence that the intended user understands the report and finds the recommendations credible.
