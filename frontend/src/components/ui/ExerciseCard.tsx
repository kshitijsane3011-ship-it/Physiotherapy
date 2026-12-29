import React from 'react';
import fallbackExerciseImg from '@/assets/images/fallback-exercise.svg';
import { Button } from './Button';
import { StatusBadge, BadgeVariant } from './StatusBadge';

export interface ExerciseCardProps {
  title: string;
  category: string;
  setsReps: string;
  duration: string;
  thumbnailUrl?: string;
  statusLabel?: string;
  statusVariant?: BadgeVariant;
  difficulty?: string;
  exerciseType?: string;
  layout?: 'compact' | 'library' | 'library-list';
  actionLabel?: string;
  actionIcon?: string;
  onAction?: () => void;
  onPreview?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onAssign?: () => void;
  footerSlot?: React.ReactNode;
  className?: string;
}

const DIFFICULTY_VARIANT: Record<string, BadgeVariant> = {
  Beginner: 'teal',
  Intermediate: 'warning',
  Advanced: 'primary',
};

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  title,
  category,
  setsReps,
  duration,
  thumbnailUrl,
  statusLabel,
  statusVariant = 'secondary',
  difficulty,
  exerciseType,
  layout = 'compact',
  actionLabel,
  actionIcon = 'play_arrow',
  onAction,
  onPreview,
  onEdit,
  onDelete,
  onAssign,
  footerSlot,
  className = '',
}) => {
  const imageSrc = thumbnailUrl || fallbackExerciseImg;

  if (layout === 'library-list') {
    return (
      <article
        className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md ${className}`}
      >
        <div className="flex items-center gap-gutter-md min-w-0">
          <button
            type="button"
            onClick={onPreview}
            aria-label={`Preview ${title} video`}
            className="relative w-32 h-20 rounded overflow-hidden border border-light-outline-variant bg-light-surface-container shrink-0 group"
          >
            <img
              src={imageSrc}
              alt={`${title} demonstration`}
              onError={(e) => {
                e.currentTarget.src = fallbackExerciseImg;
              }}
              className="w-full h-full object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-light-scrim/20 group-hover:bg-light-scrim/35 transition-colors">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-primary">
                <span className="material-symbols-outlined material-symbols-filled text-headline-sm" aria-hidden="true">
                  play_arrow
                </span>
              </span>
            </span>
          </button>

          <div className="flex flex-col gap-gutter-xs min-w-0">
            <h2 className="font-title text-title-md text-light-primary truncate">{title}</h2>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <StatusBadge variant="navy" className="rounded">
                {category}
              </StatusBadge>
              {difficulty && (
                <StatusBadge variant={DIFFICULTY_VARIANT[difficulty] ?? 'teal'} className="rounded">
                  {difficulty}
                </StatusBadge>
              )}
              {exerciseType && (
                <StatusBadge variant="neutral" className="rounded">
                  {exerciseType}
                </StatusBadge>
              )}
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Suggested: {setsReps} · {duration}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
          {onPreview && (
            <Button variant="outline" size="sm" leftIcon="play_circle" onClick={onPreview}>
              Preview Video
            </Button>
          )}
          {onAssign && (
            <Button variant="secondary" size="sm" leftIcon="person_add" onClick={onAssign}>
              Assign to Patient
            </Button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${title}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                edit
              </span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${title}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                delete
              </span>
            </button>
          )}
        </div>
      </article>
    );
  }

  if (layout === 'library') {
    return (
      <article
        className={`h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col justify-between ${className}`}
      >
        <div>
          <div className="relative h-44 bg-light-surface-container overflow-hidden">
            <img
              src={imageSrc}
              alt={`${title} demonstration`}
              onError={(e) => {
                e.currentTarget.src = fallbackExerciseImg;
              }}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onPreview}
              aria-label={`Preview ${title} video`}
              className="absolute inset-0 flex items-center justify-center bg-light-scrim/20 hover:bg-light-scrim/35 transition-colors duration-state-change ease-state-change"
            >
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container-lowest text-light-primary">
                <span
                  className="material-symbols-outlined material-symbols-filled text-headline-md"
                  aria-hidden="true"
                >
                  play_arrow
                </span>
              </span>
            </button>
          </div>

          <div className="p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-start justify-between gap-gutter-xs">
              <h2 className="font-title text-title-md text-light-primary">{title}</h2>
              {(onEdit || onDelete) && (
                <div className="flex items-center gap-1 shrink-0">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={onEdit}
                      aria-label={`Edit ${title}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary"
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        edit
                      </span>
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={onDelete}
                      aria-label={`Delete ${title}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container"
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span className="px-gutter-sm py-0.5 rounded bg-navy-soft text-on-navy-soft font-label text-label-md">
                {category}
              </span>
              {difficulty && (
                <span
                  className={`px-gutter-sm py-0.5 rounded font-label text-label-md ${
                    difficulty === 'Intermediate'
                      ? 'bg-warning-container text-on-warning-container'
                      : difficulty === 'Advanced'
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'bg-teal-soft text-on-teal-soft'
                  }`}
                >
                  {difficulty}
                </span>
              )}
              {exerciseType && (
                <span className="px-gutter-sm py-0.5 rounded bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md">
                  {exerciseType}
                </span>
              )}
              {statusLabel && <StatusBadge variant={statusVariant}>{statusLabel}</StatusBadge>}
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Suggested: {setsReps} · {duration}
            </p>
          </div>
        </div>

        {(footerSlot || onPreview || onAssign || (actionLabel && onAction)) && (
          <footer className="px-gutter-md pb-gutter-md pt-gutter-sm border-t border-light-outline-variant flex items-center gap-gutter-xs">
            {footerSlot ??
              (onPreview || onAssign ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon="play_circle"
                    onClick={onPreview}
                    className="flex-1"
                  >
                    Preview Video
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon="person_add"
                    onClick={onAssign}
                    className="flex-1"
                  >
                    Assign to Patient
                  </Button>
                </>
              ) : (
                actionLabel &&
                onAction && (
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    leftIcon={actionIcon}
                    onClick={onAction}
                  >
                    {actionLabel}
                  </Button>
                )
              ))}
          </footer>
        )}
      </article>
    );
  }

  const isCompleted = statusVariant === 'success';

  return (
    <article
      className={`w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm ${className}`}
    >
      <div className="flex items-start gap-gutter-md">
        <div className="relative w-28 h-20 rounded-md overflow-hidden border border-light-outline-variant shrink-0 bg-light-surface-container-low">
          <img
            src={imageSrc}
            alt={`${title} video thumbnail`}
            onError={(e) => {
              e.currentTarget.src = fallbackExerciseImg;
            }}
            className="w-full h-full object-cover"
          />
          <span
            className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
          </span>
        </div>

        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-sm text-light-secondary">{category}</span>
            {statusLabel && <StatusBadge variant={statusVariant}>{statusLabel}</StatusBadge>}
          </div>
          <h3 className="font-title text-title-md text-light-primary">{title}</h3>
          <div className="flex items-center gap-gutter-md text-light-on-surface-variant">
            <span className="font-body text-body-sm tabular-nums">{setsReps}</span>
            <span className="font-body text-body-sm tabular-nums">{duration}</span>
          </div>
        </div>
      </div>

      {footerSlot ??
        (actionLabel && onAction && (
          <Button
            variant={isCompleted ? 'outline' : 'primary'}
            size="lg"
            fullWidth
            leftIcon={isCompleted ? 'replay' : actionIcon}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        ))}
    </article>
  );
};
