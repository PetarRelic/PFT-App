package com.pftapp.application.gym;

import com.pftapp.application.account.InputProblem;
import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.domain.gym.DeloadCalendar;
import com.pftapp.domain.gym.Exercise;
import com.pftapp.domain.gym.ExerciseSession;
import com.pftapp.domain.gym.LoggingWindow;
import com.pftapp.domain.gym.PlannedExercise;
import com.pftapp.domain.gym.PlannedSession;
import com.pftapp.domain.gym.Prescription;
import com.pftapp.domain.gym.Progression;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.Suggestion;
import com.pftapp.domain.gym.WeekPlan;
import com.pftapp.domain.gym.Workout;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.stream.IntStream;

/** The week plan (GYM-01), Today's workout (GYM-02) and the swap options of a planned exercise (GYM-05). */
public class ShowPlan {

    /** EXP-6. */
    static final int DAILY_STEP_TARGET = 8000;
    private static final int DAYS_TO_LOOK_FOR_NEXT_SESSION = 14;

    private final GymData data;
    private final Progression progression = new Progression();

    public ShowPlan(GymData data) {
        this.data = data;
    }

    public WeekView week(UserId userId, LocalDate anyDay) {
        return week(data.load(userId), anyDay);
    }

    public TodayView today(UserId userId) {
        UserGym gym = data.load(userId);
        LocalDate today = data.today();
        WeekView week = week(gym, today);
        OptionalInt weekNumber = week.followPlan() ? OptionalInt.of(week.weekNumber()) : OptionalInt.empty();
        return new TodayView(today, week.day(today), nextSession(gym, today), week.deload(), week.followPlan(),
                DAILY_STEP_TARGET, weekNumber, sessionOfWeek(week, today), gym.training().sessionMinutes());
    }

    /** HOME-01d: only lifting sessions count; rest and cardio days have no place. */
    private static Optional<SessionOfWeek> sessionOfWeek(WeekView week, LocalDate today) {
        List<LocalDate> liftingDays = week.days().stream()
                .filter(day -> day.session().filter(session -> session.type() != SessionType.CARDIO).isPresent())
                .map(DayView::date)
                .toList();
        int index = liftingDays.indexOf(today);
        return index < 0 ? Optional.empty() : Optional.of(new SessionOfWeek(index + 1, liftingDays.size()));
    }

    /** GYM-05a, GYM-05c: the other exercises of the slot, with the planned prescription and their own suggestion. */
    public List<ExerciseView> swapOptions(UserId userId, LocalDate date, int position) {
        UserGym gym = data.load(userId);
        PlannedExercise planned = gym.weekPlan(date).sessionOn(date.getDayOfWeek())
                .flatMap(session -> session.exercises().stream().filter(exercise -> exercise.position() == position).findFirst())
                .orElseThrow(() -> new InvalidInputException(List.of(InputProblem.format("position"))));
        boolean deload = gym.calendar().isDeloadWeek(date);
        return gym.planner().sessionBuilder().alternatives(planned.exercise(), gym.training()).stream()
                .map(option -> view(gym, new PlannedExercise(position, option, planned.prescription()), deload))
                .toList();
    }

    private WeekView week(UserGym gym, LocalDate anyDay) {
        LocalDate monday = DeloadCalendar.mondayOf(anyDay);
        DeloadCalendar calendar = gym.calendar();
        boolean deload = gym.schedule().followPlan() && calendar.isDeloadWeek(monday);
        WeekPlan plan = gym.weekPlan(monday);
        List<DayView> days = IntStream.range(0, 7)
                .mapToObj(monday::plusDays)
                .map(date -> day(gym, plan, date, deload))
                .toList();
        return new WeekView(monday, calendar.weekNumber(monday), deload, gym.schedule().followPlan(), gym.trainingDays(),
                plan.volumeFlags(), days);
    }

    private DayView day(UserGym gym, WeekPlan plan, LocalDate date, boolean deload) {
        Optional<SessionView> session = plan.sessionOn(date.getDayOfWeek()).map(planned -> session(gym, planned, deload));
        List<Workout> workouts = gym.workoutsOn(date);
        return new DayView(date, status(session, workouts, date), session, workouts);
    }

    private DayStatus status(Optional<SessionView> session, List<Workout> workouts, LocalDate date) {
        if (session.isEmpty()) {
            return DayStatus.REST;
        }
        if (session.get().type() == SessionType.CARDIO) {
            return DayStatus.CARDIO;
        }
        if (workouts.stream().anyMatch(workout -> !workout.isOwn())) {
            return DayStatus.DONE;
        }
        return LoggingWindow.isMissed(date, data.today()) ? DayStatus.MISSED : DayStatus.PLANNED;
    }

    private SessionView session(UserGym gym, PlannedSession planned, boolean deload) {
        return new SessionView(planned.type(), planned.exercises().stream().map(exercise -> view(gym, exercise, deload)).toList());
    }

    /** GYM-02d: in a deload week the prescription and the suggestion follow PRG-6. */
    private ExerciseView view(UserGym gym, PlannedExercise planned, boolean deload) {
        Exercise exercise = planned.exercise();
        List<ExerciseSession> history = gym.history().counted(exercise.id());
        Prescription prescription = deload ? planned.prescription().deload() : planned.prescription();
        Suggestion suggestion = deload
                ? progression.deload(exercise, prescription, history)
                : progression.next(exercise, gym.training().experience(), prescription, history);
        return new ExerciseView(planned.position(), exercise.id(), exercise.nameEn(), exercise.nameSr(), exercise.isBodyweight(),
                exercise.primary(), exercise.secondaryInOrder(), prescription, suggestion, gym.history().lastResult(exercise.id()));
    }

    private Optional<NextSession> nextSession(UserGym gym, LocalDate today) {
        if (!gym.schedule().followPlan()) {
            return Optional.empty();
        }
        return IntStream.rangeClosed(1, DAYS_TO_LOOK_FOR_NEXT_SESSION)
                .mapToObj(today::plusDays)
                .flatMap(date -> gym.weekPlan(date).sessionOn(date.getDayOfWeek())
                        .map(session -> new NextSession(date, session.type())).stream())
                .findFirst();
    }
}
