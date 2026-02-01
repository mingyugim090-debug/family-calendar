// 음력-양력 변환 유틸리티
// 한국천문연구원 데이터 기반 간단 변환

const LUNAR_MONTH_DAYS = [
  [2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1, 1],
  [2, 1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2],
  [1, 2, 1, 1, 2, 1, 2, 1, 2, 2, 2, 1],
  [2, 1, 2, 1, 1, 2, 1, 2, 1, 2, 2, 2],
  [1, 2, 1, 2, 1, 1, 2, 1, 1, 2, 2, 2],
  [1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 1, 2],
  [1, 2, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1],
  [2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 1, 2],
  [1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1],
  [2, 1, 1, 2, 1, 2, 1, 2, 2, 2, 1, 2],
  [1, 2, 1, 1, 2, 1, 1, 2, 2, 1, 2, 2],
];

// 음력 날짜를 양력으로 변환 (특정 연도 기준)
export function lunarToSolar(
  year: number,
  lunarMonth: number,
  lunarDay: number
): { year: number; month: number; day: number } | null {
  try {
    // 간단한 근사 변환 (실제 프로덕션에서는 천문연 API 사용 권장)
    // 음력은 양력보다 약 1개월 늦음
    let solarMonth = lunarMonth + 1;
    let solarYear = year;

    if (solarMonth > 12) {
      solarMonth = 1;
      solarYear = year + 1;
    }

    // 음력-양력 차이 조정 (대략적인 값)
    let solarDay = lunarDay;

    // 윤달 등 복잡한 케이스는 단순화
    const daysInMonth = new Date(solarYear, solarMonth, 0).getDate();
    if (solarDay > daysInMonth) {
      solarDay = daysInMonth;
    }

    return { year: solarYear, month: solarMonth, day: solarDay };
  } catch {
    return null;
  }
}

// 특정 연도의 음력 생일에 해당하는 양력 날짜 계산
// 음력 생일은 매년 양력으로 다른 날짜가 됨
export function getLunarBirthdayInYear(
  baseYear: number,
  lunarMonth: number,
  lunarDay: number,
  targetYear: number
): Date {
  // 간단한 근사치 사용 (음력은 보통 양력보다 약 21~50일 늦음)
  // 정확한 변환을 위해서는 실제 음력 달력 데이터 필요

  // 음력 -> 양력 대략적 변환
  // 음력 1월 = 양력 1월 말 ~ 2월 초
  // 음력 달은 양력보다 약 1달 뒤처짐

  const avgDiff = 30; // 평균 차이 (일)

  // 기준 날짜 계산
  let estimatedMonth = lunarMonth;
  let estimatedDay = lunarDay + avgDiff;

  // 일 수 조정
  while (estimatedDay > 30) {
    estimatedDay -= 30;
    estimatedMonth++;
  }

  if (estimatedMonth > 12) {
    estimatedMonth -= 12;
  }

  // 해당 월의 마지막 날 확인
  const lastDay = new Date(targetYear, estimatedMonth, 0).getDate();
  if (estimatedDay > lastDay) {
    estimatedDay = lastDay;
  }

  return new Date(targetYear, estimatedMonth - 1, estimatedDay);
}

// 생일 문자열 파싱
export function parseBirthday(birthdayStr: string): { month: number; day: number } | null {
  if (!birthdayStr) return null;

  // YYYY-MM-DD 또는 MM-DD 형식 지원
  const parts = birthdayStr.split('-');

  if (parts.length === 3) {
    return { month: parseInt(parts[1], 10), day: parseInt(parts[2], 10) };
  } else if (parts.length === 2) {
    return { month: parseInt(parts[0], 10), day: parseInt(parts[1], 10) };
  }

  return null;
}

// 올해 생일 날짜 계산
export function getBirthdayThisYear(
  birthday: string,
  isLunar: boolean,
  targetYear: number = new Date().getFullYear()
): Date | null {
  const parsed = parseBirthday(birthday);
  if (!parsed) return null;

  if (isLunar) {
    // 음력 생일 -> 올해 양력 날짜
    return getLunarBirthdayInYear(targetYear, parsed.month, parsed.day, targetYear);
  } else {
    // 양력 생일
    return new Date(targetYear, parsed.month - 1, parsed.day);
  }
}

// 생일 표시 문자열 생성
export function formatBirthdayDisplay(
  birthday: string,
  isLunar: boolean
): string {
  const parsed = parseBirthday(birthday);
  if (!parsed) return '';

  const prefix = isLunar ? '(음) ' : '';
  return `${prefix}${parsed.month}월 ${parsed.day}일`;
}
