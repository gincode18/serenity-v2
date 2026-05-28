"use client";

import { Brain, Clock, FootprintsIcon as Walk, Users } from "lucide-react";
import { motion } from "framer-motion";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PlanActivityButton } from "./plan-activity-button";

const CATEGORY_ICONS: Record<string, typeof Brain> = {
  physical: Walk,
  mental: Brain,
  social: Users,
};

const DIFFICULTY_CLASSES: Record<string, string> = {
  beginner: "bg-emerald-100 text-emerald-800 border-emerald-200",
  intermediate: "bg-amber-100 text-amber-800 border-amber-200",
  advanced: "bg-rose-100 text-rose-800 border-rose-200",
};

export function ActivityCard({
  activity,
  index = 0,
}: {
  activity: {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    difficultyLevel: string | null;
    estimatedDuration: number | null;
    recommendedMoods?: string[] | null;
  };
  index?: number;
}) {
  const Icon = activity.category ? CATEGORY_ICONS[activity.category] ?? Brain : Brain;
  const difficultyClass =
    activity.difficultyLevel != null
      ? DIFFICULTY_CLASSES[activity.difficultyLevel.toLowerCase()] ?? "border-border"
      : "border-border";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Card className="h-full overflow-hidden border-emerald-100 transition-shadow hover:shadow-md dark:border-emerald-900/40">
        <CardHeader className="border-b border-emerald-50 pb-2 dark:border-emerald-900/40">
          <div className="flex items-start justify-between gap-2">
            {activity.category ? (
              <Badge className="border border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-900/30 dark:text-emerald-300">
                <Icon className="h-3 w-3" />
                {activity.category}
              </Badge>
            ) : null}
            {activity.difficultyLevel ? (
              <Badge variant="outline" className={`border ${difficultyClass}`}>
                {activity.difficultyLevel}
              </Badge>
            ) : null}
          </div>
          <CardTitle className="mt-1 text-base text-emerald-800 dark:text-emerald-300">
            {activity.title}
          </CardTitle>
        </CardHeader>

        <CardContent className="py-4">
          {activity.description ? (
            <p className="mb-3 text-sm text-muted-foreground">{activity.description}</p>
          ) : null}
          <div className="flex items-center gap-4 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            {activity.estimatedDuration ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                {activity.estimatedDuration} min
              </span>
            ) : null}
            {(activity.recommendedMoods?.length ?? 0) > 0 ? (
              <span className="text-muted-foreground">
                For: {activity.recommendedMoods!.slice(0, 2).join(", ")}
              </span>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="border-t border-emerald-50 pt-3 dark:border-emerald-900/40">
          <PlanActivityButton activityId={activity.id} />
        </CardFooter>
      </Card>
    </motion.div>
  );
}
