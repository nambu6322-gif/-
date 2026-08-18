'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CLASS_NAME,
  DAYS,
  LUNCH,
  PERIODS,
  SCHEDULE,
  areaOf,
  humanizeMinutes,
  isSchoolDay,
  nowState,
  seoulNow,
  slotsOfDay,
  toMinutes,
  type DayIndex,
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

type View = 'week' | 'day';

export default function Timetable() {
  // 서버에서는 시간을 모른 채(=null) 그리고, 마운트된 뒤에 현재 시각을 채운다.
  // 그래야 "지금 이 시간" 강조 때문에 하이드레이션이 어긋나지 않는다.
  const [now, setNow] = useState<SeoulNow | null>(null);
  const [view, setView] = useState<View>('week');
  const [day, setDay] = useState<DayIndex>(0);

  useEffect(() => {
    const tick = () => setNow(seoulNow());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  // 첫 로드 때만 오늘 요일과 화면 폭에 맞춰 초기 상태를 잡는다.
  useEffect(() => {
    const today = seoulNow().weekday;
    if (isSchoolDay(today)) setDay(today);
    if (window.matchMedia('(max-width: 640px)').matches) setView('day');
  }, []);

  const state = useMemo<NowState | null>(() => (now ? nowState(now) : null), [now]);
  const today = now && isSchoolDay(now.weekday) ? now.weekday : null;

  const areasInUse = useMemo(() => {
    const seen = new Set<SubjectArea>();
    for (const row of SCHEDULE) {
      for (const subject of row) if (subject) seen.add(areaOf(subject));
    }
    return [...seen];
  }, []);

  return (
    <section className={cx('glass', styles.wrap)}>
      <header className={styles.head}>
        <div className={styles.titles}>
          <span className={styles.eyebrow}>시간표</span>
          <h1 className={styles.title}>{CLASS_NAME}</h1>
        </div>

        <div className={styles.segmented} role="tablist" aria-label="시간표 보기 방식">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'week'}
            className={cx(styles.segment, view === 'week' && styles.segmentOn)}
            onClick={() => setView('week')}
          >
            주간표
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'day'}
            className={cx(styles.segment, view === 'day' && styles.segmentOn)}
            onClick={() => setView('day')}
          >
            요일별
          </button>
        </div>
      </header>

      <NowBanner state={state} />

      {view === 'week' ? (
        <WeekGrid today={today} state={state} />
      ) : (
        <DayList day={day} today={today} state={state} onPick={setDay} />
      )}

      <div className={styles.legend}>
        {areasInUse.map((area) => (
          <span key={area} className={cx(styles.legendItem, AREA_CLASS[area])}>
            <i className={styles.legendSwatch} aria-hidden />
            {area}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function NowBanner({ state }: { state: NowState | null }) {
  if (!state) {
    return (
      <div className={styles.now}>
        <span className={cx(styles.nowDot, styles.nowDotIdle)} aria-hidden />
        <span className={styles.nowText}>
          <span className={styles.nowLabel}>지금</span>
          <span className={styles.nowMain}>불러오는 중…</span>
        </span>
      </div>
    );
  }

  let area: SubjectArea | null = null;
  let label = '지금';
  let main = '';
  let sub = '';
  let live = false;

  switch (state.kind) {
    case 'during': {
      area = areaOf(state.slot.subject);
      label = `${state.slot.period.no}교시 진행 중`;
      main = state.slot.subject;
      sub = `${humanizeMinutes(state.minutesLeft)} 남음${
        state.nextSlot ? ` · 다음은 ${state.nextSlot.subject}` : ' · 오늘 마지막 수업'
      }`;
      live = true;
      break;
    }
    case 'break': {
      area = areaOf(state.nextSlot.subject);
      label = state.isLunch ? '점심시간' : '쉬는 시간';
      main = `다음 ${state.nextSlot.period.no}교시 ${state.nextSlot.subject}`;
      sub = `${humanizeMinutes(state.minutesUntil)} 뒤 시작 · ${state.nextSlot.period.start}`;
      break;
    }
    case 'before': {
      area = areaOf(state.nextSlot.subject);
      label = '오늘 첫 수업';
      main = `${state.nextSlot.period.no}교시 ${state.nextSlot.subject}`;
      sub = `${state.nextSlot.period.start} 시작 · ${humanizeMinutes(state.minutesUntil)} 남음`;
      break;
    }
    case 'after': {
      area = areaOf(state.nextSlot.subject);
      label = '오늘 수업 끝!';
      main = `다음은 ${DAYS[state.nextDay]}요일 ${state.nextSlot.subject}`;
      sub = `${state.nextSlot.period.no}교시 · ${state.nextSlot.period.start}`;
      break;
    }
    case 'weekend': {
      area = areaOf(state.nextSlot.subject);
      label = '주말';
      main = `${DAYS[state.nextDay]}요일 1교시는 ${state.nextSlot.subject}`;
      sub = `${state.nextSlot.period.start} 시작`;
      break;
    }
    default: {
      label = '지금';
      main = '수업 없음';
      break;
    }
  }

  return (
    <div className={cx(styles.now, area && AREA_CLASS[area])}>
      <span className={cx(styles.nowDot, !live && styles.nowDotIdle)} aria-hidden />
      <span className={styles.nowText}>
        <span className={styles.nowLabel}>{label}</span>
        <span className={styles.nowMain}>{main}</span>
        {sub && <span className={styles.nowSub}>{sub}</span>}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function WeekGrid({
  today,
  state,
}: {
  today: DayIndex | null;
  state: NowState | null;
}) {
  const current = state?.kind === 'during' ? state.slot : null;

  return (
    <div className={styles.gridScroll}>
      {/* 표 의미는 role 로 남기고, 칸 배치는 바깥 그리드가 맡는다.
          (행 래퍼는 display:contents 라 레이아웃에 끼어들지 않는다.) */}
      <div className={styles.grid} role="table" aria-label={`${CLASS_NAME} 주간 시간표`}>
        <div className={styles.gridRow} role="row">
          <div role="columnheader" aria-label="교시" />
          {DAYS.map((name, index) => (
            <div
              key={name}
              role="columnheader"
              className={cx(styles.dayHead, today === index && styles.dayHeadToday)}
            >
              {name}
            </div>
          ))}
        </div>

        {PERIODS.map((period, periodIndex) => (
          <PeriodRow
            key={period.no}
            periodIndex={periodIndex}
            today={today}
            currentPeriodIndex={current?.periodIndex ?? null}
          />
        ))}
      </div>
    </div>
  );
}

function PeriodRow({
  periodIndex,
  today,
  currentPeriodIndex,
}: {
  periodIndex: number;
  today: DayIndex | null;
  currentPeriodIndex: number | null;
}) {
  const period = PERIODS[periodIndex];

  return (
    <div className={styles.gridRow} role="row">
      <div className={styles.periodHead} role="rowheader">
        <span>{period.no}</span>
        <span className={styles.periodTime}>{period.start}</span>
      </div>

      {DAYS.map((dayName, dayIndex) => {
        const subject = SCHEDULE[periodIndex][dayIndex];
        const isToday = today === dayIndex;
        const isNow = isToday && currentPeriodIndex === periodIndex;

        if (!subject) {
          return (
            <div
              key={dayName}
              role="cell"
              className={cx(styles.cell, styles.cellEmpty)}
              aria-label={`${dayName}요일 ${period.no}교시 수업 없음`}
            />
          );
        }

        return (
          <div
            key={dayName}
            role="cell"
            className={cx(
              styles.cell,
              AREA_CLASS[areaOf(subject)],
              isToday && styles.cellToday,
              isNow && styles.cellNow,
            )}
            aria-label={`${dayName}요일 ${period.no}교시 ${subject}`}
            aria-current={isNow ? 'time' : undefined}
          >
            {isNow && <span className={styles.nowBadge}>지금</span>}
            {subject}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function DayList({
  day,
  today,
  state,
  onPick,
}: {
  day: DayIndex;
  today: DayIndex | null;
  state: NowState | null;
  onPick: (day: DayIndex) => void;
}) {
  const slots = slotsOfDay(day);
  const current = state?.kind === 'during' ? state.slot : null;
  // 점심 뒤 첫 수업 위치. 오전 수업이 하나도 없으면(=0) 구분선을 넣지 않는다.
  const lunchBefore = slots.findIndex((s) => toMinutes(s.period.start) >= toMinutes(LUNCH.end));

  return (
    <>
      <div className={styles.dayTabs} role="tablist" aria-label="요일 선택">
        {DAYS.map((name, index) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={day === index}
            className={cx(
              styles.dayTab,
              day === index && styles.dayTabOn,
              today === index && styles.dayTabToday,
            )}
            onClick={() => onPick(index as DayIndex)}
          >
            {name}
          </button>
        ))}
      </div>

      {slots.length === 0 ? (
        <p className={styles.dayEmpty}>이 날은 등록된 수업이 없어요.</p>
      ) : (
        <div className={styles.list}>
          {slots.map((slot, i) => {
            const isNow = today === day && current?.periodIndex === slot.periodIndex;

            return (
              <div key={slot.period.no} className={styles.listItem}>
                {i === lunchBefore && i > 0 && (
                  <p className={styles.lunch}>
                    점심시간 · {LUNCH.start}–{LUNCH.end}
                  </p>
                )}
                <div
                  className={cx(styles.row, AREA_CLASS[areaOf(slot.subject)], isNow && styles.rowNow)}
                  aria-current={isNow ? 'time' : undefined}
                >
                  <span className={styles.rowNo}>{slot.period.no}</span>
                  <span className={styles.rowBody}>
                    <span className={styles.rowSubject}>{slot.subject}</span>
                    <span className={styles.rowArea}>
                      {areaOf(slot.subject)}
                      {isNow && ' · 지금'}
                    </span>
                  </span>
                  <span className={styles.rowTime}>
                    {slot.period.start}–{slot.period.end}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
