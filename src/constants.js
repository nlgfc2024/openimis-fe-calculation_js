export const RIGHT_READ = "read";
export const BOOLEAN_TRUE = "true";
export const JSON_EXT = "jsonExt";
export const CALCULATION_RULE = "calculation_rule";
export const OBJECT_FIELD_PATH_REGEX = /OBJECT(\.[a-zA-Z]*)*/g
export const OBJECT_FIELD_PATH_SEPARATOR = ".";
export const VARIABLE_NAME_SEPARATOR = "_";
export const INPUT_VARIABLE_NAME = "INPUT";
export const OBJECT_VARIABLE_NAME = "OBJECT";
// PARAMS.<name> in a formula is the current value of another parameter of the same rule.
export const PARAMS_PATH_REGEX = /PARAMS\.[A-Za-z0-9_]+/g;
export const PARAMS_VARIABLE_NAME = "PARAMS";
// A read-only input whose value is its formula (sent as the default value); it is not stored.
export const COMPUTED_INPUT_TYPE = "computed";
export const CONTEXT_PRODUCT = "product";
export const CONTEXT_BENEFIT_PLAN = "benefitplan";
