import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Sparkles, PartyPopper, TimerReset, ArrowLeft } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const ACTIVITY_BANK = [
  {
    id: 1,
    title: "10-minute walk",
    category: "Recovery",
    energy: ["Low", "Medium"],
    moods: ["Stressed", "Tired", "Calm"],
    times: ["20 min", "45 min"],
    why: "Clears mental clutter without requiring much activation.",
  },
  {
    id: 2,
    title: "Gym session",
    category: "Health",
    energy: ["High"],
    moods: ["Motivated", "Curious"],
    times: ["45 min", "90+ min"],
    why: "Best when your energy is high and you want momentum.",
  },
  {
    id: 3,
    title: "Stretch + shower reset",
    category: "Recovery",
    energy: ["Low"],
    moods: ["Tired", "Stressed"],
    times: ["20 min"],
    why: "Low-lift recovery block that still feels productive.",
  },
  {
    id: 4,
    title: "Work on side project",
    category: "Creation",
    energy: ["Medium", "High"],
    moods: ["Curious", "Motivated"],
    times: ["45 min", "90+ min"],
    why: "Channels ambition into something meaningful.",
  },
  {
    id: 5,
    title: "Read 10 pages",
    category: "Learning",
    energy: ["Low", "Medium"],
    moods: ["Curious", "Calm"],
    times: ["20 min", "45 min"],
    why: "Good for growth without overcommitting.",
  },
  {
    id: 6,
    title: "Call a friend or family member",
    category: "Connection",
    energy: ["Low", "Medium"],
    moods: ["Social", "Calm"],
    times: ["20 min", "45 min"],
    why: "Builds connection when you want warmth, not pressure.",
  },
  {
    id: 7,
    title: "Cook something simple and satisfying",
    category: "Care",
    energy: ["Medium"],
    moods: ["Calm", "Tired"],
    times: ["45 min"],
    why: "A practical reset that also feels grounding.",
  },
  {
    id: 8,
    title: "Guided meditation",
    category: "Recovery",
    energy: ["Low"],
    moods: ["Stressed", "Calm"],
    times: ["20 min"],
    why: "Fastest path to nervous-system downshift.",
  },
  {
    id: 9,
    title: "Journal and brain dump",
    category: "Reflection",
    energy: ["Low", "Medium"],
    moods: ["Stressed", "Curious", "Calm"],
    times: ["20 min", "45 min"],
    why: "Useful when your head is noisy and you need clarity.",
  },
  {
    id: 10,
    title: "Watch one high-quality learning video",
    category: "Learning",
    energy: ["Low", "Medium"],
    moods: ["Curious"],
    times: ["20 min", "45 min"],
    why: "Lets you grow even on lower-energy evenings.",
  },
  {
    id: 11,
    title: "Tidy one small area",
    category: "Reset",
    energy: ["Medium"],
    moods: ["Stressed", "Motivated"],
    times: ["20 min"],
    why: "Creates a fast visible win when you feel scattered.",
  },
  {
    id: 12,
    title: "Plan tomorrow in 10 minutes",
    category: "Planning",
    energy: ["Low", "Medium"],
    moods: ["Calm", "Motivated", "Tired"],
    times: ["20 min"],
    why: "Protects tomorrow without draining tonight.",
  },
];

const moods = ["Stressed", "Calm", "Curious", "Social", "Tired", "Motivated"];
const moodScoreMap = {
  Stressed: 2,
  Tired: 3,
  Calm: 6,
  Curious: 7,
  Social: 8,
  Motivated: 9,
};
const energies = ["Low", "Medium", "High"];
const times = ["20 min", "45 min", "90+ min"];

const STORAGE_KEY = "evening-os-v2";

function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

function calculateStreak(completions) {
  if (!completions?.length) return 0;
  const uniqueDays = [...new Set(completions.map((c) => c.date))].sort().reverse();
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < uniqueDays.length; i += 1) {
    const expected = new Date(cursor);
    expected.setDate(cursor.getDate() - streak);
    const expectedStr = expected.toISOString().split("T")[0];
    if (uniqueDays.includes(expectedStr)) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function getSuggestions(energy, mood, time) {
  const scored = ACTIVITY_BANK.map((activity) => {
    let score = 0;
    if (activity.energy.includes(energy)) score += 3;
    if (activity.moods.includes(mood)) score += 3;
    if (activity.times.includes(time)) score += 3;
    if (time === "90+ min" && activity.times.includes("45 min")) score += 1;
    return { ...activity, score };
  })
    .filter((activity) => activity.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.length ? scored : ACTIVITY_BANK.slice(0, 3);
}

export default function EveningOS() {
  const [step, setStep] = useState(1);
  const [energy, setEnergy] = useState("");
  const [mood, setMood] = useState("");
  const [time, setTime] = useState("");
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [gratitude, setGratitude] = useState("");
  const [history, setHistory] = useState({ completions: [], gratitudeLog: [] });
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setHistory(JSON.parse(raw));
      } catch {
        setHistory({ completions: [], gratitudeLog: [] });
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const suggestions = useMemo(() => {
    if (!energy || !mood || !time) return [];
    return getSuggestions(energy, mood, time);
  }, [energy, mood, time]);

  const streak = useMemo(() => calculateStreak(history.completions), [history.completions]);
  const completedToday = history.completions.some((completion) => completion.date === getTodayString());
  const gratitudeCount = history.gratitudeLog.length;
  const progressValue = selectedActivity ? 75 : energy && mood && time ? 45 : 15;

  function resetFlow() {
    setStep(1);
    setEnergy("");
    setMood("");
    setTime("");
    setSelectedActivity(null);
    setGratitude("");
    setShowCelebration(false);
  }

  function decideForMe() {
    if (!suggestions.length) return;
    const choice = suggestions[Math.floor(Math.random() * suggestions.length)];
    setSelectedActivity(choice);
    setStep(5);
  }

  function completeActivity() {
    if (!selectedActivity || !gratitude.trim()) return;
    const today = getTodayString();
    setHistory((prev) => ({
      completions: [
        ...prev.completions,
        {
          date: today,
          activity: selectedActivity.title,
          mood,
          energy,
          time,
        },
      ],
      gratitudeLog: [
        ...prev.gratitudeLog,
        {
          date: today,
          text: gratitude.trim(),
        },
      ],
    }));
    setShowCelebration(true);
    setStep(6);
  }

  const topActivities = useMemo(() => {
    const counts = history.completions.reduce((acc, item) => {
      acc[item.activity] = (acc[item.activity] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [history.completions]);

  const moodChartData = useMemo(() => {
    return history.completions.slice(-10).map((item, index) => ({
      label: item.date.slice(5),
      score: moodScoreMap[item.mood] || 5,
      mood: item.mood,
      activity: item.activity,
      index: index + 1,
    }));
  }, [history.completions]);

  function renderBackButton(targetStep) {
    return (
      <Button variant="ghost" className="w-fit rounded-2xl" onClick={() => setStep(targetStep)}>
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-sky-100 p-4 md:p-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-3xl border border-white/60 bg-white/85 shadow-lg backdrop-blur">
          <CardHeader className="space-y-4 pb-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-teal-700">Evening OS</p>
                <CardTitle className="text-3xl font-semibold tracking-tight">What should I do tonight?</CardTitle>
              </div>
              <Badge className="rounded-full px-3 py-1 text-sm">Streak: {streak} day{streak === 1 ? "" : "s"}</Badge>
            </div>
            <Progress value={progressValue} className="h-2 bg-teal-100" />
          </CardHeader>

          <CardContent className="pt-4">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="text-xl font-semibold">1. Pick your mood</h2>
                    <p className="mt-1 text-sm text-slate-500">Fast input. No overthinking.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {moods.map((item) => (
                      <Button
                        key={item}
                        variant={mood === item ? "default" : "outline"}
                        className="h-12 rounded-2xl"
                        onClick={() => {
                          setMood(item);
                          setStep(2);
                        }}
                      >
                        {item}
                      </Button>
                    ))}
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold">2. What is your energy level?</h2>
                    <p className="mt-1 text-sm text-slate-500">Match the plan to your actual capacity.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {energies.map((item) => (
                      <Button
                        key={item}
                        variant={energy === item ? "default" : "outline"}
                        className="h-12 rounded-2xl"
                        onClick={() => {
                          setEnergy(item);
                          setStep(3);
                        }}
                      >
                        {item}
                      </Button>
                    ))}
                  </div>
                  {renderBackButton(1)}
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold">3. How much time do you have?</h2>
                    <p className="mt-1 text-sm text-slate-500">This keeps the recommendation realistic.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {times.map((item) => (
                      <Button
                        key={item}
                        variant={time === item ? "default" : "outline"}
                        className="h-12 rounded-2xl"
                        onClick={() => {
                          setTime(item);
                          setStep(4);
                        }}
                      >
                        {item}
                      </Button>
                    ))}
                  </div>
                  {renderBackButton(2)}
                </motion.div>
              )}

              {step === 4 && (
                <motion.div key="step4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-5">
                  <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold">4. Recommended for tonight</h2>
                      <p className="mt-1 text-sm text-slate-500">Pick one good option. Not the perfect option.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="rounded-2xl" onClick={decideForMe}>
                        <Sparkles className="mr-2 h-4 w-4" /> Decide for me
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3">
                    {suggestions.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSelectedActivity(item);
                          setStep(5);
                        }}
                        className="rounded-3xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-semibold">{item.title}</h3>
                              <Badge variant="secondary" className="rounded-full">{item.category}</Badge>
                            </div>
                            <p className="mt-2 text-sm text-slate-600">{item.why}</p>
                          </div>
                          <div className="text-sm font-medium text-slate-400">Best fit</div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {renderBackButton(3)}
                </motion.div>
              )}

              {step === 5 && selectedActivity && (
                <motion.div key="step5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold">5. Commit to one action</h2>
                    <p className="mt-1 text-sm text-slate-500">Complete the activity, then close the loop with gratitude.</p>
                  </div>

                  <div className="rounded-3xl border border-teal-100 bg-teal-50/70 p-5">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" />
                      <p className="text-lg font-semibold">Tonight&apos;s choice: {selectedActivity.title}</p>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{selectedActivity.why}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Mandatory gratitude entry</label>
                    <Input
                      value={gratitude}
                      onChange={(e) => setGratitude(e.target.value)}
                      placeholder="One thing you're grateful for today"
                      className="h-12 rounded-2xl"
                    />
                    <p className="text-xs text-slate-500">This is the non-negotiable closeout step.</p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button className="rounded-2xl bg-teal-700 hover:bg-teal-800" onClick={completeActivity} disabled={!gratitude.trim()}>
                      Mark complete
                    </Button>
                    <Button variant="outline" className="rounded-2xl border-teal-200 bg-white/80" onClick={() => setStep(4)}>
                      Change activity
                    </Button>
                    {renderBackButton(4)}
                  </div>
                </motion.div>
              )}

              {step === 6 && (
                <motion.div key="step6" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="space-y-5 text-center">
                  <div className="rounded-3xl border border-teal-100 bg-teal-50/70 p-8">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow">
                      <PartyPopper className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl font-semibold">Completed. Good job.</h2>
                    <p className="mt-2 text-slate-600">You showed up for yourself tonight. That compounds.</p>
                    {showCelebration && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <Badge className="rounded-full px-3 py-1">+1 completed evening</Badge>
                        <Badge className="rounded-full px-3 py-1">Streak: {streak} day{streak === 1 ? "" : "s"}</Badge>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-center gap-3">
                    <Button className="rounded-2xl bg-teal-700 hover:bg-teal-800" onClick={resetFlow}>
                      Start again tomorrow
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="rounded-3xl border border-white/60 bg-white/85 shadow-lg backdrop-blur">
            <CardHeader>
              <CardTitle className="text-xl text-slate-800">Dashboard & History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-teal-50/70 p-4">
                  <p className="text-sm text-slate-500">Completed today</p>
                  <p className="mt-1 text-2xl font-semibold">{completedToday ? "Yes" : "No"}</p>
                </div>
                <div className="rounded-2xl bg-teal-50/70 p-4">
                  <p className="text-sm text-slate-500">Gratitude entries</p>
                  <p className="mt-1 text-2xl font-semibold">{gratitudeCount}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-teal-50/70 p-4">
                <p className="text-sm text-slate-500">Top activities</p>
                <div className="mt-3 space-y-2">
                  {topActivities.length ? (
                    topActivities.map(([name, count]) => (
                      <div key={name} className="flex items-center justify-between text-sm">
                        <span>{name}</span>
                        <Badge variant="secondary" className="rounded-full">{count}x</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No activity history yet.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-teal-50/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm text-slate-500">Mood trend</p>
                  <p className="text-xs text-slate-400">Last 10 evenings</p>
                </div>
                {moodChartData.length ? (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={moodChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" fontSize={12} />
                        <YAxis domain={[0, 10]} fontSize={12} />
                        <Tooltip />
                        <Line type="monotone" dataKey="score" strokeWidth={3} dot={{ r: 4 }} stroke="#0f766e" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Complete a few evenings to see your mood trend.</p>
                )}
              </div>

              <div className="rounded-2xl bg-teal-50/70 p-4">
                <p className="text-sm text-slate-500">Latest gratitude</p>
                <p className="mt-2 text-sm text-slate-700">
                  {history.gratitudeLog.length
                    ? `“${history.gratitudeLog[history.gratitudeLog.length - 1].text}”`
                    : "Your gratitude log will show up here."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-white/60 bg-white/85 shadow-lg backdrop-blur">
            <CardHeader>
              <CardTitle className="text-xl text-slate-800">How this works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <p>1. Select mood, energy, and time.</p>
              <p>2. Choose one recommendation or let the app decide.</p>
              <p>3. Complete the activity.</p>
              <p>4. Add one gratitude entry to close the day.</p>
              <p>5. Review your history log and mood trend over time.</p>
              <Button variant="outline" className="mt-2 w-full rounded-2xl" onClick={resetFlow}>
                <TimerReset className="mr-2 h-4 w-4" /> Reset tonight&apos;s flow
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
