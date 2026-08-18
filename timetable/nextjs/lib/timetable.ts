/**
 * 1학년 2반 시간표 데이터와 조회 로직.
 *
 * 시간표를 바꿀 일이 생기면 이 파일의 SCHEDULE / PERIODS / SUBJECT_AREA 만
 * 고치면 된다. 화면 쪽 코드는 건드릴 필요 없다.
 */

export const CLASS_NAME = '1학년 2반';

/** 월~금. 인덱스가 곧 요일 번호(0 = 월요일)다. */
export const DAYS = ['월', '화', '수', '목', '금'] as const;
export type DayIndex = 0 | 1 | 2 | 3 | 4;

export type Period = {
  /** 교시 번호 (1~7) */
  no: number;
  /** 시작 시각 "HH:MM" (KST) */
  start: string;
  /** 종료 시각 "HH:MM" (KST) */
  end: string;
};

/**
 * 교시별 시각. 학교 일과가 다르면 여기만 고치면 된다.
 * "지금 몇 교시인지" 판정도 전부 이 값을 기준으로 한다.
 */
export const PERIODS: Period[] = [
  { no: 1, start: '08:40', end: '09:30' },
  { no: 2, start: '09:40', end: '10:30' },
  { no: 3, start: '10:40', end: '11:30' },
  { no: 4, start: '11:40', end: '12:30' },
  { no: 5, start: '13:30', end: '14:20' },
  { no: 6, start: '14:30', end: '15:20' },
  { no: 7, start: '15:30', end: '16:20' },
];

/** 4교시와 5교시 사이 점심시간. 요일별 보기에만 표시한다. */
export const LUNCH = { start: '12:30', end: '13:30' } as const;

/**
 * SCHEDULE[교시 인덱스][요일 인덱스] = 과목 이름 (빈 시간은 null).
 *
 *            월              화            수              목             금
 */
export const SCHEDULE: (string | null)[][] = [
  ['공통국어2',     '미적분Ⅰ',      '물질과 에너지',   '미적분Ⅰ',      '전자기와 양자'],
  ['지구시스템과학', '공통국어2',     '미적분Ⅰ',       '대수',          '세포와 물질대사'],
  ['전자기와 양자',  '정보과학',      '지구시스템과학',  '공통영어2',     '공통영어2'],
  ['대수',          '체육2',        '세포와 물질대사', '체육2',         '물질과 에너지'],
  ['공통영어2',     '세포와 물질대사', '공통국어2',      '정보과학',      '대수'],
  ['정보과학',      '동아리 활동',    '전자기와 양자',   '과제 연구(R&E)', '지구시스템과학'],
  ['물질과 에너지',  '동아리 활동',    '자율·자치 활동',  '과제 연구(R&E)', null],
];

/** 과목 색을 묶는 교과 계열. */
export type SubjectArea =
  | '국어' | '영어' | '수학' | '물리' | '생명' | '지구과학'
  | '정보' | '체육' | '창체' | '연구';

/** 과목 → 계열. 여기에 없는 과목은 '창체' 색으로 떨어진다. */
export const SUBJECT_AREA: Record<string, SubjectArea> = {
  '공통국어2': '국어',
  '공통영어2': '영어',
  '미적분Ⅰ': '수학',
  '대수': '수학',
  '물질과 에너지': '물리',
  '전자기와 양자': '물리',
  '세포와 물질대사': '생명',
  '지구시스템과학': '지구과학',
  '정보과학': '정보',
  '체육2': '체육',
  '동아리 활동': '창체',
  '자율·자치 활동': '창체',
  '과제 연구(R&E)': '연구',
};

export function areaOf(subject: string): SubjectArea {
  return SUBJECT_AREA[subject] ?? '창체';
}

/* ------------------------------------------------------------------ */
/* 시간 계산                                                            */
/* ------------------------------------------------------------------ */

/** "HH:MM" → 자정 기준 분. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** 분 → "H시간 M분" / "M분" 형태의 사람이 읽는 문자열. */
export function humanizeMinutes(total: number): string {
  const m = Math.max(0, Math.round(total));
  if (m < 60) return `${m}분`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h}시간` : `${h}시간 ${rest}분`;
}

export type SeoulNow = {
  /** 0 = 월 … 4 = 금, 5 = 토, 6 = 일 */
  weekday: number;
  /** 자정 기준 분 */
  minutes: number;
};

/**
 * 기기 시간대와 상관없이 한국 시각을 읽는다.
 * (해외에 있거나 기기 시계 설정이 어긋나도 시간표가 어긋나지 않게.)
 */
export function seoulNow(base: Date = new Date()): SeoulNow {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(base);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekday = order.indexOf(get('weekday'));
  // Intl 은 자정을 "24" 로 주는 구현이 있어서 24 -> 0 으로 정규화한다.
  const hour = Number(get('hour')) % 24;

  return { weekday, minutes: hour * 60 + Number(get('minute')) };
}

export function isSchoolDay(weekday: number): weekday is DayIndex {
  return weekday >= 0 && weekday <= 4;
}

export function subjectAt(day: DayIndex, periodIndex: number): string | null {
  return SCHEDULE[periodIndex]?.[day] ?? null;
}

export type Slot = {
  periodIndex: number;
  period: Period;
  day: DayIndex;
  subject: string;
};

/** 해당 요일에 실제 수업이 있는 교시만 순서대로. */
export function slotsOfDay(day: DayIndex): Slot[] {
  return PERIODS.map((period, periodIndex) => {
    const subject = subjectAt(day, periodIndex);
    return subject ? { periodIndex, period, day, subject } : null;
  }).filter((s): s is Slot => s !== null);
}

export type NowState =
  | { kind: 'weekend'; nextDay: DayIndex; nextSlot: Slot }
  | { kind: 'before'; nextSlot: Slot; minutesUntil: number }
  | { kind: 'during'; slot: Slot; minutesLeft: number; nextSlot: Slot | null }
  | { kind: 'break'; nextSlot: Slot; minutesUntil: number; isLunch: boolean }
  | { kind: 'after'; nextDay: DayIndex; nextSlot: Slot }
  | { kind: 'empty' };

/**
 * "지금 무슨 시간인지"를 한 덩어리로 계산한다.
 * 화면은 이 결과만 보고 문구를 고르면 된다.
 */
export function nowState(now: SeoulNow = seoulNow()): NowState {
  const nextSchoolDay = (from: number): Slot | null => {
    for (let step = 1; step <= 7; step += 1) {
      const day = (from + step) % 7;
      if (!isSchoolDay(day)) continue;
      const slots = slotsOfDay(day);
      if (slots.length > 0) return slots[0];
    }
    return null;
  };

  if (!isSchoolDay(now.weekday)) {
    const next = nextSchoolDay(now.weekday);
    return next
      ? { kind: 'weekend', nextDay: next.day, nextSlot: next }
      : { kind: 'empty' };
  }

  const today = slotsOfDay(now.weekday);
  if (today.length === 0) {
    const next = nextSchoolDay(now.weekday);
    return next ? { kind: 'after', nextDay: next.day, nextSlot: next } : { kind: 'empty' };
  }

  const first = today[0];
  const last = today[today.length - 1];

  if (now.minutes < toMinutes(first.period.start)) {
    return {
      kind: 'before',
      nextSlot: first,
      minutesUntil: toMinutes(first.period.start) - now.minutes,
    };
  }

  if (now.minutes >= toMinutes(last.period.end)) {
    const next = nextSchoolDay(now.weekday);
    return next ? { kind: 'after', nextDay: next.day, nextSlot: next } : { kind: 'empty' };
  }

  for (let i = 0; i < today.length; i += 1) {
    const slot = today[i];
    const start = toMinutes(slot.period.start);
    const end = toMinutes(slot.period.end);

    if (now.minutes >= start && now.minutes < end) {
      return {
        kind: 'during',
        slot,
        minutesLeft: end - now.minutes,
        nextSlot: today[i + 1] ?? null,
      };
    }

    // 이 교시가 끝났고 다음 교시는 아직 — 쉬는 시간.
    const next = today[i + 1];
    if (next && now.minutes >= end && now.minutes < toMinutes(next.period.start)) {
      return {
        kind: 'break',
        nextSlot: next,
        minutesUntil: toMinutes(next.period.start) - now.minutes,
        isLunch:
          now.minutes >= toMinutes(LUNCH.start) && now.minutes < toMinutes(LUNCH.end),
      };
    }
  }

  return { kind: 'empty' };
}
