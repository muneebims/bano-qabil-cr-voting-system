export interface ValidationResult {
  isValid: boolean;
  error?: string;
  cleanId?: string;
}

/**
 * Validates HITMS Student IDs / Roll Numbers (4–16 alphanumeric characters or hyphens, e.g., 24CS015 or 1384021)
 * Optionally enforces a batch/department prefix configured by the admin (e.g., "24CS").
 */
export function validateStudentId(rawId: string, requiredPrefix = ''): ValidationResult {
  const trimmed = (rawId || '').trim().toUpperCase();

  if (!trimmed) {
    return {
      isValid: false,
      error: 'Student ID cannot be empty. Please enter your HITMS Roll Number / ID.'
    };
  }

  if (!/^[A-Z0-9-]{4,16}$/.test(trimmed)) {
    return {
      isValid: false,
      error: 'Invalid HITMS Student ID. Use 4 to 16 letters, numbers, or hyphens (e.g., 24CS015 or 1384021).'
    };
  }

  const cleanPrefix = (requiredPrefix || '').trim().toUpperCase();
  if (cleanPrefix && !trimmed.startsWith(cleanPrefix)) {
    return {
      isValid: false,
      error: `This election is restricted to Student IDs starting with "${cleanPrefix}" (e.g., ${cleanPrefix}015).`
    };
  }

  return {
    isValid: true,
    cleanId: trimmed
  };
}

export function maskStudentId(studentId: string): string {
  if (!studentId || studentId.length < 4) return studentId;
  const visibleStart = Math.min(3, Math.floor(studentId.length / 2));
  const visibleEnd = Math.min(2, studentId.length - visibleStart - 1);
  const maskedLen = Math.max(2, studentId.length - visibleStart - visibleEnd);
  return `${studentId.substring(0, visibleStart)}${'*'.repeat(maskedLen)}${studentId.substring(studentId.length - visibleEnd)}`;
}

export function generateReceiptCode(
  studentId: string,
  candidateIndex: number,
  voteNum: number,
  electionRole = 'CR'
): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const numericSeed = studentId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const checksum = (numericSeed * 31 + voteNum * 17) % 997;
  const roleCode = (electionRole || 'CR').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'CR';
  const candCode = `C${candidateIndex + 1}`;
  return `HITMS-${roleCode}-${candCode}-${rand}-${checksum.toString().padStart(3, '0')}`;
}
