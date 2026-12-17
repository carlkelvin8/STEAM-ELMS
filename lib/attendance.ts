export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export type AttendanceSummary = {
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  rate: number;
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateAttendanceCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function computeAttendanceSummary(
  records: Array<{ status: AttendanceStatus | string }>
): AttendanceSummary {
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;

  for (const r of records) {
    if (r.status === 'present') present += 1;
    else if (r.status === 'late') late += 1;
    else if (r.status === 'absent') absent += 1;
    else if (r.status === 'excused') excused += 1;
  }

  const total = records.length;
  const countable = present + late + absent;
  const rate = countable > 0 ? Math.round(((present + late) / countable) * 100) : 100;

  return { total, present, late, absent, excused, rate };
}
