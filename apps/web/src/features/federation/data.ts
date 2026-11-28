import { federation } from "@tokuly/api";
import { api } from "#/lib/api";

export const federationClient = () => api().service(federation.FederationService);

// Keys, queries and rules live in `@tokuly/core/federation`; the folder reads them from here.
export { federationKeys, federationQueries, unavailableText } from "@tokuly/core/federation";
