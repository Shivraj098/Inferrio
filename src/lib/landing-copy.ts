/**
 * Page copy that appears on the landing page. LANDING_COPY.md carries the same
 * text, and a test fails if the two ever differ.
 */
export const FAQ: readonly { question: string; answer: string }[] = [
  {
    "question": "Is my data stored?",
    "answer": "Your workload entries stay in your own browser until you choose to save a report. If you use the plain-English box, your description is sent through our server to Google's Gemini API to turn it into form fields; we use Google's free tier, where Google may use submitted content to improve its products, so please don't paste secrets, customer data or anything confidential. If you save a report, we store the workload numbers and the results so the link works. Your email, and your company name if you give one, are stored privately to send you the link and are never shown on the public report page."
  },
  {
    "question": "How accurate is this?",
    "answer": "It is an estimate, not a quote. Costs are calculated by fixed rules from each provider's published list prices, and every price in the tool links to an official pricing page with the date we checked it. Your savings depend on the numbers you enter. Quality ratings for each model and task come from public benchmarks and provider documentation, and where we had to use judgement we say so. The routing split and the 20% committed-capacity discount are stated assumptions, and the 20% is an assumption for this exercise, not a quote. Test any recommended model on your own prompts before you switch."
  },
  {
    "question": "Which providers and models does it cover?",
    "answer": "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and open-weight models hosted by Groq, with each provider's flagship, mid-tier and smallest current models where they exist. Prices and the check date for each are listed in our pricing sources."
  },
  {
    "question": "Do I need to share my API keys or usage logs?",
    "answer": "No. You only enter rough volumes and token counts, or describe your workload in words. Never paste an API key into the tool."
  },
  {
    "question": "Is it really free, and what is the catch?",
    "answer": "It is free and needs no login. Meterline, the fictional company behind this assignment, sells discounted committed-use LLM capacity, so if your potential savings are large we will offer you a conversation. If your setup is already efficient or the savings are small, the report says so and offers a signup to hear when prices drop for your stack."
  }
];

/** Illustrative placeholders. The page labels them as mocked wherever they appear. */
export const SOCIAL_PROOF: readonly { quote: string; who: string }[] = [
  {
    "quote": "I had no idea our nightly tagging job was running on a frontier model.",
    "who": "mocked example: backend engineer, seed-stage startup"
  },
  {
    "quote": "It showed me which lever was worth the effort, and which one was a rounding error.",
    "who": "mocked example: founder, 5-person team"
  }
];
