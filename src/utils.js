export function parseBool(str) {

    if (str.length == null) {
      return str == 1 ? true : false;
    } else {
      return str == "true" ? true : false;
    }
  
}

// A parameter value as a formula variable: numeric text (a select's stored "1") becomes a number.
export function toFormulaValue(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return value;
}
