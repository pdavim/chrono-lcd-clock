import React from 'react';
import {
  AlarmClockConfig,
  ClockMode,
  EVENT_UNIT_META,
  EventCountdownConfig,
  FocusPhase,
  FocusState,
  IntervalPhase,
  IntervalState,
  JujitsuPhase,
  JujitsuState,
  LiveClockTimezone,
  TimeUntilTarget,
  formatAlarmTimeLabel,
  formatDurationMs,
  formatEventTargetLabel,
  formatTimeUntilLabel,
  getEventDisplayTitle,
  resolveEventVisibilityFlags,
  sanitizeEventVisibleUnits,
} from '../utils/time';

export interface BgFlashEvent {
  key: number;
  kind: 'phase' | 'complete' | 'tick';
}

interface ClockFaceProps {
  displayRef: React.RefObject<HTMLDivElement | null>;
  initialText: string;
  mode: ClockMode;
  liveClockTimezone: LiveClockTimezone;
  showDate: boolean;
  calendarDateText: string;
  showSessionElapsed: boolean;
  sessionElapsedText: string;
  isAutoDimmed: boolean;
  intervalState: IntervalState;
  jujitsuState: JujitsuState;
  focusState: FocusState;
  alarmClock: AlarmClockConfig;
  eventConfig: EventCountdownConfig;
  isEventReached: boolean;
  eventDisplayPattern: string;
  eventPresentTimeText: string;
  eventPresentDateText: string;
  timeUntilTarget: TimeUntilTarget;
  isTimeUntilTomorrow: boolean;
  isAlarmBlinking: boolean;
  isAlarmClockRinging: boolean;
  snoozeRemainingMs: number | null;
  phaseFlashKey: number;
  bgFlashEvent: BgFlashEvent | null;
  onClockAreaClick: () => void;
  onClockAreaDoubleClick?: () => void;
  onStopRingingAlarm: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSnoozeRingingAlarm: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ClockFace({
  displayRef,
  initialText,
  mode,
  liveClockTimezone,
  showDate,
  calendarDateText,
  showSessionElapsed,
  sessionElapsedText,
  isAutoDimmed,
  intervalState,
  jujitsuState,
  focusState,
  alarmClock,
  eventConfig,
  isEventReached,
  eventDisplayPattern,
  eventPresentTimeText,
  eventPresentDateText,
  timeUntilTarget,
  isTimeUntilTomorrow,
  isAlarmBlinking,
  isAlarmClockRinging,
  snoozeRemainingMs,
  phaseFlashKey,
  bgFlashEvent,
  onClockAreaClick,
  onClockAreaDoubleClick,
  onStopRingingAlarm,
  onSnoozeRingingAlarm,
}: ClockFaceProps) {
  const eventVis = resolveEventVisibilityFlags(eventConfig);

  const renderStatusLine = () => {
    if (isAlarmClockRinging) {
      return (
        <div
          data-testid="alarm-clock-status"
          aria-live="assertive"
          className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-95 tabular-nums select-none"
        >
          <span>Alarm Ringing</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="font-normal opacity-85">
            {formatAlarmTimeLabel(alarmClock)}
          </span>
        </div>
      );
    }

    if (mode === ClockMode.AlarmClock) {
      if (snoozeRemainingMs !== null && snoozeRemainingMs > 0) {
        const snoozeCountdown = formatDurationMs(snoozeRemainingMs, {
          hh: false,
          mm: true,
          ss: true,
          ms: false,
        });
        return (
          <div
            data-testid="alarm-clock-status"
            aria-live="polite"
            className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums select-none"
          >
            <span>Alarm Snoozed</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="font-normal opacity-80">{snoozeCountdown}</span>
          </div>
        );
      }

      return (
        <div
          data-testid="alarm-clock-status"
          aria-live="polite"
          className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums select-none"
        >
          <span>Alarm {formatAlarmTimeLabel(alarmClock)}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="font-normal opacity-80">
            {alarmClock.enabled ? 'Armed' : 'Off'}
          </span>
        </div>
      );
    }

    if (mode === ClockMode.Interval) {
      const phaseLabel =
        intervalState.phase === IntervalPhase.Work
          ? 'Work'
          : intervalState.phase === IntervalPhase.Rest
            ? 'Rest'
            : 'Session Complete';

      return (
        <div
          data-testid="interval-status"
          aria-live="polite"
          className="mb-6 flex items-center justify-center gap-3.5 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums select-none"
        >
          <span>{phaseLabel}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="opacity-80 font-normal">
            Cycle {intervalState.currentCycle} of {intervalState.totalCycles}
          </span>
        </div>
      );
    }

    if (mode === ClockMode.Jujitsu) {
      const phaseLabel =
        jujitsuState.phase === JujitsuPhase.Countdown
          ? 'Combat'
          : jujitsuState.phase === JujitsuPhase.Cooldown
            ? 'Cooldown'
            : 'Training Complete';

      const totalHasHours = jujitsuState.totalRemainingMs >= 3_600_000;
      const totalLeftFormatted = formatDurationMs(
        jujitsuState.totalRemainingMs,
        {
          hh: totalHasHours,
          mm: true,
          ss: true,
          ms: false,
        }
      );

      const isFinalCooldownSeconds =
        jujitsuState.phase === JujitsuPhase.Cooldown &&
        jujitsuState.remainingMs > 0 &&
        jujitsuState.remainingMs <= 5000;
      const finalSecondNumber = isFinalCooldownSeconds
        ? Math.ceil(jujitsuState.remainingMs / 1000)
        : null;

      return (
        <div
          data-testid="jujitsu-status"
          aria-live="polite"
          className="mb-6 flex flex-wrap items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums select-none"
        >
          <span>{phaseLabel}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="font-normal opacity-80">
            {jujitsuState.phase === JujitsuPhase.Completed
              ? `${jujitsuState.round} ${jujitsuState.round === 1 ? 'Round' : 'Rounds'}`
              : `Round ${jujitsuState.round}`}
          </span>
          {jujitsuState.phase !== JujitsuPhase.Completed && (
            <>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span
                data-testid="jujitsu-total-remaining"
                className="font-normal opacity-80"
              >
                {totalLeftFormatted} Left
              </span>
            </>
          )}
          {finalSecondNumber !== null && (
            <>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span
                data-testid="jujitsu-cooldown-alert"
                className="font-bold opacity-100"
              >
                Ready {finalSecondNumber}s
              </span>
            </>
          )}
        </div>
      );
    }

    if (mode === ClockMode.FocusSession) {
      const phaseLabel =
        focusState.phase === FocusPhase.Focus
          ? 'Focus'
          : focusState.phase === FocusPhase.Break
            ? 'Short Break'
            : 'Focus Complete';

      return (
        <div
          data-testid="focus-status"
          aria-live="polite"
          className="mb-6 flex flex-col items-center justify-center gap-3 select-none"
        >
          <div className="flex flex-wrap items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums">
            <span>{phaseLabel}</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="font-normal opacity-80">
              Cycle {focusState.currentSession} of {focusState.totalSessions}
            </span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span
              data-testid="focus-completed-count"
              className="font-normal opacity-80"
            >
              {focusState.completedSessions} of {focusState.totalSessions} Done
            </span>
          </div>

          <div
            data-testid="focus-progress-bar"
            aria-hidden="true"
            className="flex items-center justify-center gap-1.5"
          >
            {Array.from({ length: focusState.totalSessions }).map((_, idx) => {
              const isDone = idx < focusState.completedSessions;
              const isCurrentFocus =
                idx === focusState.currentSession - 1 &&
                focusState.phase === FocusPhase.Focus;
              const segOpacity = isDone
                ? 'opacity-95'
                : isCurrentFocus
                  ? 'opacity-45'
                  : 'opacity-15';

              return (
                <span
                  key={`seg-${idx}`}
                  className={`h-1.5 w-6 sm:w-8 rounded-xs bg-current transition-opacity duration-200 ${segOpacity}`}
                />
              );
            })}
          </div>
        </div>
      );
    }

    if (mode === ClockMode.Countdown && isAlarmBlinking) {
      return (
        <div
          data-testid="countdown-status"
          aria-live="assertive"
          className="mb-6 flex items-center justify-center gap-2 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 select-none"
        >
          <span>Time Up</span>
        </div>
      );
    }

    if (mode === ClockMode.EventCountdown) {
      const eventTitle = getEventDisplayTitle(eventConfig);
      const targetLabel = formatEventTargetLabel(eventConfig);
      const reached = isAlarmBlinking || isEventReached;

      return (
        <div
          data-testid="event-countdown-status"
          aria-live={reached ? 'assertive' : 'polite'}
          className="mb-5 sm:mb-6 flex flex-col items-center justify-center gap-1.5 max-w-[92vw] text-center tracking-wide opacity-95 tabular-nums select-none"
        >
          <span
            data-testid="event-countdown-title"
            className="event-title-text max-w-[90vw] sm:max-w-[78vw] font-semibold text-balance line-clamp-2 break-words"
          >
            {eventTitle}
          </span>
          {(reached || eventVis.showEventDate) && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm sm:text-lg md:text-xl font-normal opacity-80">
              {reached && (
                <span className="font-semibold opacity-95 whitespace-nowrap">
                  D-Day Reached
                </span>
              )}
              {reached && eventVis.showEventDate && (
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
              )}
              {eventVis.showEventDate && (
                <span
                  data-testid="event-countdown-target-date"
                  className="whitespace-nowrap"
                >
                  {targetLabel}
                </span>
              )}
            </div>
          )}
        </div>
      );
    }

    if (mode === ClockMode.TimeUntil) {
      if (isAlarmBlinking) {
        return (
          <div
            data-testid="time-until-status"
            aria-live="assertive"
            className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-95 tabular-nums select-none"
          >
            <span>Target Reached</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span className="font-normal opacity-85">
              {formatTimeUntilLabel(timeUntilTarget)}
            </span>
          </div>
        );
      }

      return (
        <div
          data-testid="time-until-status"
          aria-live="polite"
          className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-wider opacity-90 tabular-nums select-none"
        >
          <span>Until {formatTimeUntilLabel(timeUntilTarget)}</span>
          {isTimeUntilTomorrow && (
            <>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span className="font-normal opacity-80">Tomorrow</span>
            </>
          )}
        </div>
      );
    }

    if (
      mode === ClockMode.LiveClock &&
      liveClockTimezone === LiveClockTimezone.UTC
    ) {
      return (
        <div
          data-testid="live-clock-timezone"
          aria-live="polite"
          className="mb-6 flex items-center justify-center gap-3 text-base sm:text-xl md:text-2xl font-semibold tracking-widest opacity-85 select-none"
        >
          <span>UTC</span>
        </div>
      );
    }

    return null;
  };

  const shouldBlinkDigits = isAlarmBlinking || isAlarmClockRinging;
  const showEventPresentTime =
    mode === ClockMode.EventCountdown && eventVis.showCurrentTime;
  const showEventPresentDate =
    mode === ClockMode.EventCountdown && eventVis.showCurrentDate;
  const showEventPresentDateTime =
    showEventPresentTime || showEventPresentDate;
  const showStandaloneDate = mode !== ClockMode.EventCountdown && showDate;
  const activeEventUnits = sanitizeEventVisibleUnits(eventConfig.visibleUnits);
  const activeEventMeta = EVENT_UNIT_META.filter((u) => activeEventUnits[u.key]);
  const eventPatternParts = eventDisplayPattern.split(':');

  return (
    <main
      onClick={onClockAreaClick}
      onDoubleClick={onClockAreaDoubleClick}
      className="relative flex h-dvh w-screen flex-col items-center justify-center overflow-hidden px-4 select-none touch-manipulation cursor-pointer"
    >
      {bgFlashEvent && bgFlashEvent.key > 0 && (
        <div
          key={`bg-flash-${bgFlashEvent.key}`}
          data-testid="bg-flash-layer"
          aria-hidden="true"
          className={`clock-bg-flash-layer pointer-events-none fixed inset-0 z-0 opacity-0 ${
            bgFlashEvent.kind === 'complete'
              ? 'animate-bg-flash-complete'
              : bgFlashEvent.kind === 'tick'
                ? 'animate-bg-flash-tick'
                : 'animate-bg-flash-phase'
          }`}
        />
      )}

      {phaseFlashKey > 0 && (
        <div
          key={`cue-${phaseFlashKey}`}
          aria-hidden="true"
          className="animate-screen-cue pointer-events-none fixed inset-3 z-10 rounded-3xl border-2 border-current opacity-0"
        />
      )}

      <div
        data-testid="clock-dim-container"
        data-dimmed={isAutoDimmed ? 'true' : 'false'}
        className={`relative z-10 flex flex-col items-center justify-center ${
          isAutoDimmed ? 'clock-auto-dimmed' : 'clock-dim-surface'
        }`}
      >
        {renderStatusLine()}

        <div
          key={phaseFlashKey}
          className={`flex flex-col items-center ${
            phaseFlashKey > 0 ? 'animate-phase-flash' : ''
          }`}
        >
          <div
            id="display"
            ref={displayRef}
            data-testid="clock-display"
            role="timer"
            aria-label="Clock display"
            className={`clock-digits text-center select-none ${
              shouldBlinkDigits ? 'animate-alarm-blink' : ''
            }`}
          >
            {initialText}
          </div>

          {mode === ClockMode.EventCountdown && (
            <div
              data-testid="event-unit-labels"
              aria-hidden="true"
              className="mt-3 flex items-start justify-center text-center text-[11px] sm:text-sm md:text-base font-semibold tracking-wider opacity-75 select-none"
            >
              {activeEventMeta.map((unit, idx) => {
                const digitsMask = eventPatternParts[idx] ?? '88';
                return (
                  <React.Fragment key={unit.key}>
                    {idx > 0 && (
                      <span className="clock-digits h-0 overflow-hidden opacity-0 select-none pointer-events-none">
                        :
                      </span>
                    )}
                    <div className="flex flex-col items-center px-0.5">
                      <span className="clock-digits h-0 overflow-hidden opacity-0 select-none pointer-events-none">
                        {digitsMask}
                      </span>
                      <span
                        data-testid={`event-unit-label-${unit.key}`}
                        className="whitespace-nowrap"
                      >
                        {unit.label}
                      </span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        {(showEventPresentDateTime ||
          showStandaloneDate ||
          showSessionElapsed) && (
          <div className="mt-6 flex flex-col items-center justify-center gap-2.5 select-none">
            {showEventPresentDateTime && (
              <div
                data-testid="event-present-datetime"
                aria-label="Current time and date"
                className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 text-base sm:text-xl md:text-2xl opacity-80 tabular-nums"
              >
                {showEventPresentTime && (
                  <span
                    data-testid="event-present-time"
                    className="session-subcounter-digits"
                  >
                    {eventPresentTimeText}
                  </span>
                )}
                {showEventPresentTime && showEventPresentDate && (
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                )}
                {showEventPresentDate && (
                  <span
                    data-testid="event-present-date"
                    className="inline-flex items-baseline"
                  >
                    {eventPresentDateText.split('/').map((part, idx, arr) => (
                      <React.Fragment key={`evt-present-date-${idx}`}>
                        <span className="session-subcounter-digits">{part}</span>
                        {idx < arr.length - 1 && (
                          <span className="mx-1 font-sans font-semibold opacity-70">
                            /
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </span>
                )}
              </div>
            )}

            {showStandaloneDate && (
              <div
                data-testid="calendar-date"
                aria-label="Current calendar date"
                className="flex items-baseline justify-center text-base sm:text-xl md:text-2xl opacity-80"
              >
                {calendarDateText.split('/').map((part, idx, arr) => (
                  <React.Fragment key={`date-part-${idx}`}>
                    <span className="session-subcounter-digits">{part}</span>
                    {idx < arr.length - 1 && (
                      <span className="mx-1 font-sans font-semibold opacity-70">
                        /
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {showSessionElapsed && (
              <div
                data-testid="session-subcounter"
                aria-label="Session elapsed time"
                className="flex items-center justify-center gap-3 text-sm sm:text-base md:text-lg opacity-75"
              >
                <span className="font-medium tracking-wide opacity-80">
                  Session
                </span>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span
                  data-testid="session-subcounter-value"
                  className="session-subcounter-digits text-base sm:text-xl md:text-2xl"
                >
                  {sessionElapsedText}
                </span>
              </div>
            )}
          </div>
        )}

        {isAlarmClockRinging && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              id="stop-alarm-btn"
              type="button"
              onClick={onStopRingingAlarm}
              className="alarm-action-primary h-12 min-w-[132px] rounded-xl px-6 text-sm font-bold tracking-wide transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Stop Alarm
            </button>
            <button
              id="snooze-alarm-btn"
              type="button"
              onClick={onSnoozeRingingAlarm}
              className="alarm-action-secondary h-12 min-w-[132px] rounded-xl border-2 px-6 text-sm font-semibold tracking-wide transition-transform active:scale-95 hover:opacity-85 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Snooze 5m
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

