import type { Metadata } from 'next';

import { CLASS_NAME } from '@/lib/timetable';
import Timetable from './Timetable';
import styles from './timetable.module.css';

export const metadata: Metadata = {
  title: `시간표 · ${CLASS_NAME}`,
  description: `${CLASS_NAME} 주간 시간표 — 요일별로 무슨 수업인지 한눈에.`,
};

export default function TimetablePage() {
  return (
    <main className={styles.page}>
      <Timetable />
    </main>
  );
}
