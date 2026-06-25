-- CreateTable
CREATE TABLE "HabitPeriod" (
    "id" UUID NOT NULL,
    "habitId" UUID NOT NULL,
    "startDate" DATE NOT NULL,
    "schedule" "ScheduleKind",
    "weeklyTarget" INTEGER,

    CONSTRAINT "HabitPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HabitPeriod_habitId_startDate_key" ON "HabitPeriod"("habitId", "startDate");

-- AddForeignKey
ALTER TABLE "HabitPeriod" ADD CONSTRAINT "HabitPeriod_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "Habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HabitPeriod" ENABLE ROW LEVEL SECURITY;
