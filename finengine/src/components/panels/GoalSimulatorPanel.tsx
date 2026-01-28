"use client";

import { GoalInputCard } from "@/components/goals/GoalInputCard";
import { GoalList } from "@/components/goals/GoalList";
import { TimelineResult } from "@/components/goals/TimelineResult";

export function GoalSimulatorPanel({
  delaysByGoalId,
}: {
  delaysByGoalId?: Record<string, number>;
}) {
  return (
    <div className="space-y-4">
      <GoalInputCard />
      <GoalList />
      <TimelineResult delaysByGoalId={delaysByGoalId} />
    </div>
  );
}

