"use client";

import { useMemo } from "react";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameMonth,
} from "date-fns";
import type { TimeEntry } from "@/lib/types";
import { cn, formatHours } from "@/lib/utils";

interface CalendarViewProps {
  entries: TimeEntry[];
  month?: Date;
}

export function CalendarView({ entries, month = new Date() }: CalendarViewProps) {
  const days = useMemo(() => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    return eachDayOfInterval({ start, end });
  }, [month]);

  const hoursByDate = useMemo(() => {
    const map = new Map<string, { hours: number; entries: TimeEntry[] }>();
    entries.forEach((entry) => {
      const existing = map.get(entry.date) || { hours: 0, entries: [] };
      existing.hours += entry.hoursWorked;
      existing.entries.push(entry);
      map.set(entry.date, existing);
    });
    return map;
  }, [entries]);

  const startDay = days[0].getDay();
  const paddingDays = startDay === 0 ? 6 : startDay - 1;

  return (
    <div className="p-4">
      <h3 className="mb-4 text-center text-lg font-semibold">
        {format(month, "MMMM yyyy")}
      </h3>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="py-2">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: paddingDays }).map((_, i) => (
          <div key={`pad-${i}`} className="min-h-[80px]" />
        ))}

        {days.map((day) => {
          const dateKey = format(day, "yyyy-MM-dd");
          const dayData = hoursByDate.get(dateKey);
          const intensity = dayData
            ? Math.min(dayData.hours / 8, 1)
            : 0;

          return (
            <div
              key={dateKey}
              className={cn(
                "min-h-[80px] rounded-lg border p-2 transition-colors",
                dayData && "border-primary/30",
                !isSameMonth(day, month) && "opacity-40"
              )}
              style={
                dayData
                  ? {
                      backgroundColor: `hsl(221 83% 53% / ${0.05 + intensity * 0.25})`,
                    }
                  : undefined
              }
            >
              <div className="text-xs font-medium">{format(day, "d")}</div>
              {dayData && (
                <div className="mt-1">
                  <div className="text-xs font-semibold text-primary">
                    {formatHours(dayData.hours)}h
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground line-clamp-2">
                    {dayData.entries[0]?.taskTitle}
                    {dayData.entries.length > 1 &&
                      ` +${dayData.entries.length - 1}`}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
