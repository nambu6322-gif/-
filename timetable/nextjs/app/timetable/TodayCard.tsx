'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  DAYS,
  areaOf,
  humanizeMinutes,
  isSchoolDay,
  nowState,
  seoulNow,
  slotsOfDay,
  type NowState,
  type SeoulNow,
  type SubjectArea,
} from '@/lib/timetable';
import styles from './timetable.module.css';

const AREA_CLASS: Record<SubjectArea, string> = {
  국어: styles.areaKorean,
  영어: styles.areaEnglish,
  수학: styles.areaMath,
  물리: styles.areaPhysics,
  생명: styles.areaBio,
  지구과학: styles.areaEarth,
  정보: styles.areaInfo,
  체육: styles.areaPe,
  창체: styles.areaActivity,
  연구: styles.areaResearch,
};

const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

/**
 * 홈 화면에 얹는 요약 카드 — 오늘 시간표와 지금 교시만 보여준다.
 * 자세한 주간표는 /timetable 로 넘긴다.
 */
export default function TodayCard() {
  const [now, setNow] = useState<SeoulNow | null>(null);

  useEffect(() => {
    const tick = () => setNow(seoulNow());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  const state = useMemo<NowState | null>(() => (now ? nowState(now) : null), [now]);
  const today = now && isSchoolDay(now.weekday) ? now.weekday : null;
  const slots = today === null ? [] : slotsOfDay(today);
  const currentIndex = state?.kind === 'during' ? state.slot.periodIndex : null;

  return (
    <Link href="/timetable" className={cx('glass', styles.card)}>
      <div className={styles.cardHead}>
        <span className={styles.eyebrow}>
          오늘 시간표{today !== null && ` · ${DAYS[today]}요일`}
        </span>
        <span className={styles.cardMore} aria-hidden>
          전체 보기 →
        </span>
      </div>

      <p className={styles.cardLine}>{summarize(state)}</p>

      {slots.length > 0 && (
        <div className={styles.pills}>
          {slots.map((slot) => {
            const done =
              now !== null &&
              currentIndex !== null &&
              slot.periodIndex < currentIndex;

            return (
              <span
                key={slot.period.no}
                className={cx(
                  styles.pill,
                  AREA_CLASS[areaOf(slot.subject)],
                  slot.periodIndex === currentIndex && styles.pillNow,
                  done && styles.pillDone,
                )}
              >
                <b>{slot.period.no}</b>
                {slot.subject}
              </span>
            );
          })}
        </div>
      )}
    </Link>
  );
}

function summarize(state: NowState | null): string {
  if (!state) return '불러오는 중…';

  switch (state.kind) {
    case 'during':
      return `지금 ${state.slot.period.no}교시 ${state.slot.subject} · ${humanizeMinutes(
        state.minutesLeft,
      )} 남음`;
    case 'break':
      return `${state.isLunch ? '점심시간' : '쉬는 시간'} · ${humanizeMinutes(
        state.minutesUntil,
      )} 뒤 ${state.nextSlot.subject}`;
    case 'before':
      return `${state.nextSlot.period.start} ${state.nextSlot.subject}부터 시작해요`;
    case 'after':
      return `오늘 수업 끝! 다음은 ${DAYS[state.nextDay]}요일 ${state.nextSlot.subject}`;
    case 'weekend':
      return `주말이에요 · ${DAYS[state.nextDay]}요일 1교시는 ${state.nextSlot.subject}`;
    default:
      return '오늘은 수업이 없어요';
  }
}
