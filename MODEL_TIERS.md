# Model Tiers

Inferrio groups models into four quality tiers for each task type. A user's quality requirement then sets the worst tier the tool will recommend. This file is rendered from `src/lib/engine/tiers.ts`, and a test fails if the two disagree.

## The tiers

| Tier | Meaning |
|---|---|
| 1 | Frontier quality |
| 2 | Strong |
| 3 | Capable for simpler use |
| 4 | Not recommended for this task |

| Quality requirement | Worst tier recommended |
|---|---|
| Must stay frontier | 1 |
| Good enough is fine | 2 |
| Cheapest that works | 3 |

Tier 4 is never recommended. A model the user already runs keeps its own tier, which is used only to describe the trade-off.

## How a model gets its tier

Each model belongs to one of four classes. The class and the task type give the tier through the matrix below.

| Class | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step |
|---|---|---|---|---|---|---|
| Frontier | 1 | 1 | 1 | 1 | 1 | 1 |
| Strong | 2 | 2 | 2 | 2 | 2 | 2 |
| Efficient | 3 | 2 | 2 | 3 | 3 | 4 |
| Micro | 4 | 3 | 3 | 4 | 4 | 4 |

**The matrix is judgement.** There is no public benchmark that rates a small model on classification versus code in the way the matrix does. The pattern follows how providers themselves describe small models: Google positions Gemini 3.5 Flash-Lite for high-volume agentic tasks, translation and simple data processing, and OpenAI positions GPT-6 Luna for focused, high-volume tasks (sources in the table below). Small models are therefore rated acceptable on bounded work (classification, extraction, summarisation) and weaker on open-ended work (code, retrieval answers, multi-step agents). Where a small model's output matters, test it on your own prompts.

## Evidence for each model

Evidence strength is one of: **measured** (an independent benchmark score was read), **provider-positioning** (the provider's own documentation describes the model's role) or **judgement** (no source found for the placement). Only measured and provider-positioning placements are ever used to *recommend* a model. Judgement placements are listed for transparency and used only to describe a model the user already runs.

| Model | Class | Evidence strength | Evidence | Sources |
|---|---|---|---|---|
| GPT-6.3 Astra (`openai-gpt-6-3-astra`) | Frontier | measured | Artificial Analysis Intelligence Index v5: 64, second place in the December 2026 snapshot. | https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence |
| GPT-6.2 Sol (`openai-gpt-6-2-sol`) | Strong | measured | Artificial Analysis Intelligence Index v5: 57 on the December 2026 leaderboard, below the frontier group. | https://www.entagl.com/blog/ai-models-december-2026-gpt-6-3-claude-fable-gemini-neon |
| GPT-6.1 Terra (`openai-gpt-6-1-terra`) | Strong | provider-positioning | OpenAI describes it as a fast, efficient model for visual reasoning, computer use and writing; priced between Sol and Luna. No independent score was read. | https://developers.openai.com/api/docs/models/gpt-6.1-terra |
| GPT-6 Luna (`openai-gpt-6-luna`) | Efficient | measured | OpenAI calls it its most efficient model for focused, high-volume tasks. Artificial Analysis Intelligence Index v5: 21 (high effort), far below the frontier group. | https://developers.openai.com/api/docs/models/gpt-6-luna<br>https://artificialanalysis.ai/leaderboards/models |
| Claude Fable 5.2 (`anthropic-claude-fable-5-2`) | Frontier | measured | Artificial Analysis Intelligence Index v5: 65, the highest score in the December 2026 snapshot. | https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence |
| Claude Opus 5.5 (`anthropic-claude-opus-5-5`) | Frontier | measured | Artificial Analysis Intelligence Index v5: 59, within a few points of the top. | https://artificialanalysis.ai/leaderboards/models<br>https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1 |
| Claude Sonnet 5.5 (`anthropic-claude-sonnet-5-5`) | Strong | provider-positioning | Anthropic positions it as the high-performance model for coding and agents, below Opus. No independent score was read. | https://claude.com/api |
| Claude Haiku 5.5 (`anthropic-claude-haiku-5-5`) | Efficient | judgement | The smallest Claude tier and priced like the other efficient models; no independent score or positioning text was read. | https://platform.claude.com/docs/en/about-claude/pricing |
| Gemini 4 Carbon (`google-gemini-4-carbon`) | Frontier | measured | Artificial Analysis Intelligence Index v5: 60 on the leaderboard (59 when first published, #1 at launch). | https://artificialanalysis.ai/leaderboards/models<br>https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1 |
| Gemini 4 Neon (`google-gemini-4-neon`) | Frontier | measured | Artificial Analysis Intelligence Index v5: 62. | https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence |
| Gemini 4 Hydrogen (`google-gemini-4-hydrogen`) | Strong | provider-positioning | Google positions it as cutting-edge intelligence with speed and efficiency for everyday coding and agentic work, below Neon. No independent score was read. | https://aistudio.google.com/docs/pricing |
| Gemini 3.5 Flash-Lite (`google-gemini-3-5-flash-lite`) | Efficient | provider-positioning | Google describes it as cost-efficient, optimised for high-volume agentic tasks, translation and simple data processing. | https://aistudio.google.com/docs/pricing |
| Mistral Large 4 (`mistral-large-4`) | Strong | judgement | Mistral lists it as its flagship generalist model, but no independent score was read; placed in the strong class on its flagship status and price. | https://docs.mistral.ai/inference/pricing |
| Ministral 3 14B (`mistral-ministral-3-14b`) | Efficient | provider-positioning | Mistral positions it as an edge-focused model. It is treated conservatively as efficient rather than frontier general-purpose quality. | https://docs.mistral.ai/models/model-cards/ministral-3-14b-25-12 |
| Mistral Small 4 (`mistral-small-4`) | Efficient | judgement | Mistral describes it as a hybrid instruct-and-reasoning multimodal model; no independent task-specific score was read, so it is not automatically recommended. | https://docs.mistral.ai/models/mistral-small-4-0-26-03 |
| Ministral 3 3B (`mistral-ministral-3-3b`) | Micro | provider-positioning | Mistral positions the Ministral 3 family as lightweight, edge-class models; the 3B is its smallest. | https://mistral.ai/pricing/api/ |
| DeepSeek V4 Pro (`deepseek-v4-pro`) | Efficient | measured | Artificial Analysis Intelligence Index v5: 23 at maximum effort, in the same range as the efficient models and well below the frontier group, despite the "Pro" name. | https://artificialanalysis.ai/leaderboards/models |
| DeepSeek V4.1 Flash-1214 (`deepseek-flash`) | Efficient | provider-positioning | The 2026-12-14 release reports stronger agentic capability and task-specific coding/agent benchmark results; the class remains conservative for general recommendations. | https://api-docs.deepseek.com/updates/<br>https://api-docs.deepseek.com/news/news261214/ |
| Qwen 3.8 27B (Groq) (`groq-qwen3-8-27b`) | Efficient | judgement | A 27B open-weight model that Groq serves as a preview; no independent score was read. | https://console.groq.com/docs/models |
| GPT-OSS 120B (Groq) (`groq-gpt-oss-120b`) | Efficient | judgement | An open-weight model of about 120B parameters served by Groq; no independent score was read. | https://console.groq.com/docs/models |
| GPT-OSS 20B (Groq) (`groq-gpt-oss-20b`) | Micro | judgement | An open-weight model of about 20B parameters, the smaller of Groq's two GPT-OSS models; no independent score was read. | https://console.groq.com/docs/models |

## Provider catalogue limitations

- **DeepSeek exposes only two current API model choices in its official model/pricing documentation:** V4 Pro and V4.1 Flash. The catalogue includes both and does not invent a third model to fill a mid-tier slot. This is a provider limitation against the assignment's three-tier-per-provider target and is disclosed rather than hidden.
- Mistral Medium 3.5 is deprecated (since 2026-10-31; retirement 2027-04-30) and has been replaced by the current Ministral 3 14B model in this catalogue.

## Where judgement was used, and what the evidence does not show

- **Independent scores are read for only some models.** The Artificial Analysis Intelligence Index v5 snapshot (11 to 16 December 2026, from the article and leaderboard linked above) gave scores for the frontier group, GPT-6.2 Sol, DeepSeek V4 Pro and GPT-6 Luna. No score was read for the other models, so their classes rest on provider positioning or judgement.
- **The frontier class spans a few points.** Claude Fable 5.2 scores 65, GPT-6.3 Astra 64, Gemini 4 Neon 62, Gemini 4 Carbon 60 and Claude Opus 5.5 59 on that index. They are all treated as tier 1 on every task, so a frontier line can be moved between them; a difference of a few index points may still matter for a particular prompt.
- **One index is not every task.** The Intelligence Index is a broad measure and does not rate classification, summarisation or retrieval answers separately. The per-task part of the matrix is judgement.
- **DeepSeek V4 Pro is placed in the efficient class on its measured score** (23 at maximum effort, in the range of the other efficient models), even though its name suggests a larger tier.
- **Judgement-only placements:** Mistral Large 4, Claude Haiku 5.5, Mistral Small 4, GPT-OSS 120B (Groq), Qwen 3.8 27B (Groq), GPT-OSS 20B (Groq). They are never recommended by the tool until a public source for their placement is added.
- **Scores change.** Rankings were read in December 2026 and will move; this file should be re-checked whenever pricing is re-checked.
