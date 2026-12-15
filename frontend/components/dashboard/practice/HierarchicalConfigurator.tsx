"use client";

import { useState, useEffect, useCallback } from "react";
import { useLanguage } from "@/lib/lang-ctx";

type TriState = 0 | 1 | 2;

interface TopicSubtopic {
  topicId: number;
  topicNameEn: string;
  topicNameBn: string;
  subtopic: string;
  questionCount: number;
  attempted: number;
  accuracy: number;
}

interface SubjectTopicSubtopic {
  subjectId: number;
  subjectNameEn: string;
  subjectNameBn: string;
  topics: TopicSubtopic[];
}

export interface HierarchicalConfiguratorProps {
  tree: SubjectTopicSubtopic[];
  selected: Record<string, TriState>;
  questionCounts: Record<number, { total: number; selected: number }>;
  userAccuracy: Record<number, number>;
  filters: {
    weakOnly: boolean;
    unseenOnly: boolean;
    pyqOnly: boolean;
    difficulty: "All" | "Easy" | "Medium" | "Hard";
  };
  onFilterChange: (filters: {
    weakOnly?: boolean;
    unseenOnly?: boolean;
    pyqOnly?: boolean;
    difficulty?: "All" | "Easy" | "Medium" | "Hard";
  }) => void;
  onSubjectChange: (subjectId: number, state: TriState) => void;
  onTopicChange: (topicId: number, state: TriState) => void;
}

export function HierarchicalConfigurator({
  tree,
  selected,
  questionCounts,
  userAccuracy,
  filters,
  onFilterChange,
  onSubjectChange,
  onTopicChange,
}: HierarchicalConfiguratorProps) {
  const { lang } = useLanguage();

  const totalSelected = tree.reduce((sum, subject) => {
    const s = selected[subject.subjectId.toString()];
    if (s === 1 || s === 2) return sum + 1;
    return sum;
  }, 0);

  const handleSubjectChange = useCallback(
    (subjectId: number, nextState: TriState) => {
      onSubjectChange(subjectId, nextState);
    },
    [onSubjectChange],
  );

  const handleTopicChange = useCallback(
    (topicId: number, nextState: TriState) => {
      onTopicChange(topicId, nextState);
    },
    [onTopicChange],
  );

  return (
    <div className="space-y-4">
      <div className="border rounded-lg p-4 bg-[var(--dashboard-surface)]">
        <h3 className="text-[14px] font-medium mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--dashboard-text-primary)]"></span>
          {lang === "bn" ? "বিষয় নির্বাচন" : "Subject Selection"}
        </h3>
        <div className="space-y-2">
          {tree.map((subject) => {
            const s = selected[subject.subjectId.toString()];
            const subjectState: TriState = s !== undefined ? s : 0;
            const nextState = subjectState === 2 ? 0 : subjectState + 1;
            return (
              <div key={subject.subjectId} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSubjectChange(subject.subjectId, nextState)}
                  className="rounded-md border p-1.5 text-sm transition-colors hover:bg-[var(--dashboard-primary-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                  aria-checked={subjectState === 1 || subjectState === 2}
                  aria-indeterminate={subjectState === 2}
                  aria-label={subjectState === 2 ? "Indeterminate selection" : subjectState === 1 ? "Selected" : "Not selected"}
                >
                  {subjectState === 1 ? "☑" : subjectState === 2 ? "☐" : "☐"}
                </button>
                <span className="font-medium text-sm">
                  {lang === "bn" ? subject.subjectNameBn : subject.subjectNameEn}
                  {subject.topics.length > 0 && (
                    <span className="ml-2 text-[11px] text-[var(--dashboard-text-secondary)]">
                      ({subject.topics.length} topic{
                        subject.topics.length !== 1 && "s"
                      })
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border rounded-lg p-4 bg-[var(--dashboard-surface)]">
        <h3 className="text-[14px] font-medium mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--dashboard-text-secondary)]"></span>
          {lang === "bn" ? "বিষয় ও টপিক নির্বাচন" : "Topic & Subtopic Selection"}
        </h3>
        <div className="space-y-2">
          {tree.flatMap((subject) =>
            subject.topics.map((topic) => {
              const topicKey = subject.subjectId + "-" + topic.topicId;
              const s = selected[topicKey];
              const topicState: TriState = s !== undefined ? s : 0;
              const nextState = topicState === 2 ? 0 : topicState + 1;
              return (
                <div key={topic.topicId} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTopicChange(topic.topicId, nextState)}
                    className="rounded-md border p-1.5 text-sm transition-colors hover:bg-[var(--dashboard-primary-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dashboard-focus-ring)]"
                    aria-checked={topicState === 1 || topicState === 2}
                    aria-indeterminate={topicState === 2}
                    aria-label={topicState === 2 ? "Indeterminate" : topicState === 1 ? "Selected" : "Not selected"}
                  >
                    {topicState === 1 ? "☑" : topicState === 2 ? "☐" : "☐"}
                  </button>
                  <span className="font-medium text-sm">
                    {lang === "bn" ? topic.topicNameBn : topic.topicNameEn}
                    {topic.subtopic && (
                      <span className="ml-2 text-[10px] text-[var(--dashboard-text-secondary)]">
                        ({topic.subtopic})
                      </span>
                    )}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="border rounded-lg p-4 bg-[var(--dashboard-surface)] min-w-0">
        <h3 className="text-[12px] font-medium mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--dashboard-text-secondary)]"></span>
          {lang === "bn" ? "ব্লুইম Summary" : "Blueprint Summary"}
        </h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>{lang === "bn" ? "সর্বমোট প্রশ্ন" : "Total Questions"}</span>
            <span className="font-medium">{totalSelected}</span>
          </div>
          <div className="flex justify-between">
            <span>{lang === "bn" ? "বৈচিত্য" : "Available"}</span>
            <span className="font-medium text-[var(--dashboard-text-secondary)]">
              {totalSelected > 0
                ? `${totalSelected} of ${Object.values(questionCounts).reduce(
                    (a, b) => a + b.total,
                    0
                  )}`
                : "0 of 0"}
            </span>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onFilterChange({ weakOnly: false })}
              className={`
                ${filters.weakOnly
                  ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                  : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"}
                rounded-md px-3 py-1.5 text-sm border border-[var(--dashboard-border-muted)] hover:bg-[var(--dashboard-primary-subtle)] transition-colors
              `}
              aria-pressed={filters.weakOnly}
            >
              {lang === "bn" ? "Weak " : "Weak "}{lang === "bn" ? "টপিক" : "Topics"}
            </button>
            <button
              type="button"
              onClick={() => onFilterChange({ unseenOnly: true })}
              className={`
                ${filters.unseenOnly
                  ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                  : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"}
                rounded-md px-3 py-1.5 text-sm border border-[var(--dashboard-border-muted)] hover:bg-[var(--dashboard-primary-subtle)] transition-colors
              `}
              aria-pressed={filters.unseenOnly}
            >
              {lang === "bn" ? "Unseen " : "Unseen "}{lang === "bn" ? "সুইয়াল" : "Questions"}
            </button>
            <button
              type="button"
              onClick={() => onFilterChange({ pyqOnly: true })}
              className={`
                ${filters.pyqOnly
                  ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                  : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"}
                rounded-md px-3 py-1.5 text-sm border border-[var(--dashboard-border-muted)] hover:bg-[var(--dashboard-primary-subtle)] transition-colors
              `}
              aria-pressed={filters.pyqOnly}
            >
              {lang === "bn" ? "PYQ " : "PYQ "}{lang === "bn" ? "Only" : "Only"}
            </button>
            <button
              type="button"
              onClick={() => onFilterChange({ difficulty: "All" })}
              className={`
                ${filters.difficulty === "All"
                  ? "bg-[var(--dashboard-primary)] text-[var(--dashboard-primary-subtle)]"
                  : "bg-[var(--dashboard-surface)] text-[var(--dashboard-text-primary)]"}
                rounded-md px-3 py-1.5 text-sm border border-[var(--dashboard-border-muted)] hover:bg-[var(--dashboard-primary-subtle)] transition-colors
              `}
              aria-pressed={filters.difficulty === "All"}
            >
              {lang === "bn" ? "All " : "All "}{lang === "bn" ? "difficulty" : "Difficulty"}
            </button>
          </div>
          {tree.flatMap((subject) =>
            subject.topics.map((topic) => {
              const countKey = subject.subjectId + "-" + topic.topicId;
              const qc = questionCounts[countKey] || { total: 0, selected: 0 };
              const accuracy = userAccuracy[countKey] || 0;
              const selectedCount = qc.selected;
              const totalCount = qc.total;
              return (
                <div key={topic.topicId} className="flex justify-between pt-1 border-b border-[var(--dashboard-border-muted)] last:mb-0">
                  <span className="text-[10px]">
                    {lang === "bn" ? topic.topicNameBn : topic.topicNameEn}{topic.subtopic && " - " + topic.subtopic}
                  </span>
                  <span className="text-[var(--dashboard-text-secondary)]">
                    {selectedCount}/{totalCount}
                  </span>
                  {totalCount > 0 && (
                    <span className="w-2 h-2 rounded-full mr-1 bg-[var(--dashboard-success)]" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
