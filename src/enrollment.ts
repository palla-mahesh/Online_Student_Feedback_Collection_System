export const ENROLLMENT_FORMAT_REGEX = /^\d{2}(?:SUU|SCU)[A-Z]{2,8}\d{4}$/;

export const DEPT_PROGRAM_INFIX: Record<string, string> = {
  CSE: 'BECS',
  ISE: 'BEIS',
  AIML: 'BEAI',
  DS: 'BEDS',
  ECE: 'BEEC',
  EEE: 'BEEE',
  MECH: 'BEME',
  CIVIL: 'BECV',
  MGMT: 'MBTM',
};

export function getSuggestedEnrollmentPrefix(
  deptCode?: string,
  batchYear = 2024,
  format: 'SUU' | 'SCU' = 'SUU'
): string {
  const yy = String(batchYear).slice(-2).padStart(2, '0');
  const clean = (deptCode || 'CSE').trim().toUpperCase();
  if (format === 'SCU' && clean === 'CSE') {
    return `${yy}SCUBEECS`;
  }
  const infix = DEPT_PROGRAM_INFIX[clean] || `BE${clean.slice(0, 2).padEnd(2, 'X')}`;
  return `${yy}${format}${infix}`;
}

export function isValidEnrollmentFormat(value: string): boolean {
  return ENROLLMENT_FORMAT_REGEX.test(value.trim().toUpperCase());
}

