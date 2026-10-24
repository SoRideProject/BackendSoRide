const positiveInt = value => Number.isSafeInteger(Number(value)) && Number(value) > 0;
const studentId = value => typeof value === 'string' && /^\d{10}$/.test(value);
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
module.exports = { positiveInt, studentId, text };
