/**
 * connector-core's search filters plus `company_is_agency`, which the pinned
 * release predates (it is in connector-core 0.9.0). Everything here gives way
 * to the core's own version once the pin moves, and this file can then go.
 */
import {
  JOB_SEARCH_FILTERS as CORE_FILTERS,
  toJobSearchBody as coreSearchBody,
  type FilterDescriptor,
  type JobSearchFilters as CoreSearchFilters,
  type JobSearchPaging,
  type JobSearchRequest as CoreSearchRequest,
} from "@jobo-ai/connector-core";

export type JobSearchFilters = CoreSearchFilters & { company_is_agency?: boolean };
export type JobSearchRequest = CoreSearchRequest & { company_is_agency?: boolean };

const COMPANY_IS_AGENCY: FilterDescriptor = {
  key: "company_is_agency",
  label: "Staffing Agency Jobs",
  kind: "boolean",
  description:
    "false leaves out jobs posted by recruitment and staffing agencies; true returns only theirs. Omit for all jobs.",
};

export const JOB_SEARCH_FILTERS: readonly FilterDescriptor[] = CORE_FILTERS.some(
  (filter) => filter.key === COMPANY_IS_AGENCY.key,
)
  ? CORE_FILTERS
  : CORE_FILTERS.flatMap((filter) =>
      filter.key === "exclude_company_categories" ? [filter, COMPANY_IS_AGENCY] : [filter],
    );

export function toJobSearchBody(filters: JobSearchFilters, paging: JobSearchPaging = {}): JobSearchRequest {
  const body: JobSearchRequest = coreSearchBody(filters, paging);
  // Both values filter: false leaves agencies out, true keeps only them.
  if (typeof filters.company_is_agency === "boolean") body.company_is_agency = filters.company_is_agency;
  return body;
}
