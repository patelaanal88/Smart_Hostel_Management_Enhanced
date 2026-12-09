export function normalizeStudentId(value: string) {
  return value.trim().toUpperCase();
}

export function validateCredentials(username: string, password: string) {
  if (!/^ST[0-9]{4}$/.test(normalizeStudentId(username))) {
    return 'Enter a student registration number in the format ST1234.';
  }
  if (!password.trim()) {
    return 'Enter your password.';
  }
  return null;
}
