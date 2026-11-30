// The defaults. Anything saved from the config page (/admin) overrides these field by field;
// "Reset everything to the defaults" there brings these back.
window.COUNTDOWN = {
  // When the countdown ends.
  //   '2027-01-01T00:00:00'        -> midnight in the *viewer's* local time zone
  //   '2027-01-01T00:00:00-08:00'  -> one fixed moment for everyone (Pacific here)
  target: '2026-11-30T18:01:00-08:00',

  // What we're counting down to. Shown above the timer and in the browser tab.
  phrase: 'Time until Emma sees Tim',

  // Shown in place of the timer once the target is reached.
  doneMessage: "It's time! 🎉",

  // Background image, relative to this folder. Replace the file or point this elsewhere.
  background: 'cover.jpg',

  // Where the timer sits on the screen: 'top', 'center' or 'bottom'.
  // Pick whichever keeps it off the important part of the background.
  position: 'bottom',
}
