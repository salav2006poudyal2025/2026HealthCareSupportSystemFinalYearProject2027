function isValidPhoneNumber(value) {
  if (typeof value !== "string" || !/^\+?[0-9\s().-]+$/.test(value.trim())) return false;
  const digitCount = (value.match(/\d/g) || []).length;
  return digitCount >= 3 && digitCount <= 15;
}

module.exports = { isValidPhoneNumber };
