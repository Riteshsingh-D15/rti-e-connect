/**
 * Intelligent Department Recommendation Engine
 * Powered by exact whole-word boundary rules + admin-registered departments.
 */

import {
  ROUTING_DEPARTMENTS,
  analyzeKeywordRouting,
} from "../../lib/routing-rules.js";

export const DEPARTMENT_MAPPINGS = ROUTING_DEPARTMENTS.map((d) => ({
  department: d.name,
  code: d.code,
  category: d.category,
  keywords: d.keywords,
  description: d.description,
  defaultOfficer: d.defaultOfficer,
}));

/**
 * Recommends the best matching government department based on application text and category.
 * @param {string} text - Combined subject and question of RTI application
 * @param {string} [category] - Optional pre-predicted category
 * @param {Array} [dynamicDepartments] - Optional store departments for custom keywords
 * @param {string} [subjectOnly] - Optional separated subject for higher subject weighting
 */
export function recommendDepartment(
  text = "",
  category = "",
  dynamicDepartments = [],
  subjectOnly = ""
) {
  return analyzeKeywordRouting({
    subject: subjectOnly || text,
    question: subjectOnly ? text : "",
    category,
    dynamicDepartments,
  });
}
