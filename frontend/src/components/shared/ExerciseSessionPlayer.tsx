import { usePatientAuth } from '@/context/PatientAuthContext';

import {
  createDraftKey,
  saveExerciseDraft,
  getExerciseDraft,
  clearExerciseDraft
} from '@/services/exerciseDraftService';

import {
  useEffect,
  useRef,
  useState
} from 'react';

import { fetchProtectedMedia } from '@/services/api';

import {
  completePatientExercise,
  type PatientExercise
} from '@/services/patientService';

interface Props {
  exercise: PatientExercise;
  token: string;
  onSaved: () => void;
}

type Phase = 'exercise' | 'rest' | 'finished';

const primary =
  'w-full rounded-xl bg-light-primary text-light-on-primary px-4 py-4 font-semibold disabled:opacity-50';

const secondary =
  'w-full rounded-xl border border-light-outline-variant px-4 py-3 font-semibold text-light-primary disabled:opacity-50';

const panel =
  'rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-4 space-y-4';

function formatTime(seconds: number) {

  const value = Math.max(0, seconds);

  return (
    String(Math.floor(value / 60)).padStart(2, '0') +
    ':' +
    String(value % 60).padStart(2, '0')
  );
}

export function ExerciseSessionPlayer({
  exercise,
  token,
  onSaved
}: Props) {

  const videoRef = useRef<HTMLVideoElement>(null);
  const submitting = useRef(false);

  const prescribedSeconds = Math.max(
    0,
    Number(exercise.durationSeconds || 0)
  );

  const prescribedSets = Number(exercise.sets);
  const prescribedReps = Number(exercise.reps || 0);

  const sessionNumber =
    Number(exercise.completedSessions) + 1;

  const [source, setSource] = useState('');

  const [thumbnail, setThumbnail] = useState('');

  useEffect(() => {

    let active = true;
    let objectUrl = '';

    setThumbnail('');

    if (!exercise.thumbnailUrl || !token) return;

    fetchProtectedMedia(exercise.thumbnailUrl, token)
      .then(url => {

        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;
        setThumbnail(url);

      })
      .catch(() => {
        console.warn('Exercise thumbnail unavailable.');
      });

    return () => {

      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

    };

  }, [exercise.thumbnailUrl, token]);

  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  const [phase, setPhase] = useState<Phase>('exercise');

  const [completedSets, setCompletedSets] = useState(0);
  const [remaining, setRemaining] = useState(prescribedSeconds);
  const [elapsed, setElapsed] = useState(0);

  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);

  const [pain, setPain] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const { patient } = usePatientAuth();

  const draftKey = createDraftKey(
    patient?.id || 0,
    exercise.assignmentId,
    sessionNumber,
    exercise.scheduledDate.slice(0, 10)
  );

  const [draftReady, setDraftReady] = useState(false);
  const [restored, setRestored] = useState(false);
  const [storageError, setStorageError] = useState('');

  const savedSuccessfully = useRef(false);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {

    let active = true;

    setDraftReady(false);
    setRunning(false);

    async function restoreDraft() {

      try {

        const draft = await getExerciseDraft(draftKey);

        if (!active) return;

        if (draft) {

          if (
            draft.completedSets > prescribedSets ||
            (draft.phase === 'finished' &&
              draft.completedSets !== prescribedSets) ||
            (draft.phase !== 'finished' &&
              draft.completedSets >= prescribedSets) ||
            draft.remaining >
              (draft.phase === 'rest'
                ? exercise.restSeconds
                : prescribedSeconds)
          ) {
            throw new Error('Saved progress is incompatible.');
          }

          setPhase(draft.phase);
          setCompletedSets(draft.completedSets);
          setRemaining(draft.remaining);
          setElapsed(draft.elapsed);
          setStarted(draft.started);
          setPain(draft.pain);
          setFeedback(draft.feedback);

          setRestored(
            draft.completedSets > 0 ||
            draft.elapsed > 0 ||
            draft.started ||
            draft.phase === 'finished'
          );

        }

        setDraftReady(true);

      } catch {

        if (active) {
          setStorageError(
            'Unable to restore saved progress. Reopen this exercise to retry.'
          );
        }

      }
    }

    void restoreDraft();

    return () => {
      active = false;
    };

  }, [
    draftKey,
    prescribedSets,
    prescribedSeconds,
    exercise.restSeconds
  ]);

  useEffect(() => {

    if (
      !draftReady ||
      !patient ||
      savedSuccessfully.current
    ) return;

    const snapshot = {
      phase,
      completedSets,
      remaining,
      elapsed,
      started,
      pain,
      feedback,
      updatedAt: Date.now()
    };

    writeQueue.current = writeQueue.current
      .catch(() => {})
      .then(async () => {

        if (savedSuccessfully.current) return;

        await saveExerciseDraft(
          draftKey,
          snapshot
        );

        setStorageError('');

      })
      .catch(() => {

        setStorageError(
          'Progress could not be saved on this device.'
        );

      });

  }, [
    draftKey,
    draftReady,
    patient,
    phase,
    completedSets,
    remaining,
    elapsed,
    started,
    pain,
    feedback
  ]);


  useEffect(() => {

    let active = true;
    let objectUrl = '';

    setLoading(true);
    setReady(false);
    setSource('');
    setError('');

    fetchProtectedMedia(exercise.videoUrl, token)
      .then(url => {

        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;

        setSource(url);
        setLoading(false);

      })
      .catch(err => {

        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load exercise video.'
        );

        setLoading(false);

      });

    return () => {

      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [exercise.videoUrl, token]);

  useEffect(() => {

    if (!running || phase === 'finished') return;

    const timer = window.setInterval(() => {

      if (phase === 'exercise') {

        setElapsed(value => value + 1);

        if (prescribedSeconds > 0) {
          setRemaining(value => Math.max(0, value - 1));
        }

      } else {

        setRemaining(value => Math.max(0, value - 1));

      }

    }, 1000);

    return () => window.clearInterval(timer);

  }, [running, phase, prescribedSeconds]);

  useEffect(() => {

    if (remaining !== 0) return;

    if (phase === 'rest') {

      setRunning(false);
      setPhase('exercise');
      setRemaining(prescribedSeconds);
      setStarted(false);

    } else if (
      phase === 'exercise' &&
      prescribedSeconds > 0
    ) {

      videoRef.current?.pause();
      setRunning(false);

    }

  }, [remaining, phase, prescribedSeconds]);

  useEffect(() => {

    function pauseWhenHidden() {

      if (document.hidden) {
        videoRef.current?.pause();
        setRunning(false);
      }

    }

    document.addEventListener(
      'visibilitychange',
      pauseWhenHidden
    );

    return () => {

      document.removeEventListener(
        'visibilitychange',
        pauseWhenHidden
      );

    };

  }, []);

  async function togglePlayback() {

    if (phase === 'finished') return;

    if (running) {

      videoRef.current?.pause();
      setRunning(false);
      return;

    }

    if (phase === 'rest') {

      setRunning(true);
      return;

    }

    if (
      prescribedSeconds > 0 &&
      remaining === 0
    ) return;

    if (!videoRef.current || !ready) return;

    setError('');

    try {

      await videoRef.current.play();

    } catch {

      setRunning(false);
      setError('Unable to start video. Please try again.');

    }

  }

  function completeSet() {

    if (phase !== 'exercise' || !started) return;

    if (
      prescribedSeconds > 0 &&
      remaining > 0
    ) return;

    videoRef.current?.pause();
    setRunning(false);

    const next = completedSets + 1;

    setCompletedSets(next);

    if (next >= prescribedSets) {

      setPhase('finished');
      return;

    }

    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }

    setStarted(false);

    if (exercise.restSeconds > 0) {

      setPhase('rest');
      setRemaining(exercise.restSeconds);
      setRunning(true);

    } else {

      setPhase('exercise');
      setRemaining(prescribedSeconds);

    }

  }

  async function saveCompletion() {

    if (
      phase !== 'finished' ||
      completedSets !== prescribedSets ||
      submitting.current
    ) return;

    if (
      sessionNumber < 1 ||
      sessionNumber > exercise.sessionsPerDay
    ) {

      setError('This session has already been completed.');
      return;

    }

    submitting.current = true;

    setSaving(true);
    setError('');

    try {

      await completePatientExercise(
        exercise.assignmentId,
        {
          sessionNumber,
          completedSets,
          completedReps:
            completedSets * prescribedReps,
          actualDurationSeconds: elapsed,
          painLevel:
            pain === '' ? undefined : Number(pain),
          patientFeedback:
            feedback.trim() || undefined
        },
        token
      );

      savedSuccessfully.current = true;

      await writeQueue.current;

      try {
        await clearExerciseDraft(draftKey);
      } catch {
        console.warn('Completed draft cleanup failed.');
      }

      onSaved();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save exercise completion.'
      );

    } finally {

      submitting.current = false;
      setSaving(false);

    }

  }

  if (!draftReady) {

    return (
      <div className={panel}>
        <p role="status">
          {storageError || 'Restoring exercise progress...'}
        </p>
      </div>
    );

  }

  const canCompleteSet =
    phase === 'exercise' &&
    started &&
    (
      prescribedSeconds === 0 ||
      remaining === 0
    );

  return (

    <div className="space-y-4">

      {restored && (
        <p className="rounded-xl border p-3 text-sm text-light-secondary">
          Saved exercise progress restored.
        </p>
      )}

      {storageError && (
        <p role="alert" className="text-sm text-red-600">
          {storageError}
        </p>
      )}


      <h1 className="text-2xl font-bold text-light-primary">

        {exercise.title}

      </h1>

      <div className="flex justify-between text-sm">

        <span>
          Session {sessionNumber}/{exercise.sessionsPerDay}
        </span>

        <span>
          Sets {completedSets}/{prescribedSets}
        </span>

      </div>

      <div className="h-2 rounded-full bg-light-surface-container-high overflow-hidden">

        <div
          className="h-full bg-light-secondary rounded-full"
          style={{
            width: `${completedSets / prescribedSets * 100}%`
          }}
        />

      </div>

      {phase !== 'finished' && (

        <>

          <div className={panel}>

            {loading && <p>Loading exercise video...</p>}

            {source && (

              <video
                ref={videoRef}
                src={source} poster={thumbnail}
                className="w-full rounded-xl bg-black"
                playsInline
                loop
                preload="auto"
                onCanPlay={() => setReady(true)}
                onPlaying={() => {
                  if (phase !== 'exercise') {
                    videoRef.current?.pause();
                    return;
                  }
                  setStarted(true);
                  setRunning(true);
                }}
                onPause={() => {
                  if (phase === 'exercise') {
                    setRunning(false);
                  }
                }}
                onWaiting={() => {
                  if (phase === 'exercise') {
                    setRunning(false);
                  }
                }}
                onError={() => {
                  setReady(false);
                  setRunning(false);
                  setError('Video playback failed.');
                }}
              />

            )}

            <div className="grid grid-cols-3 gap-2 text-center">

              <div>

                <p className="text-xs">Sets</p>

                <p className="font-bold text-xl">
                  {prescribedSets}
                </p>

              </div>

              <div>

                <p className="text-xs">Reps / Set</p>

                <p className="font-bold text-xl">
                  {prescribedReps || '-'}
                </p>

              </div>

              <div>

                <p className="text-xs">Rest</p>

                <p className="font-bold text-xl">
                  {exercise.restSeconds}s
                </p>

              </div>

            </div>

          </div>

          <div className={`${panel} text-center`}>

            <p className="font-semibold">

              {phase === 'rest'
                ? 'Rest Time'
                : `Set ${completedSets + 1} of ${prescribedSets}`}

            </p>

            <p className="text-6xl font-bold font-mono tabular-nums text-light-primary">

              {formatTime(
                phase === 'exercise' &&
                prescribedSeconds === 0
                  ? elapsed
                  : remaining
              )}

            </p>

            {phase === 'exercise' &&
             prescribedSeconds === 0 && (

              <p className="text-sm">
                Complete your prescribed repetitions.
              </p>

            )}

            {!(phase === 'exercise' &&
               prescribedSeconds > 0 &&
               remaining === 0) && (

              <button
                className={primary}
                onClick={togglePlayback}
                disabled={
                  phase === 'exercise' &&
                  (!ready || loading)
                }
              >

                {running
                  ? 'Pause'
                  : started || phase === 'rest'
                    ? 'Resume'
                    : 'Start'}

              </button>

            )}

            {canCompleteSet && (

              <button
                className={secondary}
                onClick={completeSet}
              >

                {prescribedReps > 0
                  ? `Confirm ${prescribedReps} Reps & Complete Set`
                  : 'Complete Set'}

              </button>

            )}

          </div>

          {exercise.doctorInstructions && (

            <div className={panel}>

              <h2 className="font-semibold">
                Doctor Instructions
              </h2>

              <p className="text-sm whitespace-pre-wrap">
                {exercise.doctorInstructions}
              </p>

            </div>

          )}

          {exercise.instructions && (

            <div className={panel}>

              <h2 className="font-semibold">
                Exercise Instructions
              </h2>

              <p className="text-sm whitespace-pre-wrap">
                {exercise.instructions}
              </p>

            </div>

          )}

        </>

      )}

      {phase === 'finished' && (

        <div className={panel}>

          <div className="text-center space-y-2">

            <span className="material-symbols-outlined text-5xl text-light-secondary">
              check_circle
            </span>

            <h2 className="text-2xl font-bold">
              All Sets Completed!
            </h2>

            <p>
              {completedSets}/{prescribedSets} sets
            </p>

            <p>
              Active Time: {formatTime(elapsed)}
            </p>

          </div>

          <label className="block text-sm font-medium">

            Pain Level (Optional)

            <select
              className="w-full mt-2 rounded-xl border px-3 py-3"
              value={pain}
              onChange={e => setPain(e.target.value)}
            >

              <option value="">Not reported</option>

              {Array.from({length: 11}, (_, i) => (

                <option key={i} value={i}>
                  {i}/10
                </option>

              ))}

            </select>

          </label>

          <label className="block text-sm font-medium">

            Feedback (Optional)

            <textarea
              className="w-full mt-2 rounded-xl border p-3"
              rows={3}
              maxLength={1000}
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="How did you feel?"
            />

          </label>

          <button
            className={primary}
            onClick={saveCompletion}
            disabled={saving}
          >

            {saving ? 'Saving...' : 'Save & Continue'}

          </button>

        </div>

      )}

      {error && (

        <p role="alert" className="text-red-600 text-sm">
          {error}
        </p>

      )}

    </div>

  );
}
