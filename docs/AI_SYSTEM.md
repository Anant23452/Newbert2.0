# AI behavior and evaluation

This page describes the current implementation and the next evaluation work. Older milestone documents contain useful design detail, but may describe earlier versions or proposed capabilities.

## Product contract

Newbert helps a student inspect evidence, compare it with a target, and choose useful preparation work. Its coverage values are product calculations over available evidence and curated requirements. They are not calibrated probabilities of selection, salary, an interview or an offer.

## Implementation map

| Capability | Deterministic responsibility | Model responsibility | Source |
| --- | --- | --- | --- |
| Readiness | Normalize available data, calculate benchmark coverage, gaps and priorities | Explain supplied results, with a deterministic fallback | [Readiness service](../newbert-backend/services/readinessService.js), [explanation](../newbert-backend/services/readinessExplanationService.js) |
| Job requirements | Validate shapes, enums, values and supporting JD evidence; normalize aliases | Propose structured extraction from supplied job text | [JD analysis](../newbert-backend/services/jobJdAnalysisService.js) |
| Job matching | Evaluate explicit eligibility and requirement coverage | Explain the calculated match, when requested | [Matching](../newbert-backend/services/jobMatchingService.js), [explanation](../newbert-backend/services/jobMatchExplanationService.js) |
| Roadmap | Choose and order actions from available gaps and goals | Explain existing actions/phases; cannot supply a new score | [Priority service](../newbert-backend/services/studentIntelligence/roadmapPriorityService.js), [explanation](../newbert-backend/services/roadmapExplanationService.js) |
| Alumni interviews | Validate fields, preserve review/publication state and source distinctions | Assist extraction of user-provided answers | [Alumni AI](../newbert-backend/services/alumniAIService.js), [validation](../newbert-backend/services/alumniChatValidation.js) |
| Study assistance | Saved catalog, lesson/progress rules and validated draft handling | Optional explanations and draft assistance | [Study assistant](../newbert-backend/services/studyAssistantService.js), [draft service](../newbert-backend/services/studyDraftService.js) |
| Resume review | Browser-side PDF/text extraction, tracked-keyword comparison, manual editing and export | No LLM rewrite in the current resume screen | [Resume review](../newbert-frontend/src/utils/resumeReview.js) |

The provider adapter is [`geminiProvider.js`](../newbert-backend/services/ai/geminiProvider.js), through [`aiService.js`](../newbert-backend/services/ai/aiService.js). It uses `@google/genai`, configurable model selection, request timeouts and normalized public errors. API keys stay on the server.

## Failure and uncertainty

The readiness, job and roadmap explanation paths have deterministic fallbacks. Other model-dependent features may return a configuration, timeout or provider error; do not assume every AI endpoint works without a configured provider.

Unavailable source data must remain distinguishable from a negative signal. GitHub patterns support evidence of usage, not proof of expertise. Public LeetCode activity is incomplete and must not be presented as a complete topic-mastery record. Demo data and test fixture outcomes do not establish user traction or predictive validity.

## Existing verification

The test suite includes deterministic calculation cases, malformed/extraneous extraction output, evidence provenance, provider failure, incomplete data, privacy and profile-sync behavior. See:

- [`jobExtractionService.test.js`](../newbert-backend/tests/jobExtractionService.test.js)
- [`jobMatchingService.test.js`](../newbert-backend/tests/jobMatchingService.test.js)
- [`readinessService.test.js`](../newbert-backend/tests/readinessService.test.js)
- [`roadmapEngine.test.js`](../newbert-backend/tests/roadmapEngine.test.js)
- [`evidenceEngine.test.js`](../newbert-backend/tests/evidenceEngine.test.js)
- [`aiProviderErrors.test.js`](../newbert-backend/tests/aiProviderErrors.test.js)

These checks verify implementation behavior. They do not establish the factual quality of every model response or whether a recommendation improves student outcomes.

## Next evaluation milestone

1. Build a versioned set of representative, permitted job descriptions with human-reviewed requirement/evidence labels. Include incomplete and contradictory inputs.
2. Compare deterministic extraction with the configured model-assisted path on a held-out portion. Report field precision/recall, unsupported requirements, missing fields and invalid-output rate.
3. Review explanation faithfulness: every material claim should be traceable to the supplied evidence or explicitly identified as a suggestion.
4. Record the exact model, prompt/configuration version, latency, retries/fallbacks and provider usage for each run. Use a fixture mode for repeatable CI and an explicitly enabled live mode for provider evaluation.
5. Run a small consented student pilot to measure whether users understand and complete the next actions. Keep engagement and learning/placement outcomes separate.

No evaluation metrics or pilot results are claimed here until those runs exist. Model training or a larger retrieval system should follow a demonstrated product need and a suitable data/evaluation plan.
