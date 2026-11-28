// Provider package public API.

export {
  resolveCandidatesForModelTask,
  resolveModel,
  resolveModelCandidates,
  resolveExplainCandidates,
  resolvedProviderName,
  reportProviderOutcome,
} from "./registry";
export type { ModelSelection } from "./registry";
export { GatewayProvider, gatewayModel, gatewaySolverModel, isGatewayConfigured } from "./gateway";
export {
  type LLMProvider,
  type LLMProviderName,
  type LLMRequest,
  type LLMResult,
  type LLMStreamResult,
  type LLMImageInput,
} from "./types";