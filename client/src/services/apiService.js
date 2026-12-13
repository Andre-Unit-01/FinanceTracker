import { sendApiRequest } from "../repositories/httpRepository.js";

// This service is the application-facing API boundary.
// Pages call apiFetch with a path and token; they do not need to know about fetch or response parsing.
export const apiFetch = (path, token, options) =>
  sendApiRequest(path, token, options);

