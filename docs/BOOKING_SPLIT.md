# BookingSlotsSection split

`frontend/src/components/turf/BookingSlotsSection.tsx` was 1,851 lines: all state, all handlers and the markup of the three booking steps in one function. It is now 164 lines of layout, and the rest lives in `frontend/src/components/turf/booking/`. Nothing about how the page looks or behaves was changed; the import in `TurfPageClient.tsx` is the same.

| File | Lines | What it holds |
|---|---|---|
| `BookingSlotsSection.tsx` | 164 | The page frame: section, mascot, the two columns, the calendar, end-time and payment windows |
| `booking/useBookingFlow.ts` | 527 | All state and handlers (availability loading, selected sport/date/slots, price summary, coupon, checkout draft). Returns one object, typed as `BookingFlow` |
| `booking/bookingTypes.ts` | 70 | `AvailabilityPayload`, `WizardStage` |
| `booking/bookingFormat.ts` | 37 | Date and time helper functions |
| `booking/BookingHeader.tsx` | 64 | Title, EN/TA switch, "Live" badge |
| `booking/StageProgress.tsx` | 60 | The three-step progress bar |
| `booking/SportStep.tsx` | 90 | Step 1: choose the sport |
| `booking/DateTimeStep.tsx` | 143 | Step 2: frame (top bar, notices, loading/error/closed) |
| `booking/QuickDateStrip.tsx` | 135 | Step 2: the row of day buttons |
| `booking/FixedSlotsView.tsx` | 125 | Step 2: fixed 75-minute slots |
| `booking/FlexibleSlotsView.tsx` | 180 | Step 2: flexible start/end timing |
| `booking/ReviewStep.tsx` | 279 | Step 3: details form, coupon, payment method, terms |
| `booking/StepNavigation.tsx` | 56 | Back / Continue buttons |
| `booking/ReservationSummary.tsx` | 134 | The price summary beside the steps (desktop) |
| `booking/MobileSummaryBar.tsx` | 104 | The bottom summary bar (phone) |

## How it was done and checked

- The split was done by a script that cut the original markup by line range and wrapped each piece in a component, so the markup was moved, not retyped. Each step component receives the one `BookingFlow` object and picks out what it needs.
- Every line of the original file (1,741 non-empty lines) still exists verbatim in the new files, except 30 that are expected: import lines, the `export` keyword added to the helpers and types, comments, and the `{stage === ... && (` wrappers that became `<SportStep c={c} />` and the like.
- `tsc` passes, lint has 0 errors (228 warnings, one fewer than before), `next build` passes, and all 18 browser tests pass, including the test that clicks through the booking page and confirms a booking.

## Notes

- Hook rules: `useBookingFlow` is called once, in `BookingSlotsSection`. The step components do not call it; they only read what they are given.
- The existing lint warnings about setting state inside effects moved with the code into `useBookingFlow.ts` (4 of them). They were there before.
- Next candidates if you want to continue: `CoworkingCmsStudio.tsx` (1,793 lines), `HomePageSettingsPanel.tsx` (1,591), `UnifiedDeskPanel.tsx` (1,456). Those are admin screens; the browser tests do not cover them yet.
